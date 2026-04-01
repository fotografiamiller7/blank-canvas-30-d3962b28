(function () {
  // ==========================================
  // 🛡️ ESCUDO DE SEGURANÇA: KILL SWITCH v2
  // ==========================================
  let isKillSwitchActivated = false;
  let devToolsConsecutiveHits = 0;
  const DEVTOOLS_HITS_REQUIRED = 3;

  const triggerKillSwitch = () => {
    if (isKillSwitchActivated) return;

    const widget = document.getElementById("custom-api-chat-widget");
    if (widget) {
      widget.remove();
      console.clear();
      console.warn("🔒 Segurança acionada: Ambiente de inspeção detectado. Acesso revogado.");
      isKillSwitchActivated = true;
    }
  };

  const detectDockedDevTools = () => {
    const zoom = window.devicePixelRatio || 1;
    const threshold = 200 * zoom;
    const widthDiff = window.outerWidth - window.innerWidth * zoom > threshold;
    const heightDiff = window.outerHeight - window.innerHeight * zoom > threshold;

    if (widthDiff || heightDiff) {
      devToolsConsecutiveHits++;
      if (devToolsConsecutiveHits >= DEVTOOLS_HITS_REQUIRED) {
        triggerKillSwitch();
      }
    } else {
      devToolsConsecutiveHits = 0;
    }
  };
  window.addEventListener("resize", detectDockedDevTools);
  setInterval(detectDockedDevTools, 1500);

  document.addEventListener("keydown", function (e) {
    if (
      e.key === "F12" ||
      (e.ctrlKey && e.shiftKey && ["I", "J", "C", "i", "j", "c"].includes(e.key)) ||
      (e.ctrlKey && ["U", "u"].includes(e.key))
    ) {
      e.preventDefault();
      triggerKillSwitch();
    }
  });

  document.addEventListener("contextmenu", function (e) {
    if (e.target.closest("#custom-api-chat-widget")) {
      e.preventDefault();
    }
  });

  // Guard robusto: só bloqueia se widget existe E está visível
  var existingWidget = document.getElementById("custom-api-chat-widget");
  if (existingWidget && existingWidget.offsetParent !== null) {
    return;
  }

  // ==========================================
  // ⚙️ CREDENCIAIS DO SUPABASE
  // ==========================================
  const SUPABASE_URL = "https://iuvzpvhaxlrbwaitizci.supabase.co";
  const SUPABASE_ANON_KEY =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml1dnpwdmhheGxyYndhaXRpemNpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE3MDcwNjQsImV4cCI6MjA4NzI4MzA2NH0.sFaui5qD51IdYLIYV4cAFKBdGKLkqmQu8h5K5NKEs_4";
  const TOKEN_STORAGE_KEY = "lovable_pro_license";
  const SESSION_ID_STORAGE_KEY = "lovable_pro_session_id";
  const SESSION_TOKEN_STORAGE_KEY = "lovable_pro_session_token";

  const clearStoredSession = () => {
    localStorage.removeItem(SESSION_ID_STORAGE_KEY);
    localStorage.removeItem(SESSION_TOKEN_STORAGE_KEY);
  };

  const persistSession = (token, sessionId) => {
    if (!token || !sessionId) return;
    localStorage.setItem(SESSION_ID_STORAGE_KEY, sessionId);
    localStorage.setItem(SESSION_TOKEN_STORAGE_KEY, token);
  };

  const getStoredSessionForToken = (token) => {
    const storedToken = localStorage.getItem(SESSION_TOKEN_STORAGE_KEY);
    const storedSessionId = localStorage.getItem(SESSION_ID_STORAGE_KEY);
    if (storedToken && storedSessionId && storedToken === token) {
      return storedSessionId;
    }
    return null;
  };

  let capturedToken = null;
  let capturedProjectId = null;
  let lastCapturedUpload = null;
  let capturedProjectDetails = null;
  let currentSessionId = null;
  let isMinimized = localStorage.getItem("nexus_minimized") === "true" && localStorage.getItem(TOKEN_STORAGE_KEY) !== null;
  let currentLayout = localStorage.getItem("nexus_layout") || "floating"; // "floating" or "sidebar"
  let notificationsEnabled = localStorage.getItem("nexus_notifications") === "true";
  let isDarkMode = localStorage.getItem("nexus_dark_mode") === "true";
  let hasTokenExpiryWarning = false;

  // ==========================================
  // 🔄 TOKEN EXPIRY MONITOR
  // ==========================================
  function getTokenExpiry(bearerToken) {
    try {
      const jwt = (bearerToken || "").replace("Bearer ", "");
      const parts = jwt.split(".");
      if (parts.length !== 3) return null;
      const payload = JSON.parse(atob(parts[1]));
      return payload.exp ? payload.exp * 1000 : null; // convert to ms
    } catch (e) {
      return null;
    }
  }

  function isTokenExpired(bearerToken) {
    const exp = getTokenExpiry(bearerToken);
    if (!exp) return false; // can't determine, assume valid
    return Date.now() >= exp - 30000; // expired or expiring in 30s
  }

  function triggerTokenRefreshReload() {
    if (hasTokenExpiryWarning) return;
    hasTokenExpiryWarning = true;
    capturedToken = null;

    const logBox = document.getElementById("custom-chat-log");
    if (logBox) {
      logBox.innerHTML =
        '<span style="color: hsl(25, 95%, 53%);">⚠️ Token Lovable expirado. Faça refresh manual quando quiser renovar.</span>';
    }

    console.warn("[NexxusPRO] Token Lovable expirado.");
  }

  function getCurrentProjectIdFromPage() {
    try {
      const href = window.location.href || "";
      const routeMatch = href.match(/\/projects\/([0-9a-f-]{36})(?:[/?#]|$)/i);
      if (routeMatch?.[1]) return routeMatch[1];

      const previewMatch = href.match(/--([0-9a-f-]{36})\.lovable\.app/i);
      if (previewMatch?.[1]) return previewMatch[1];
    } catch (e) {}

    return capturedProjectDetails?.id || capturedProjectId;
  }

  async function fetchFreshProjectToken(projectId) {
    if (!projectId) return null;

    const response = await fetch(`https://api.lovable.dev/projects/${projectId}/auth-token`, {
      method: "GET",
      headers: {
        accept: "application/json, text/plain, */*",
      },
      credentials: "include",
    });

    if (!response.ok) {
      throw new Error(`auth_token_refresh_failed_${response.status}`);
    }

    const data = await response.json().catch(() => null);
    if (!data?.token || typeof data.token !== "string") {
      throw new Error("auth_token_missing");
    }

    const normalizedToken = data.token.startsWith("Bearer ") ? data.token : `Bearer ${data.token}`;
    return normalizedToken;
  }

  function buildRemoveBadgeTokenCandidates(activeProjectId, freshToken) {
    const candidates = [];

    const pushUnique = (token) => {
      if (!token || typeof token !== "string") return;
      if (!token.startsWith("Bearer ")) return;
      if (isTokenExpired(token)) return;
      if (!candidates.includes(token)) candidates.push(token);
    };

    if (capturedProjectId === activeProjectId) {
      pushUnique(capturedToken);
      pushUnique(freshToken);
    } else {
      pushUnique(freshToken);
      pushUnique(capturedToken);
    }

    return candidates;
  }

  // ==========================================
  // 🔍 EARLY FETCH INTERCEPTOR (captura /details antes do login)
  // ==========================================
  (() => {
    const _origFetch = window.fetch;
    window.fetch = async function (...args) {
      const url = typeof args[0] === "string" ? args[0] : args[0] instanceof Request ? args[0].url : "";
      const res = await _origFetch.apply(this, args);
      try {
        if (url.includes("/details") && url.includes("api.lovable.dev/projects/") && res.ok) {
          const clone = res.clone();
          clone
            .json()
            .then((data) => {
              if (data && data.id) {
                capturedProjectDetails = {
                  id: data.id,
                  workspace_id: data.workspace_id,
                  name: data.name,
                  display_name: data.display_name,
                  description: data.description,
                  tech_stack: data.tech_stack,
                  status: data.status,
                  visibility: data.visibility,
                  is_published: data.is_published,
                  url: data.url,
                  latest_screenshot_url: data.latest_screenshot_url,
                };
                console.log("[NexxusPRO] Detalhes do projeto capturados (early):", capturedProjectDetails.display_name);
              }
            })
            .catch(() => {});
        }
      } catch (e) {}
      return res;
    };
  })();

  // ==========================================
  // 🔔 FEEDBACK SONORO + NOTIFICAÇÕES
  // ==========================================
  function playNotificationSound() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 800;
      osc.type = "sine";
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.3);
    } catch (e) {}
  }

  function sendBrowserNotification(msg) {
    if (!notificationsEnabled) return;
    if (document.hasFocus()) return;
    try {
      if (Notification.permission === "granted") {
        new Notification("Nexus", { body: msg });
      }
    } catch (e) {}
  }

  // ==========================================
  // 📷 COMPRESSÃO DE IMAGEM (Canvas API) → retorna Blob
  // ==========================================
  const MAX_IMG_SIZE = 500 * 1024; // 500KB
  const MAX_IMG_DIM = 1280;
  const ACCEPTED_IMG_TYPES = ["image/png", "image/jpeg", "image/webp"];
  const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB limit

  // File type icons for non-image files
  const FILE_TYPE_ICONS = {
    "application/pdf": "📄",
    "audio/": "🎵",
    "video/": "🎬",
    "text/": "📝",
    "application/msword": "📃",
    "application/vnd.openxmlformats": "📃",
    "application/vnd.ms-excel": "📊",
    "application/json": "📋",
    default: "📎",
  };

  function getFileIcon(mimeType) {
    if (!mimeType) return FILE_TYPE_ICONS.default;
    for (const [key, icon] of Object.entries(FILE_TYPE_ICONS)) {
      if (mimeType.startsWith(key)) return icon;
    }
    return FILE_TYPE_ICONS.default;
  }

  // ==========================================
  // 📤 UPLOAD DIRETO VIA LOVABLE API
  // ==========================================
  function getUserIdFromToken(bearerToken) {
    try {
      const jwt = bearerToken.replace("Bearer ", "");
      const payload = JSON.parse(atob(jwt.split(".")[1]));
      return payload.user_id || payload.sub;
    } catch (e) {
      console.warn("[NexxusPRO] Erro ao extrair user_id do JWT:", e);
      return null;
    }
  }

  async function uploadFileDirect(file, token) {
    const fileId = crypto.randomUUID();
    const userId = getUserIdFromToken(token);
    if (!userId) throw new Error("Não foi possível extrair user_id do token");

    // 1. Generate upload URL
    const uploadRes = await fetch("https://api.lovable.dev/files/generate-upload-url", {
      method: "POST",
      headers: {
        accept: "*/*",
        authorization: token,
        "content-type": "application/json",
        origin: "https://lovable.dev",
        referer: "https://lovable.dev/",
      },
      body: JSON.stringify({
        file_name: fileId,
        content_type: file.type || "application/octet-stream",
        status: "uploading",
      }),
      credentials: "include",
    });

    if (!uploadRes.ok) {
      const errText = await uploadRes.text().catch(() => "");
      throw new Error(`generate-upload-url falhou (${uploadRes.status}): ${errText}`);
    }

    const uploadData = await uploadRes.json();
    const signedUrl = uploadData.url;
    if (!signedUrl) throw new Error("Signed URL não retornada pela API");

    console.log("[NexxusPRO] Upload URL obtida, file_id:", fileId);

    // 2. Upload binary to GCS
    const putRes = await fetch(signedUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type || "application/octet-stream" },
      body: file,
    });

    if (!putRes.ok) throw new Error(`Upload para GCS falhou (${putRes.status})`);

    console.log("[NexxusPRO] Upload para GCS concluído");

    // 3. Generate download URL (confirms upload)
    const downloadRes = await fetch("https://api.lovable.dev/files/generate-download-url", {
      method: "POST",
      headers: {
        accept: "*/*",
        authorization: token,
        "content-type": "application/json",
        origin: "https://lovable.dev",
        referer: "https://lovable.dev/",
      },
      body: JSON.stringify({ dir_name: userId, file_name: fileId }),
      credentials: "include",
    });

    if (!downloadRes.ok) {
      console.warn("[NexxusPRO] generate-download-url falhou (não crítico):", downloadRes.status);
    }

    console.log("[NexxusPRO] Upload direto completo! file_id:", fileId);
    return { file_id: fileId, file_name: file.name || "file" };
  }

  function compressImageToBlob(file) {
    return new Promise((resolve, reject) => {
      if (!ACCEPTED_IMG_TYPES.includes(file.type)) {
        reject(new Error("Formato não suportado. Use PNG, JPG ou WEBP."));
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (width > MAX_IMG_DIM || height > MAX_IMG_DIM) {
            const ratio = Math.min(MAX_IMG_DIM / width, MAX_IMG_DIM / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          const outputType = file.type === "image/png" ? "image/png" : "image/jpeg";
          const qualities = outputType === "image/jpeg" ? [0.7, 0.5, 0.3, 0.2] : [undefined];
          const tryCompress = (idx) => {
            canvas.toBlob(
              (blob) => {
                if (!blob) {
                  reject(new Error("Falha na compressão"));
                  return;
                }
                if (blob.size <= MAX_IMG_SIZE || idx >= qualities.length - 1) {
                  resolve({ blob, size: blob.size, type: outputType });
                } else {
                  tryCompress(idx + 1);
                }
              },
              outputType,
              qualities[idx],
            );
          };
          tryCompress(0);
        };
        img.onerror = () => reject(new Error("Falha ao carregar imagem"));
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error("Falha ao ler arquivo"));
      reader.readAsDataURL(file);
    });
  }


  function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + "B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + "KB";
    return (bytes / (1024 * 1024)).toFixed(1) + "MB";
  }

  // ==========================================
  // 🎨 ESTILIZAÇÃO GLOBAL — IDENTIDADE VISUAL NEXUS PRO
  // ==========================================
  const style = document.createElement("style");
  style.innerHTML = `
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

        #custom-api-chat-widget * {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
            box-sizing: border-box;
        }

        #custom-api-chat-widget {
            transition: transform 0.4s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.4s cubic-bezier(0.4, 0, 0.2, 1), 
                        border-radius 0.4s ease, top 0.4s ease, right 0.4s ease, height 0.4s ease;
            border-radius: 24px !important;
            overflow: hidden;
            box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04) !important;
        }

        #custom-api-chat-widget.nexus-sidebar {
            top: 0 !important;
            right: 0 !important;
            bottom: 0 !important;
            left: auto !important;
            height: 100vh !important;
            width: 380px !important;
            border-radius: 0 !important;
            border-left: 1px solid #f1f5f9 !important;
            border-top: none !important;
            border-right: none !important;
            border-bottom: none !important;
            margin: 0 !important;
            box-shadow: -10px 0 25px -5px rgba(0, 0, 0, 0.1) !important;
        }

        #custom-api-chat-widget.nexus-sidebar.nexus-dark {
            border-left-color: #1e293b !important;
            box-shadow: -10px 0 25px -5px rgba(0, 0, 0, 0.3) !important;
        }

        #custom-api-chat-widget.nexus-sidebar .nexus-drag-header {
            cursor: default !important;
            border-radius: 0 !important;
            margin: -16px -16px 16px -16px !important;
        }

        #custom-api-chat-widget.nexus-sidebar.nexus-minimized {
            width: 60px !important;
        }


        #custom-api-chat-widget.nexus-is-dragging {
            transition: none !important;
        }

        .nexus-switch { position: relative; display: inline-block; width: 36px; height: 20px; flex-shrink: 0; }
        .nexus-switch input { opacity: 0; width: 0; height: 0; }
        .nexus-slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: #e2e8f0; transition: .25s ease; border-radius: 20px; }
        .nexus-slider:before { position: absolute; content: ""; height: 14px; width: 14px; left: 3px; bottom: 3px; background-color: white; transition: .25s ease; border-radius: 50%; box-shadow: 0 1px 3px rgba(0,0,0,0.15); }
        .nexus-switch input:checked + .nexus-slider { background-color: #6366f1; }
        .nexus-switch input:checked + .nexus-slider:before { transform: translateX(16px); }

        .nexus-toggle-row { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; background: #f8fafc; border-radius: 12px; margin-bottom: 8px; border: 1px solid #f1f5f9; }
        .nexus-toggle-row.disabled-feature { opacity: 0.4; pointer-events: none; }
        .nexus-toggle-row span { font-size: 13px; font-weight: 500; color: #1e293b; }

        /* 🏷️ PRO HEADER BADGE */
        .nexus-header-pro-badge {
            font-size: 10px; font-weight: 800; padding: 2px 8px; border-radius: 6px;
            background: #6366f1; color: white; text-transform: uppercase;
        }

        /* 🔲 GRID DE ATALHOS */
        .nexus-shortcuts-title {
            font-size: 11px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase;
            color: #94a3b8; margin: 16px 0 12px 0; display: flex; align-items: center; gap: 8px;
        }
        .nexus-shortcuts-title::after { content: ''; flex: 1; height: 1px; background: #f1f5f9; }
        
        .nexus-shortcuts-grid {
            display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;
        }
        .nexus-shortcut-btn {
            padding: 8px 6px; font-size: 11px; font-weight: 500;
            background: #ffffff; color: #475569; border: 1px solid #e2e8f0;
            border-radius: 10px; cursor: pointer; text-align: center;
            transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
            white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
            box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
        }
        .nexus-shortcut-btn:hover {
            background: #f8fafc; border-color: #6366f1; color: #6366f1;
            transform: translateY(-1px); box-shadow: 0 4px 6px rgba(99, 102, 241, 0.1);
        }

        /* 🎬 BARRA DE AÇÕES */
        .nexus-action-bar { display: flex; align-items: center; gap: 10px; margin-top: 16px; }
        .nexus-action-icons-group { display: flex; align-items: center; gap: 8px; }
        .nexus-action-icon {
            width: 42px; height: 42px; display: flex; align-items: center; justify-content: center;
            background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px;
            color: #64748b; cursor: pointer; transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
            box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
        }
        .nexus-action-icon:hover {
            background: #f8fafc; border-color: #6366f1; color: #6366f1; transform: scale(1.05);
        }
        .nexus-action-icon.active { background: rgba(99, 102, 241, 0.1); border-color: #6366f1; color: #6366f1; }
        .nexus-action-icon.recording {
            background: #ef4444 !important; border-color: #dc2626 !important; color: white !important;
            animation: nexus-mic-pulse-preview 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        @keyframes nexus-mic-pulse-preview {
            0%, 100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.4); }
            50% { transform: scale(1.1); box-shadow: 0 0 0 10px rgba(239, 68, 68, 0); }
        }

        .nexus-send-btn {
            flex: 1; padding: 0 16px;
            background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%); color: white;
            border: none; border-radius: 12px; font-weight: 600; font-size: 15px; cursor: pointer;
            box-shadow: 0 4px 12px rgba(79, 70, 229, 0.25); height: 42px;
            display: flex; align-items: center; justify-content: center; transition: all 0.2s ease;
        }
        .nexus-send-btn:hover { filter: brightness(1.1); transform: translateY(-1px); box-shadow: 0 6px 16px rgba(79, 70, 229, 0.35); }
        .nexus-send-btn:disabled { background: #e2e8f0; color: #94a3b8; cursor: not-allowed; box-shadow: none; transform: none; filter: none; }

        /* Suporte centralizado */
        .nexus-support-center { display: flex; justify-content: center; margin-top: 16px; padding-top: 12px; border-top: 1px solid #f1f5f9; }
        .nexus-support-center a { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 500; color: #94a3b8; text-decoration: none; cursor: pointer; transition: all 0.2s ease; }
        .nexus-support-center a:hover { color: #6366f1; }

        .nexus-input { 
            width: 100%; padding: 12px 14px; background: #ffffff; color: #0f172a; border: 1px solid #e2e8f0; border-radius: 12px; font-size: 14px; outline: none; transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
        }
        .nexus-input:focus { border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1); }
        .nexus-input::placeholder { color: #94a3b8; }
        .nexus-input:disabled { background: #f8fafc; color: #94a3b8; cursor: not-allowed; }

        .nexus-btn { 
            width: 100%; padding: 12px 16px; background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%); color: white; border: none; border-radius: 12px; font-weight: 600; font-size: 14px; cursor: pointer; box-shadow: 0 4px 12px rgba(79, 70, 229, 0.25); transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1); display: flex; align-items: center; justify-content: center; gap: 8px;
        }
        .nexus-btn:hover { transform: translateY(-1px); box-shadow: 0 6px 16px rgba(79, 70, 229, 0.35); filter: brightness(1.1); }
        .nexus-btn:active { transform: translateY(0); }
        .nexus-btn:disabled { background: #e2e8f0; color: #94a3b8; cursor: not-allowed; box-shadow: none; filter: none; }

        .nexus-btn-secondary {
            width: 100%; padding: 10px 16px; background: #ffffff; color: #334155; border: 1px solid #e2e8f0; border-radius: 12px; font-weight: 600; font-size: 13px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: all 0.2s ease;
        }
        .nexus-btn-secondary:hover { background: #f8fafc; border-color: #cbd5e1; }

        .nexus-user-badge { 
            display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; padding: 12px; margin-bottom: 16px; background: #f8fafc; border-radius: 16px; border: 1px solid #f1f5f9; box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.02);
        }

        /* ⏱ TEST TIMER (inside badge) */
        .nexus-test-timer { width: 100%; margin-top: 8px; padding-top: 8px; border-top: 1px solid #f1f5f9; }
        .nexus-test-timer-label { font-size: 11px; font-weight: 500; color: #64748b; text-align: center; margin-bottom: 5px; }
        .nexus-test-timer-bar-bg { width: 100%; height: 4px; background: #e2e8f0; border-radius: 2px; overflow: hidden; }
        .nexus-test-timer-bar-fill { height: 100%; border-radius: 2px; transition: width 1s linear, background 0.3s ease; }

        .nexus-drag-header { 
            cursor: grab; padding: 14px 16px; border-radius: 24px 24px 0 0; border-bottom: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: center; margin: -16px -16px 16px -16px; background: #ffffff;
        }
        .nexus-drag-header:active { cursor: grabbing; }

        .nexus-log { 
            margin-top: 12px; font-size: 12px; color: #64748b; word-wrap: break-word; min-height: 18px; line-height: 1.6; display: flex; align-items: center; gap: 6px; padding: 8px 12px; background: #f8fafc; border-radius: 8px;
        }

        .nexus-plan-badge { font-size: 10px; font-weight: 800; letter-spacing: 0.05em; padding: 2px 8px; border-radius: 6px; background: rgba(99, 102, 241, 0.1); color: #6366f1; text-transform: uppercase; }

        .nexus-logout-btn { font-size: 12px; font-weight: 600; background: #fee2e2; padding: 6px 12px; border-radius: 8px; color: #ef4444; cursor: pointer; border: none; transition: all 0.2s ease; }
        .nexus-logout-btn:hover { background: #fecaca; transform: scale(1.02); }

        /* 📊 BARRA DE CRÉDITOS */
        .nexus-credit-container { margin-bottom: 16px; padding: 12px; background: #f8fafc; border-radius: 16px; border: 1px solid #f1f5f9; }
        .nexus-credit-label { font-size: 12px; font-weight: 700; color: #334155; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: center; }
        .nexus-credit-bar-bg { width: 100%; height: 8px; background: #e2e8f0; border-radius: 4px; overflow: hidden; }
        .nexus-credit-bar-fill { height: 100%; border-radius: 4px; transition: width 0.6s cubic-bezier(0.34, 1.56, 0.64, 1); }

        /* ─ MINIMIZAR BTN */
        .nexus-minimize-btn { background: transparent; border: none; cursor: pointer; color: #94a3b8; padding: 6px; border-radius: 8px; transition: all 0.2s ease; display: flex; align-items: center; justify-content: center; }
        .nexus-minimize-btn:hover { background: #f1f5f9; color: #475569; }

        /* 🌑 DARK THEME */
        #custom-api-chat-widget.nexus-dark {
            background: #0f172a !important; color: #f1f5f9 !important; border-color: #1e293b !important; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5) !important;
        }
        #custom-api-chat-widget.nexus-dark .nexus-drag-header { background: #1e293b !important; border-color: #334155 !important; }
        #custom-api-chat-widget.nexus-dark .nexus-input { background: #020617 !important; color: #f1f5f9 !important; border-color: #334155 !important; }
        #custom-api-chat-widget.nexus-dark .nexus-user-badge { background: #1e293b !important; border-color: #334155 !important; box-shadow: none; }
        #custom-api-chat-widget.nexus-dark .nexus-credit-container { background: #1e293b !important; border-color: #334155 !important; }
        #custom-api-chat-widget.nexus-dark .nexus-credit-label { color: #f1f5f9 !important; }
        #custom-api-chat-widget.nexus-dark .nexus-credit-bar-bg { background: #334155 !important; }
        #custom-api-chat-widget.nexus-dark .nexus-log { background: #1e293b !important; color: #94a3b8 !important; }
        #custom-api-chat-widget.nexus-dark .nexus-minimize-btn:hover { background: #334155 !important; color: #f1f5f9 !important; }
        #custom-api-chat-widget.nexus-dark .nexus-shortcut-btn { background: #1e293b !important; border-color: #334155 !important; color: #cbd5e1 !important; }
        #custom-api-chat-widget.nexus-dark .nexus-shortcut-btn:hover { background: #334155 !important; border-color: #6366f1 !important; color: #818cf8 !important; }
        #custom-api-chat-widget.nexus-dark .nexus-action-icon { background: #1e293b !important; border-color: #334155 !important; color: #cbd5e1 !important; }
        #custom-api-chat-widget.nexus-dark .nexus-action-icon:hover { background: #334155 !important; border-color: #6366f1 !important; color: #818cf8 !important; }
        #custom-api-chat-widget.nexus-dark .nexus-action-icon.active { background: rgba(99, 102, 241, 0.2) !important; border-color: #6366f1 !important; color: #818cf8 !important; }
        #custom-api-chat-widget.nexus-dark .nexus-support-center { border-color: #334155 !important; }
        #custom-api-chat-widget.nexus-dark .nexus-shortcuts-title::after { background: #334155 !important; }
        #custom-api-chat-widget.nexus-dark .nexus-toggle-row { background: #1e293b !important; border-color: #334155 !important; }
        #custom-api-chat-widget.nexus-dark .nexus-toggle-row span { color: #f1f5f9 !important; }

        #custom-api-chat-widget.nexus-dark .nexus-drag-header span,
        #custom-api-chat-widget.nexus-dark .nexus-drag-header div { color: hsl(0, 0%, 95%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-input {
            background: hsl(222, 20%, 14%) !important; color: hsl(0, 0%, 95%) !important;
            border-color: hsl(222, 15%, 22%) !important;
        }
        #custom-api-chat-widget.nexus-dark .nexus-input::placeholder { color: hsl(220, 10%, 50%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-input:focus { border-color: hsl(234, 89%, 56%) !important; box-shadow: 0 0 0 3px hsla(234, 89%, 56%, 0.15) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-input:disabled { background: hsl(222, 20%, 12%) !important; color: hsl(220, 10%, 45%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-user-badge {
            background: hsl(222, 20%, 14%) !important; border-color: hsl(222, 15%, 22%) !important;
        }
        #custom-api-chat-widget.nexus-dark .nexus-user-badge div,
        #custom-api-chat-widget.nexus-dark .nexus-user-badge span:not(.nexus-plan-badge):not(.nexus-logout-btn) { color: hsl(0, 0%, 95%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-toggle-row {
            background: hsl(222, 20%, 14%) !important; border-color: hsl(222, 15%, 22%) !important;
        }
        #custom-api-chat-widget.nexus-dark .nexus-toggle-row span { color: hsl(0, 0%, 95%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-status-box {
            background: hsl(222, 20%, 14%) !important; border-color: hsl(222, 15%, 22%) !important;
            color: hsl(0, 0%, 95%) !important;
        }
        #custom-api-chat-widget.nexus-dark .nexus-credit-container {
            background: hsl(222, 20%, 14%) !important; border-color: hsl(222, 15%, 22%) !important;
        }
        #custom-api-chat-widget.nexus-dark .nexus-credit-label { color: hsl(0, 0%, 95%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-credit-bar-bg { background: hsl(222, 15%, 22%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-log { color: hsl(220, 10%, 55%) !important; }
        #custom-api-chat-widget.nexus-dark #nexus-support-link { color: hsl(220, 10%, 55%) !important; }
        #custom-api-chat-widget.nexus-dark #nexus-support-link:hover { color: hsl(234, 89%, 70%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-templates-btn {
            background: hsl(222, 20%, 14%) !important; border-color: hsl(222, 15%, 22%) !important; color: hsl(234, 89%, 70%) !important;
        }
        #custom-api-chat-widget.nexus-dark .nexus-templates-btn:hover { background: hsl(222, 20%, 18%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-templates-dropdown {
            background: hsl(222, 20%, 12%) !important; border-color: hsl(222, 15%, 22%) !important;
        }
        #custom-api-chat-widget.nexus-dark .nexus-template-item { color: hsl(0, 0%, 95%) !important; border-color: hsl(222, 15%, 18%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-template-item:hover { background: hsl(222, 20%, 18%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-btn-secondary {
            background: hsl(222, 20%, 14%) !important; color: hsl(0, 0%, 95%) !important; border-color: hsl(222, 15%, 22%) !important;
        }
        #custom-api-chat-widget.nexus-dark .nexus-btn-secondary:hover { background: hsl(222, 20%, 18%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-slider { background-color: hsl(222, 15%, 22%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-minimize-btn { color: hsl(220, 10%, 50%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-minimize-btn:hover { background: hsl(222, 20%, 18%) !important; color: hsl(0, 0%, 95%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-darkmode-btn { color: hsl(45, 93%, 60%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-darkmode-btn:hover { background: hsl(222, 20%, 18%) !important; }
        #custom-api-chat-widget.nexus-dark p { color: hsl(220, 10%, 55%) !important; }
        #custom-api-chat-widget.nexus-dark #login-msg { color: hsl(220, 10%, 55%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-attach-btn {
            background: hsl(222, 20%, 14%) !important; border-color: hsl(222, 15%, 22%) !important; color: hsl(0, 0%, 95%) !important;
        }
        #custom-api-chat-widget.nexus-dark .nexus-attach-btn:hover { background: hsl(222, 20%, 18%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-file-item { background: hsl(222, 20%, 14%) !important; border-color: hsl(222, 15%, 22%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-file-item img.nexus-file-thumb { border-color: hsl(222, 15%, 22%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-file-name { color: hsl(0, 0%, 95%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-image-size { color: hsl(220, 10%, 50%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-files-counter { color: hsl(220, 10%, 50%) !important; }

        /* Dark mode: new components */
        #custom-api-chat-widget.nexus-dark .nexus-shortcuts-title { color: hsl(220, 10%, 55%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-shortcut-btn {
            background: hsl(222, 20%, 14%) !important; border-color: hsl(222, 15%, 22%) !important; color: hsl(0, 0%, 95%) !important;
        }
        #custom-api-chat-widget.nexus-dark .nexus-shortcut-btn:hover { background: hsl(222, 20%, 18%) !important; border-color: hsl(234, 89%, 56%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-action-icon {
            background: hsl(222, 20%, 14%) !important; border-color: hsl(222, 15%, 22%) !important;
        }
        #custom-api-chat-widget.nexus-dark .nexus-action-icon svg { color: hsl(0, 0%, 95%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-action-icon:hover { background: hsl(222, 20%, 18%) !important; border-color: hsl(234, 89%, 56%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-action-icon.active { background: hsla(234, 89%, 56%, 0.15) !important; border-color: hsl(234, 89%, 56%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-action-icon.active svg { color: hsl(234, 89%, 70%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-action-icon.recording { background: hsl(0, 84%, 60%) !important; border-color: hsl(0, 84%, 50%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-action-icon.recording svg { color: white !important; }
         #custom-api-chat-widget.nexus-dark .nexus-support-center { border-color: hsl(222, 15%, 18%) !important; }
         #custom-api-chat-widget.nexus-dark .nexus-support-center a { color: hsl(220, 10%, 55%) !important; }
         #custom-api-chat-widget.nexus-dark .nexus-support-center a:hover { color: hsl(234, 89%, 70%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-user-status { color: hsl(142, 71%, 55%) !important; }

        /* Waiting screen */
        .nexus-waiting-screen {
            display: flex; flex-direction: column; align-items: center; justify-content: center;
            padding: 32px 20px; text-align: center; gap: 16px; min-height: 180px;
        }
        .nexus-waiting-icon {
            font-size: 48px; line-height: 1; animation: nexus-pulse-icon 2s ease-in-out infinite;
        }
        @keyframes nexus-pulse-icon {
            0%, 100% { transform: scale(1); opacity: 0.9; }
            50% { transform: scale(1.08); opacity: 1; }
        }
        .nexus-waiting-title {
            font-size: 15px; font-weight: 700; color: hsl(222, 47%, 11%);
        }
        .nexus-waiting-subtitle {
            font-size: 12px; color: hsl(220, 9%, 46%); line-height: 1.5; max-width: 260px;
        }
        .nexus-waiting-steps {
            display: flex; flex-direction: column; gap: 6px; text-align: left; width: 100%; max-width: 260px;
        }
        .nexus-waiting-step {
            font-size: 12px; color: hsl(220, 9%, 46%); display: flex; align-items: center; gap: 8px;
        }
        .nexus-waiting-step-num {
            width: 20px; height: 20px; border-radius: 50%; background: hsl(234, 89%, 56%);
            color: white; font-size: 10px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        #custom-api-chat-widget.nexus-dark .nexus-waiting-title { color: hsl(0, 0%, 95%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-waiting-subtitle { color: hsl(220, 10%, 55%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-waiting-step { color: hsl(220, 10%, 55%) !important; }

        #custom-api-chat-widget.nexus-dark .nexus-test-timer {
            border-color: hsl(222, 15%, 22%) !important;
        }
        #custom-api-chat-widget.nexus-dark .nexus-test-timer-label { color: hsl(220, 10%, 55%) !important; }
        #custom-api-chat-widget.nexus-dark .nexus-test-timer-bar-bg { background: hsl(222, 15%, 22%) !important; }
    `;
  document.head.appendChild(style);

  // ==========================================
  // 🧱 INTERFACE INICIAL
  // ==========================================
  const widget = document.createElement("div");
  widget.id = "custom-api-chat-widget";
  widget.style.cssText = `
        position: fixed; width: ${isMinimized ? "auto" : "360px"}; max-width: ${isMinimized ? "200px" : "none"};
        background: ${isDarkMode ? "#0f172a" : "#ffffff"}; border: 1px solid ${isDarkMode ? "#1e293b" : "#f1f5f9"}; border-radius: 24px;
        padding: 16px; z-index: 999999; color: ${isDarkMode ? "#f1f5f9" : "#0f172a"}; 
        box-shadow: ${isDarkMode ? "0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 10px 10px -5px rgba(0, 0, 0, 0.2)" : "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)"};
        transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
    `;
  // Restore cached position or default to bottom-right
  const savedPos = JSON.parse(localStorage.getItem("nexus_widget_pos") || "null");
  if (currentLayout === "sidebar") {
    widget.classList.add("nexus-sidebar");
    widget.style.left = "auto";
    widget.style.top = "0";
    widget.style.right = "0";
    widget.style.bottom = "0";
  } else if (savedPos && savedPos.left != null && savedPos.top != null) {
    widget.style.left = savedPos.left + "px";
    widget.style.top = savedPos.top + "px";
  } else {
    widget.style.bottom = "20px";
    widget.style.right = "20px";
  }


  widget.innerHTML = `
        <div id="drag-handle" class="nexus-drag-header" role="banner">
            <div style="display: flex; align-items: center; gap: 10px;">
                <div style="width: 10px; height: 10px; border-radius: 50%; background: #6366f1; boxShadow: 0 0 10px rgba(99, 102, 241, 0.6);"></div>
                <span style="font-size: 15px; font-weight: 800; color: ${isDarkMode ? "#f1f5f9" : "#0f172a"}; letter-spacing: -0.5px;">Nexus Pro</span>
                <span class="nexus-header-pro-badge" style="${isMinimized ? "display: none;" : ""}">PRO</span>
            </div>
            <div style="display: flex; align-items: center; gap: 4px;">
                <button id="btn-sound" class="nexus-minimize-btn" title="Sons/Notificações" style="${isMinimized ? "display: none;" : ""}"></button>
                <button id="btn-layout" class="nexus-minimize-btn" title="Mudar layout (Fixo/Flutuante)" style="${isMinimized ? "display: none;" : ""}"></button>
                <button id="btn-darkmode" class="nexus-minimize-btn" title="Modo Escuro" style="${isMinimized ? "display: none;" : ""}"></button>
                <button id="btn-minimize" class="nexus-minimize-btn" title="Minimizar/Maximizar"></button>
            </div>
        </div>

        <div id="widget-content" class="nexus-widget-content" style="${isMinimized ? "display:none;" : ""}">
            <div id="view-login" style="padding-top: 4px;">
                <p style="font-size: 13px; color: #94a3b8; margin-top: 0; margin-bottom: 16px; line-height: 1.5;">Insira sua chave para ativar a extensão.</p>
                <input type="text" id="license-input" class="nexus-input" placeholder="Sua chave de licença..." autocomplete="off" style="margin-bottom: 12px;">
                <button id="btn-validate" class="nexus-btn" style="margin-bottom: 12px;">Ativar Licença</button>
                
                <button id="btn-get-key" class="nexus-btn-secondary">
                    <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
                    Obter chave de acesso
                </button>
                <a href="https://youtu.be/UY5y0RnVIDg" target="_blank" rel="noopener noreferrer" style="display: block; margin-top: 16px; font-size: 12px; font-weight: 600; color: #6366f1; text-align: center; cursor: pointer; text-decoration: none;">🎬 Aprenda a usar!</a>
                <div id="login-msg" style="margin-top: 12px; font-size: 12px; font-weight: 500; color: #94a3b8; text-align: center;"></div>
            </div>
        </div>
    `;
  document.body.appendChild(widget);

  // ==========================================
  // 📐 LAYOUT TOGGLE (SIDEBAR / FLOATING)
  // ==========================================
  const btnLayout = document.getElementById("btn-layout");
  const floatingSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><line x1="3" x2="21" y1="9" y2="9"/><line x1="9" x2="9" y1="21" y2="9"/></svg>';
  const sidebarSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><line x1="15" x2="15" y1="3" y2="21"/></svg>';

  const applyLayout = () => {
    if (currentLayout === "sidebar") {
      widget.classList.add("nexus-sidebar");
      widget.style.left = "auto";
      widget.style.top = "0";
      widget.style.right = "0";
      widget.style.bottom = "0";
      if (btnLayout) btnLayout.innerHTML = floatingSvg;
      if (btnLayout) btnLayout.title = "Mudar para layout flutuante";
    } else {
      widget.classList.remove("nexus-sidebar");
      const savedPos = JSON.parse(localStorage.getItem("nexus_widget_pos") || "null");
      if (savedPos && savedPos.left != null && savedPos.top != null) {
        widget.style.left = savedPos.left + "px";
        widget.style.top = savedPos.top + "px";
        widget.style.right = "auto";
        widget.style.bottom = "auto";
      } else {
        widget.style.bottom = "20px";
        widget.style.right = "20px";
        widget.style.left = "auto";
        widget.style.top = "auto";
      }
      if (btnLayout) btnLayout.innerHTML = sidebarSvg;
      if (btnLayout) btnLayout.title = "Mudar para layout fixo (lateral)";
    }
    applyMinimizeState();
  };

  btnLayout.addEventListener("click", (e) => {
    e.stopPropagation();
    currentLayout = currentLayout === "floating" ? "sidebar" : "floating";
    localStorage.setItem("nexus_layout", currentLayout);
    applyLayout();
  });

  // ==========================================
  // 🌙 DARK MODE
  // ==========================================
  const btnDarkMode = document.getElementById("btn-darkmode");

  const sunSvg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';
  const moonSvg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
  const applyDarkMode = () => {
    if (isDarkMode) {
      widget.classList.add("nexus-dark");
      widget.style.background = "#0f172a";
      widget.style.color = "#f1f5f9";
      widget.style.borderColor = "#1e293b";
      btnDarkMode.innerHTML = sunSvg;
    } else {
      widget.classList.remove("nexus-dark");
      widget.style.background = "#ffffff";
      widget.style.color = "#0f172a";
      widget.style.borderColor = "#f1f5f9";
      btnDarkMode.innerHTML = moonSvg;
    }
  };
  applyDarkMode();

  btnDarkMode.addEventListener("click", (e) => {
    e.stopPropagation();
    isDarkMode = !isDarkMode;
    localStorage.setItem("nexus_dark_mode", isDarkMode);
    applyDarkMode();
  });

  // ==========================================
  // 🔔 SOUND TOGGLE (HEADER)
  // ==========================================
  const btnSound = document.getElementById("btn-sound");
  const soundOnSvg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
  const soundOffSvg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
  const applySoundIcon = () => {
    btnSound.innerHTML = notificationsEnabled ? soundOnSvg : soundOffSvg;
    btnSound.style.color = notificationsEnabled ? "hsl(234, 89%, 56%)" : "";
  };
  applySoundIcon();
  btnSound.addEventListener("click", async (e) => {
    e.stopPropagation();
    notificationsEnabled = !notificationsEnabled;
    localStorage.setItem("nexus_notifications", notificationsEnabled);
    if (notificationsEnabled && Notification.permission === "default") {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        notificationsEnabled = false;
        localStorage.setItem("nexus_notifications", "false");
      }
    }
    applySoundIcon();
  });

  // ==========================================
  // ─ MINIMIZAR / MAXIMIZAR
  // ==========================================
  const btnMinimize = document.getElementById("btn-minimize");
  const widgetContent = document.getElementById("widget-content");

  const applyMinimizeState = () => {
    const btnSound = document.getElementById("btn-sound");
    const btnLayout = document.getElementById("btn-layout");
    const btnDarkmode = document.getElementById("btn-darkmode");
    const proBadge = widget.querySelector(".nexus-header-pro-badge");
    
    if (isMinimized) {
      widgetContent.style.display = "none";
      if (currentLayout === "sidebar") {
        widget.style.width = "60px";
        widget.classList.add("nexus-minimized");
      } else {
        widget.style.width = "auto";
        widget.style.maxWidth = "200px";
      }
      widget.style.padding = "10px 14px";
      widget.style.borderRadius = currentLayout === "sidebar" ? "0" : "16px";
      if (btnSound) btnSound.style.display = "none";
      if (btnLayout) btnLayout.style.display = "none";
      if (btnDarkmode) btnDarkmode.style.display = "none";
      if (proBadge) proBadge.style.display = "none";
      btnMinimize.innerHTML =
        '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/></svg>';
    } else {
      widgetContent.style.display = "";
      widget.style.width = currentLayout === "sidebar" ? "380px" : "360px";
      widget.style.maxWidth = "";
      widget.style.padding = "16px";
      widget.style.borderRadius = currentLayout === "sidebar" ? "0" : "24px";
      widget.classList.remove("nexus-minimized");
      if (btnSound) btnSound.style.display = "";
      if (btnLayout) btnLayout.style.display = "";
      if (btnDarkmode) btnDarkmode.style.display = "";
      if (proBadge) proBadge.style.display = "";
      btnMinimize.innerHTML =
        '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/></svg>';
    }
  };

  applyLayout();

  btnMinimize.addEventListener("click", (e) => {
    e.stopPropagation();
    isMinimized = !isMinimized;
    localStorage.setItem("nexus_minimized", isMinimized);
    applyMinimizeState();
  });

  // ==========================================
  // 🖱️ LÓGICA DE DRAG AND DROP (ARRASTAR)
  // ==========================================
  const handle = document.getElementById("drag-handle");
  let isDragging = false;
  let offsetX, offsetY;
  let dragRequestId = null;

  handle.addEventListener("mousedown", (e) => {
    if (e.target.closest(".nexus-minimize-btn")) return;
    if (currentLayout === "sidebar") return;
    isDragging = true;
    widget.classList.add("nexus-is-dragging");
    const rect = widget.getBoundingClientRect();
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;

    widget.style.bottom = "auto";
    widget.style.right = "auto";
    widget.style.left = rect.left + "px";
    widget.style.top = rect.top + "px";
  });

  document.addEventListener("mousemove", (e) => {
    if (!isDragging) return;

    const currentX = e.clientX;
    const currentY = e.clientY;

    if (dragRequestId) {
      cancelAnimationFrame(dragRequestId);
    }

    dragRequestId = requestAnimationFrame(() => {
      widget.style.left = currentX - offsetX + "px";
      widget.style.top = currentY - offsetY + "px";
    });
  });

  document.addEventListener("mouseup", () => {
    if (isDragging) {
      isDragging = false;
      widget.classList.remove("nexus-is-dragging");
      if (dragRequestId) {
        cancelAnimationFrame(dragRequestId);
        dragRequestId = null;
      }
      // Cache position
      const rect = widget.getBoundingClientRect();
      localStorage.setItem("nexus_widget_pos", JSON.stringify({ left: rect.left, top: rect.top }));
    }
  });

  const viewLogin = document.getElementById("view-login");
  const licenseInput = document.getElementById("license-input");
  const btnValidate = document.getElementById("btn-validate");
  const loginMsg = document.getElementById("login-msg");
  const btnGetKey = document.getElementById("btn-get-key");

  btnGetKey.addEventListener("click", () => {
    window.open("https://nexxus-pro.online", "_blank");
  });

  const validateTokenSupabase = async (token, sessionId = null) => {
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/validate-license`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-license-key": token || "",
        },
        body: JSON.stringify({ session_id: sessionId }),
      });
      if (!response.ok && response.status !== 403) throw new Error();
      return await response.json();
    } catch (error) {
      return { valida: false };
    }
  };

  // ==========================================
  // ⚡ TEMPLATES DE PROMPT
  // ==========================================
  const promptTemplates = [
    { icon: "🔧", label: "Corrigir bugs", prompt: "Analise o código e identifique todos os bugs, erros e falhas. Corrija cada um deles explicando o problema e a solução aplicada." },
    { icon: "📝", label: "Refatorar", prompt: "Elabore um plano completo de refatoração e otimização do sistema em etapas." },
    { icon: "🛡️", label: "Tratar erros", prompt: "Implemente tratamento de erros robusto em todo o código, incluindo try/catch, validações e mensagens de erro amigáveis para o usuário." },
    { icon: "⚡", label: "Otimizar", prompt: "Analise e otimize a performance do sistema, identificando gargalos, melhorando queries, reduzindo re-renders e aplicando boas práticas." },
    { icon: "💬", label: "Comentários", prompt: "Adicione comentários claros e documentação em todo o código, explicando a lógica, parâmetros e retornos de cada função." },
    { icon: "🧪", label: "Testes", prompt: "Crie testes unitários completos para todas as funções e componentes, cobrindo cenários de sucesso, erro e edge cases." },
    { icon: "🎨", label: "Melhorar UI", prompt: "Melhore a interface do usuário tornando-a mais moderna, responsiva e acessível, seguindo boas práticas de UX/UI." },
    { icon: "📦", label: "Componentizar", prompt: "Reorganize o código separando em componentes reutilizáveis, bem estruturados e com responsabilidades únicas." },
    { icon: "🔍", label: "Code review", prompt: "Faça uma revisão completa do código identificando problemas de qualidade, segurança, performance e sugerindo melhorias." },
  ];

  // ==========================================
  // 🏗️ CONSTRUÇÃO DINÂMICA DO CHAT
  // ==========================================
  const buildChatInterface = (token, nome, tipo, commandCount, creditLimit, expiresAt) => {
    viewLogin.style.display = "none";

    const isBasic = tipo === "basic";
    const isPack = tipo === "pack";
    const planLabel = tipo ? tipo.toUpperCase() : "PRO";

    // Store credit info
    let currentCommandCount = commandCount || 0;
    let currentCreditLimit = creditLimit || null;

    const chatContainer = document.createElement("div");
    chatContainer.id = "view-chat";

    // Credit bar color logic
    const getCreditBarColor = (used, total) => {
      if (!total) return "hsl(234, 89%, 56%)";
      const pct = (used / total) * 100;
      if (pct >= 90) return "hsl(0, 84%, 60%)";
      if (pct >= 70) return "hsl(25, 95%, 53%)";
      return "hsl(142, 71%, 45%)";
    };

    const creditPct = currentCreditLimit ? Math.min((currentCommandCount / currentCreditLimit) * 100, 100) : 0;
    const creditColor = getCreditBarColor(currentCommandCount, currentCreditLimit);

    chatContainer.innerHTML = `
            <div class="nexus-user-badge">
                <div style="display: flex; flex-direction: column; gap: 4px;">
                    <div style="font-size: 13px; font-weight: 700;">${nome || "Usuário"}</div>
                    <div style="display: flex; align-items: center; gap: 6px;">
                        <span class="nexus-plan-badge">${planLabel}</span>
                        <span id="capture-status" style="font-size: 11px; color: #6366f1; font-weight: 500;">📂 Abra um projeto</span>
                    </div>
                </div>
                <button id="btn-logout" class="nexus-logout-btn">Sair</button>
                ${
                  tipo === "test" && expiresAt
                    ? `
                <div id="nexus-test-timer" class="nexus-test-timer">
                    <div class="nexus-test-timer-label">
                        <span>⏱ Teste expira em <span id="nexus-timer-text">--:--</span></span>
                    </div>
                    <div class="nexus-test-timer-bar-bg">
                        <div id="nexus-timer-bar" class="nexus-test-timer-bar-fill" style="width: 100%; background: hsl(142, 71%, 45%);"></div>
                    </div>
                </div>
                `
                    : ""
                }
            </div>
            ${
              isPack && currentCreditLimit
                ? `
            <div id="credit-container" class="nexus-credit-container">
                <div class="nexus-credit-label">
                    <span>📦 Créditos</span>
                    <span id="credit-text">${currentCommandCount} / ${currentCreditLimit}</span>
                </div>
                <div class="nexus-credit-bar-bg">
                    <div id="credit-bar-fill" class="nexus-credit-bar-fill" style="width: ${creditPct}%; background: ${creditColor};"></div>
                </div>
            </div>
            `
                : ""
            }

            <input type="checkbox" id="custom-chat-only-toggle" style="display:none;" ${isBasic ? "disabled" : ""}>
            <input type="checkbox" id="custom-capture-toggle" style="display:none;" ${isBasic ? "disabled" : ""}>
            <input type="checkbox" id="custom-notification-toggle" style="display:none;" ${notificationsEnabled ? "checked" : ""}>

            <!-- WAITING SCREEN (shown before sync) -->
            <div id="nexus-waiting-screen" class="nexus-waiting-screen">
                <div class="nexus-waiting-icon">📂</div>
                <div class="nexus-waiting-title">Abra seu projeto para iniciar!</div>
                <div class="nexus-waiting-subtitle">A extensão será ativada automaticamente quando você abrir um projeto no Lovable.</div>
                <div class="nexus-waiting-steps">
                    <div class="nexus-waiting-step"><span class="nexus-waiting-step-num">1</span> Acesse o Lovable e abra um projeto</div>
                    <div class="nexus-waiting-step"><span class="nexus-waiting-step-num">2</span> Aguarde a sincronização automática</div>
                    <div class="nexus-waiting-step"><span class="nexus-waiting-step-num">3</span> Comece a usar o Nexus Pro! 🚀</div>
                </div>
            </div>

            <!-- CHAT TOOLS (hidden until sync) -->
            <div id="nexus-chat-tools" style="display: none;">
                <div id="nexus-files-preview" class="nexus-files-preview" style="display: none;"></div>
                <textarea id="custom-chat-input" class="nexus-input" style="height: 120px; resize: vertical; min-height: 80px; max-height: 400px;" placeholder="Digite seu comando..." disabled></textarea>

                <div class="nexus-action-bar">
                    <div class="nexus-action-icons-group">
                        <button id="btn-attach" class="nexus-action-icon" style="${isBasic ? "display: none;" : ""}" title="Anexar arquivos (máx 5)">
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
                        </button>
                        <input type="file" id="nexus-file-input" multiple accept="image/png,image/jpeg,image/webp,application/pdf,audio/*,video/*,.doc,.docx,.xls,.xlsx,.pptx,.txt,.csv,.json,.xml,.md" style="display: none;">
                        <button id="btn-voice" class="nexus-action-icon" style="${tipo === "basic" ? "display: none;" : ""}" title="Digitação por voz">
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
                        </button>
                        <button id="btn-capture-action" class="nexus-action-icon" style="${isBasic ? "display: none;" : ""}" title="Capturar Texto">
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>
                        </button>
                        <button id="btn-think-action" class="nexus-action-icon" style="${isBasic ? "display: none;" : ""}" title="Modo Pensar">
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>
                        </button>
                        <button id="btn-rewrite-action" class="nexus-action-icon" style="${isBasic ? "display: none;" : ""}" title="Reescrever Prompt">
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>
                        </button>
                    </div>
                    <button id="custom-chat-send" class="nexus-send-btn" disabled>Enviar</button>
                </div>
                <div id="custom-chat-log" class="nexus-log"></div>
                <div class="nexus-shortcuts-title">⚡ ATALHOS RÁPIDOS</div>
                <div class="nexus-shortcuts-grid">
                    ${promptTemplates
                      .map((t, i) => {
                        const label = typeof t.label === "function" ? t.label() : t.label;
                        return `<button class="nexus-shortcut-btn" data-idx="${i}">${t.icon} ${label}</button>`;
                      })
                      .join("")}
                </div>
                <div style="margin-top: 8px;">
                    <button id="btn-remove-badge" class="nexus-shortcut-btn" style="width: 100%; padding: 8px 12px; font-size: 11px; font-weight: 600; background: hsla(0, 84%, 60%, 0.08); border-color: hsla(0, 84%, 60%, 0.3); color: hsl(0, 84%, 60%);">🚫 Remover marca d'água Lovable</button>
                </div>
                <div class="nexus-support-center">
                    <a href="https://wa.me/5511993662905" target="_blank" rel="noopener noreferrer" id="nexus-support-link" title="Suporte">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                        Suporte
                    </a>
                </div>
            </div>
        `;

    widgetContent.appendChild(chatContainer);

    // ⏱ TEST TIMER LOGIC
    if (tipo === "test" && expiresAt) {
      const timerText = document.getElementById("nexus-timer-text");
      const timerBar = document.getElementById("nexus-timer-bar");
      const timerContainer = document.getElementById("nexus-test-timer");
      const totalDuration = 60 * 60; // 60 minutes in seconds (aligned with validar_licenca RPC)

      const getTimerColor = (remaining) => {
        if (remaining > 600) return "hsl(142, 71%, 45%)";
        if (remaining > 300) return "hsl(25, 95%, 53%)";
        return "hsl(0, 84%, 60%)";
      };

      const updateTimer = () => {
        const now = Date.now();
        const expiresMs = new Date(expiresAt).getTime();
        const remainingMs = expiresMs - now;
        const remainingRaw = Math.max(0, Math.floor(remainingMs / 1000));
        const remainingSec = Math.min(remainingRaw, totalDuration);
        const mins = Math.floor(remainingSec / 60);
        const secs = remainingSec % 60;
        const pct = Math.max(0, (remainingSec / totalDuration) * 100);
        const color = getTimerColor(remainingSec);

        if (timerText) timerText.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
        if (timerBar) {
          timerBar.style.width = `${pct}%`;
          timerBar.style.background = color;
        }
        if (timerContainer) {
          if (remainingSec <= 300) {
            timerContainer.classList.add("nexus-timer-critical");
          } else {
            timerContainer.classList.remove("nexus-timer-critical");
          }
        }

        if (remainingRaw <= 0) {
          clearInterval(timerInterval);
          lockWidget("expirado");
        }
      };

      updateTimer();
      const timerInterval = setInterval(updateTimer, 1000);
    }

    const statusBox = document.getElementById("capture-status");
    const inputMsg = document.getElementById("custom-chat-input");
    const btnSendChat = document.getElementById("custom-chat-send");
    const logBox = document.getElementById("custom-chat-log");
    const toggleChatOnly = document.getElementById("custom-chat-only-toggle");
    const toggleCapture = document.getElementById("custom-capture-toggle");
    const toggleNotification = document.getElementById("custom-notification-toggle");
    const btnLogout = document.getElementById("btn-logout");

    // ==========================================
    // 🔲 SHORTCUT GRID CLICK HANDLERS
    // ==========================================
    const shortcutBtns = chatContainer.querySelectorAll(".nexus-shortcut-btn");
    shortcutBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = parseInt(btn.dataset.idx);
        const t = promptTemplates[idx];
        const label = typeof t.label === "function" ? t.label() : t.label;
        inputMsg.value = t.prompt || label;
        inputMsg.focus();
      });
    });

    // ==========================================
    // 🚫 REMOVER BADGE LOVABLE
    // ==========================================
    const btnRemoveBadge = document.getElementById("btn-remove-badge");
    if (btnRemoveBadge) {
      btnRemoveBadge.addEventListener("click", async () => {
        const activeProjectId = getCurrentProjectIdFromPage();
        if (!activeProjectId) {
          logBox.innerHTML = '<span style="color: hsl(0, 84%, 60%);">❌ Não foi possível identificar o projeto atual.</span>';
          return;
        }

        let freshToken = null;
        try {
          freshToken = await fetchFreshProjectToken(activeProjectId);
          if (freshToken) {
            capturedProjectId = activeProjectId;
          }
        } catch (refreshErr) {
          console.warn("[NexxusPRO] Falha ao renovar token para remove-badge:", refreshErr);
        }

        const tokenCandidates = buildRemoveBadgeTokenCandidates(activeProjectId, freshToken);
        if (tokenCandidates.length === 0) {
          logBox.innerHTML = '<span style="color: hsl(0, 84%, 60%);">❌ Token Lovable não capturado ainda.</span>';
          return;
        }

        btnRemoveBadge.disabled = true;
        btnRemoveBadge.textContent = "⏳ Removendo...";
        logBox.innerHTML = '<span style="color: hsl(234, 89%, 56%);">🔄 Removendo marca d\'água e fazendo deploy...</span>';

        try {
          const response = await fetch(SUPABASE_URL + "/functions/v1/remove-badge", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-license-key": token || "",
            },
            body: JSON.stringify({
              tokens_lovable: tokenCandidates,
              projeto_id: activeProjectId,
              session_id: currentSessionId,
            }),
          });

          const data = await response.json().catch(() => ({}));

          if (response.ok && data.success) {
            logBox.innerHTML = '<span style="color: hsl(142, 71%, 45%);">✅ Marca d\'água removida e deploy realizado!</span>';
            btnRemoveBadge.textContent = "✅ Badge removida!";
            btnRemoveBadge.style.background = "hsla(142, 71%, 45%, 0.1)";
            btnRemoveBadge.style.color = "hsl(142, 71%, 45%)";
            btnRemoveBadge.style.borderColor = "hsla(142, 71%, 45%, 0.3)";
            setTimeout(() => {
              btnRemoveBadge.textContent = "🚫 Remover marca d'água Lovable";
              btnRemoveBadge.style.background = "hsla(0, 84%, 60%, 0.08)";
              btnRemoveBadge.style.color = "hsl(0, 84%, 60%)";
              btnRemoveBadge.style.borderColor = "hsla(0, 84%, 60%, 0.3)";
              btnRemoveBadge.disabled = false;
            }, 5000);
            return;
          }

          const finalData = data;
          const finalResponse = response;

          const errorMsg = finalData.error === "badge_api_error" && Number(finalData.status) === 401
            ? "Token Lovable inválido para este projeto. Recarregue a página e tente novamente."
            : finalData.error === "badge_api_error"
            ? "Erro na API do Lovable. Verifique se você tem permissão."
            : finalData.error === "deploy_error"
            ? "Badge removida, mas o deploy falhou. Faça deploy manualmente."
            : finalData.error === "rate_limited"
            ? "Muitas tentativas. Aguarde 1 minuto."
            : finalData.error || `Erro desconhecido (${finalResponse?.status || "sem_status"})`;

          logBox.innerHTML = `<span style="color: hsl(0, 84%, 60%);">❌ ${errorMsg}</span>`;
          btnRemoveBadge.textContent = "🚫 Remover marca d'água Lovable";
          btnRemoveBadge.disabled = false;
        } catch (err) {
          logBox.innerHTML = '<span style="color: hsl(0, 84%, 60%);">❌ Falha de comunicação com o servidor.</span>';
          btnRemoveBadge.textContent = "🚫 Remover marca d'água Lovable";
          btnRemoveBadge.disabled = false;
        }
      });
    }

    // ==========================================
    // 🎬 ACTION BAR ICON TOGGLES
    // ==========================================
    const btnCaptureAction = document.getElementById("btn-capture-action");
    const btnThinkAction = document.getElementById("btn-think-action");

    if (btnCaptureAction) {
      btnCaptureAction.addEventListener("click", () => {
        const isActive = toggleCapture.checked;
        toggleCapture.checked = !isActive;
        btnCaptureAction.classList.toggle("active", !isActive);
        toggleCapture.dispatchEvent(new Event("change"));
      });
    }
    if (btnThinkAction) {
      btnThinkAction.addEventListener("click", () => {
        const isActive = toggleChatOnly.checked;
        toggleChatOnly.checked = !isActive;
        btnThinkAction.classList.toggle("active", !isActive);
      });
    }

    // ==========================================
    // ✨ REESCREVER PROMPT (via Lovable API)
    // ==========================================
    const btnRewriteAction = document.getElementById("btn-rewrite-action");
    if (btnRewriteAction) {
      btnRewriteAction.addEventListener("click", async () => {
        const currentText = inputMsg.value.trim();
        if (!currentText) {
          logBox.innerHTML = '<span style="color: hsl(25, 95%, 53%);">⚠️ Digite um prompt para reescrever.</span>';
          return;
        }
        if (!capturedToken || !capturedProjectId) {
          logBox.innerHTML = '<span style="color: hsl(0, 84%, 60%);">⚠️ Aguarde a sincronização.</span>';
          return;
        }

        btnRewriteAction.classList.add("rewriting");
        logBox.innerHTML = '<span style="color: hsl(234, 89%, 56%);">✍️ Reescrevendo prompt...</span>';

        const WEBHOOK_URL = "https://iuvzpvhaxlrbwaitizci.supabase.co/functions/v1/rewrite-prompt";
        try {
          const response = await fetch(WEBHOOK_URL, {
            method: "POST",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
              "x-license-key": token || "",
            },
            body: JSON.stringify({
              projeto_id: capturedProjectId,
              token_lovable: capturedToken,
              text: currentText,
              session_id: currentSessionId,
            }),
          });

          if (response.ok) {
            const data = await response.json().catch(() => ({}));
            if (data.session_id && currentLicense) {
              currentSessionId = data.session_id;
              persistSession(currentLicense, data.session_id);
            }
            if (data.success !== false) {
              logBox.innerHTML =
                '<span style="color: hsl(142, 71%, 45%);">✅ Prompt reescrito! Verifique o resultado no Lovable.</span>';
            } else {
              logBox.innerHTML = `<span style="color: hsl(0, 84%, 60%);">${data.error_display || "❌ Erro ao reescrever."}</span>`;
            }
          } else {
            logBox.innerHTML = '<span style="color: hsl(0, 84%, 60%);">❌ Erro na requisição de reescrita.</span>';
          }
        } catch (err) {
          logBox.innerHTML = '<span style="color: hsl(0, 84%, 60%);">❌ Falha na conexão.</span>';
        } finally {
          btnRewriteAction.classList.remove("rewriting");
        }
      });
    }

    // 📤 UPLOAD / ANEXO DE ARQUIVO (DIRETO VIA API)
    // ==========================================
    const btnAttach = document.getElementById("btn-attach");
    const fileInput = document.getElementById("nexus-file-input");
    const filesPreview = document.getElementById("nexus-files-preview");
    const MAX_FILES = 15;
    let attachedFiles = []; // Array of { file_id, file_name, previewUrl, file_type }

    const renderFilesPreview = () => {
      if (attachedFiles.length === 0) {
        filesPreview.style.display = "none";
        filesPreview.innerHTML = "";
        return;
      }
      filesPreview.style.display = "flex";
      filesPreview.innerHTML =
        attachedFiles
          .map((f, idx) => {
            const isImage = f.file_type && f.file_type.startsWith("image/");
            const icon = getFileIcon(f.file_type);
            const truncName = f.file_name.length > 22 ? f.file_name.substring(0, 19) + "..." : f.file_name;
            const thumbHtml =
              isImage && f.previewUrl
                ? `<img class="nexus-file-thumb" src="${f.previewUrl}" alt="Preview">`
                : `<span style="font-size: 20px; flex-shrink: 0;">${icon}</span>`;
            return `
                    <div class="nexus-file-item" data-idx="${idx}">
                        ${thumbHtml}
                        <div class="nexus-file-info">
                            <div class="nexus-file-name" title="${f.file_name}">${truncName}</div>
                            <div class="nexus-image-size">${f.sizeLabel || ""}</div>
                        </div>
                        <button class="nexus-remove-file" data-idx="${idx}" title="Remover">✕</button>
                    </div>
                `;
          })
          .join("") + `<div class="nexus-files-counter">${attachedFiles.length}/${MAX_FILES} arquivos</div>`;

      filesPreview.querySelectorAll(".nexus-remove-file").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const idx = parseInt(btn.dataset.idx);
          removeFileAt(idx);
        });
      });
    };

    const removeFileAt = (idx) => {
      const f = attachedFiles[idx];
      if (f && f.previewUrl) URL.revokeObjectURL(f.previewUrl);
      attachedFiles.splice(idx, 1);
      renderFilesPreview();
    };

    const clearAllAttachments = () => {
      attachedFiles.forEach((f) => {
        if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
      });
      attachedFiles = [];
      filesPreview.style.display = "none";
      filesPreview.innerHTML = "";
      fileInput.value = "";
    };

    const handleFileAttachment = async (file) => {
      if (!capturedToken) {
        logBox.innerHTML = '<span style="color: hsl(0, 84%, 60%);">❌ Aguarde a sincronização com o projeto.</span>';
        return;
      }
      if (attachedFiles.length >= MAX_FILES) {
        logBox.innerHTML = `<span style="color: hsl(0, 84%, 60%);">❌ Máximo de ${MAX_FILES} arquivos atingido.</span>`;
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        logBox.innerHTML = `<span style="color: hsl(0, 84%, 60%);">❌ Arquivo muito grande (${formatFileSize(file.size)}). Máx: 20MB.</span>`;
        return;
      }

      const isImage = ACCEPTED_IMG_TYPES.includes(file.type);
      let fileToUpload = file;
      let previewUrl = null;
      let sizeLabel = formatFileSize(file.size);

      try {
        if (isImage) {
          logBox.innerHTML = '<span style="color: hsl(220, 9%, 46%);">🔄 Comprimindo imagem...</span>';
          const result = await compressImageToBlob(file);
          fileToUpload = new File([result.blob], file.name || "image.jpg", { type: result.type });
          previewUrl = URL.createObjectURL(result.blob);
          sizeLabel = formatFileSize(result.size);
        }

        logBox.innerHTML = `<span style="color: hsl(234, 89%, 56%);">📤 Enviando ${file.name || "arquivo"}...</span>`;

        const uploadResult = await uploadFileDirect(fileToUpload, capturedToken);

        attachedFiles.push({
          file_id: uploadResult.file_id,
          file_name: uploadResult.file_name,
          previewUrl,
          file_type: fileToUpload.type,
          sizeLabel,
        });

        renderFilesPreview();
        logBox.innerHTML = `<span style="color: hsl(142, 71%, 45%);">✅ ${attachedFiles.length} arquivo(s) anexado(s)</span>`;
      } catch (err) {
        console.error("[NexxusPRO] Erro no upload:", err);
        logBox.innerHTML = `<span style="color: hsl(0, 84%, 60%);">❌ Falha no upload: ${err.message}</span>`;
      }
    };

    const handleMultipleFiles = async (files) => {
      const filesToProcess = Array.from(files).slice(0, MAX_FILES - attachedFiles.length);
      if (filesToProcess.length < files.length) {
        logBox.innerHTML = `<span style="color: hsl(25, 95%, 53%);">⚠️ Apenas ${filesToProcess.length} de ${files.length} serão anexados (limite: ${MAX_FILES})</span>`;
      }
      for (const file of filesToProcess) {
        await handleFileAttachment(file);
      }
    };

    btnAttach.addEventListener("click", () => {
      if (attachedFiles.length >= MAX_FILES) {
        logBox.innerHTML = `<span style="color: hsl(0, 84%, 60%);">❌ Máximo de ${MAX_FILES} arquivos atingido.</span>`;
        return;
      }
      fileInput.click();
    });
    fileInput.addEventListener("change", (e) => {
      if (e.target.files && e.target.files.length > 0) {
        handleMultipleFiles(e.target.files);
        fileInput.value = "";
      }
    });

    // Paste listener (images only)
    inputMsg.addEventListener("paste", (e) => {
      if (isBasic) return;
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith("image/")) {
          e.preventDefault();
          const file = items[i].getAsFile();
          if (file) handleFileAttachment(file);
          return;
        }
      }
    });

    // (Notifications now handled by header sound button)
    // (Templates now handled by shortcut grid)

    // ==========================================
    // 📊 ATUALIZAR BARRA DE CRÉDITOS
    // ==========================================
    const updateCreditBar = (count, limit) => {
      currentCommandCount = count;
      currentCreditLimit = limit;
      const creditText = document.getElementById("credit-text");
      const creditBarFill = document.getElementById("credit-bar-fill");
      if (!creditText || !creditBarFill) return;
      const pct = limit ? Math.min((count / limit) * 100, 100) : 0;
      const color = getCreditBarColor(count, limit);
      creditText.textContent = `${count} / ${limit}`;
      creditBarFill.style.width = `${pct}%`;
      creditBarFill.style.background = color;
    };

    btnLogout.addEventListener("click", () => {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      clearStoredSession();
      location.reload();
    });

    const currentLicense = token;

    const unlockWidget = () => {
      // Check if captured token is already expired before unlocking
      if (capturedToken && isTokenExpired(capturedToken)) {
        console.log("[NexxusPRO] Token capturado já expirado — auto-refresh desativado.");
        triggerTokenRefreshReload();
        return;
      }

      if (statusBox) statusBox.style.color = "hsl(142, 71%, 45%)";
      const projectLabel =
        capturedProjectDetails && capturedProjectDetails.display_name
          ? capturedProjectDetails.display_name
          : capturedProjectId 
            ? capturedProjectId.substring(0, 6) + "…"
            : "Projeto";
      if (statusBox) statusBox.textContent = `${projectLabel} ✅`;
      inputMsg.disabled = false;
      inputMsg.style.color = "hsl(222, 47%, 11%)";
      btnSendChat.disabled = false;
      btnSendChat.style.cursor = "pointer";

      // Hide waiting screen, show chat tools
      const waitingScreen = document.getElementById("nexus-waiting-screen");
      const chatTools = document.getElementById("nexus-chat-tools");
      if (waitingScreen) waitingScreen.style.display = "none";
      if (chatTools) chatTools.style.display = "block";

      if (!isBasic) {
        toggleChatOnly.disabled = false;
        toggleCapture.disabled = false;
      }

    };

    const lockWidget = (motivo) => {
      inputMsg.disabled = true;
      inputMsg.value = "";
      btnSendChat.disabled = true;
      btnSendChat.style.cursor = "not-allowed";
      toggleChatOnly.disabled = true;
      toggleChatOnly.checked = false;
      toggleCapture.disabled = true;
      toggleCapture.checked = false;
      if (btnCaptureAction) btnCaptureAction.classList.remove("active");
      if (btnThinkAction) btnThinkAction.classList.remove("active");
      document.body.classList.remove("capturing-mode");
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      clearStoredSession();
      currentSessionId = null;

      const waitingScreen = document.getElementById("nexus-waiting-screen");
      const chatTools = document.getElementById("nexus-chat-tools");

      const lockModes = {
        sessao_duplicada: { status: "⚠️ Sessão encerrada! Outro dispositivo.", log: "Acesso revogado: uso simultâneo detectado.", showChat: true },
        usuario_banido: { status: "⛔ Conta suspensa!", log: 'Sua conta foi suspensa por atividade irregular. Entre em contato pelo <a href="https://wa.me/5511993662905" target="_blank" style="color: hsl(142, 71%, 45%); text-decoration: underline;">WhatsApp</a> se acredita que houve um erro.', showChat: true },
        creditos_esgotados: { status: "⚠️ Créditos esgotados!", log: "Acesse nexxus-pro.online para comprar mais créditos.", showChat: true },
        expirado: { status: "⏱ Teste expirado!", log: '⏱ Tempo de teste esgotado. Adquira uma licença em <a href="https://nexxus-pro.online" target="_blank" style="color: hsl(234, 89%, 56%); text-decoration: underline;">nexxus-pro.online</a>', showChat: true },
      };

      const mode = lockModes[motivo];
      if (mode) {
        if (waitingScreen) waitingScreen.style.display = "none";
        if (chatTools) chatTools.style.display = "block";
        if (statusBox) { statusBox.style.color = "hsl(0, 84%, 60%)"; statusBox.textContent = mode.status; }
        logBox.innerHTML = `<span style="color: hsl(${motivo === 'creditos_esgotados' || motivo === 'expirado' ? '25, 95%, 53%' : '0, 84%, 60%'});">${mode.log}</span>`;
        if (motivo === "expirado") {
          const timerContainer = document.getElementById("nexus-test-timer");
          if (timerContainer) timerContainer.remove();
        }
      } else {
        if (waitingScreen) waitingScreen.style.display = "flex";
        if (chatTools) chatTools.style.display = "none";
        if (statusBox) { statusBox.style.color = "hsl(234, 89%, 56%)"; statusBox.textContent = "📂 Abra um projeto"; }
      }
    };

    // Re-validação periódica a cada 2 minutos
    if (currentLicense) {
      setInterval(async () => {
        const result = await validateTokenSupabase(currentLicense, currentSessionId);
        if (!result.valida) {
          lockWidget(result.motivo);
        } else if (result.session_id) {
          currentSessionId = result.session_id;
          persistSession(currentLicense, result.session_id);
          // Update credit bar on heartbeat
          if (isPack && result.command_count !== undefined) {
            updateCreditBar(result.command_count, result.credit_limit);
          }
        }
      }, 120000);
    }

    // ==========================================
    // 🎯 LÓGICA DO CONTA-GOTAS DE PROMPT
    // ==========================================
    toggleCapture.addEventListener("change", (e) => {
      if (e.target.checked) {
        document.body.classList.add("capturing-mode");
        logBox.innerHTML = `<span style="color: hsl(234, 89%, 56%);">🎯 Mira ativada! Clique em qualquer texto para capturar.</span>`;
      } else {
        document.body.classList.remove("capturing-mode");
        logBox.innerHTML = ``;
      }
    });

    document.addEventListener(
      "click",
      function (e) {
        if (!toggleCapture.checked) return;
        if (e.target.closest("#custom-api-chat-widget")) return;

        e.preventDefault();
        e.stopPropagation();

        const textToCopy = e.target.innerText || e.target.textContent;

        if (textToCopy && textToCopy.trim() !== "") {
          inputMsg.value = textToCopy.trim();

          toggleCapture.checked = false;
          document.body.classList.remove("capturing-mode");

          inputMsg.style.borderColor = "hsl(234, 89%, 56%)";
          inputMsg.style.boxShadow = "0 0 0 3px hsla(234, 89%, 56%, 0.15)";
          setTimeout(() => {
            inputMsg.style.borderColor = "hsl(220, 13%, 91%)";
            inputMsg.style.boxShadow = "none";
          }, 500);

          logBox.innerHTML = `<span style="color: hsl(142, 71%, 45%);">✅ Texto capturado com sucesso!</span>`;
        }
      },
      true,
    );

    // ==========================================
    // 🎤 DIGITAÇÃO POR VOZ (Web Speech API)
    // ==========================================
    const btnVoice = document.getElementById("btn-voice");
    let voiceRecognition = null;
    let isRecording = false;

    try {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

      if (!SpeechRecognition) {
        if (btnVoice) btnVoice.style.display = "none";
        console.warn("[NexxusPRO] Web Speech API não suportada neste navegador");
      } else {
        voiceRecognition = new SpeechRecognition();
        voiceRecognition.lang = "pt-BR";
        voiceRecognition.continuous = true;
        voiceRecognition.interimResults = true;

        let finalTranscript = "";

        const micSvg =
          '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>';
        const stopSvg =
          '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="5" y="5" rx="2"/></svg>';

        voiceRecognition.onstart = () => {
          isRecording = true;
          btnVoice.classList.add("recording");
          btnVoice.innerHTML = stopSvg;
          btnVoice.title = "Parar gravação";
        };

        voiceRecognition.onresult = (event) => {
          let interim = "";
          finalTranscript = "";
          for (let i = 0; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += transcript;
            } else {
              interim += transcript;
            }
          }
          const input = document.getElementById("custom-chat-input");
          const baseText = input.dataset.preVoiceText || "";
          input.value = baseText + (baseText ? " " : "") + finalTranscript + interim;
        };

        voiceRecognition.onend = () => {
          isRecording = false;
          btnVoice.classList.remove("recording");
          btnVoice.innerHTML = micSvg;
          btnVoice.title = "Digitação por voz";
          const input = document.getElementById("custom-chat-input");
          const baseText = input.dataset.preVoiceText || "";
          if (finalTranscript) {
            input.value = baseText + (baseText ? " " : "") + finalTranscript;
          }
          delete input.dataset.preVoiceText;
          finalTranscript = "";
        };

        voiceRecognition.onerror = (event) => {
          isRecording = false;
          btnVoice.classList.remove("recording");
          btnVoice.innerHTML = micSvg;
          btnVoice.title = "Digitação por voz";
          const inputEl = document.getElementById("custom-chat-input");
          if (inputEl) delete inputEl.dataset.preVoiceText;
          if (event.error === "not-allowed") {
            logBox.textContent = "⚠️ Permissão de microfone negada.";
          } else if (event.error !== "aborted") {
            logBox.textContent = "⚠️ Erro no reconhecimento de voz.";
          }
        };

        btnVoice.addEventListener("click", () => {
          try {
            if (isRecording) {
              voiceRecognition.stop();
            } else {
              const input = document.getElementById("custom-chat-input");
              input.dataset.preVoiceText = input.value;
              finalTranscript = "";
              voiceRecognition.start();
            }
          } catch (e) {
            console.warn("[NexxusPRO] Erro ao iniciar/parar voz:", e);
            isRecording = false;
            btnVoice.classList.remove("recording");
            btnVoice.innerHTML = micSvg;
          }
        });
      }
    } catch (e) {
      console.warn("[NexxusPRO] Erro ao inicializar digitação por voz:", e);
      if (btnVoice) btnVoice.style.display = "none";
    }

    // Helper: extrair file_id da URL do Google Cloud Storage
    // URL format: https://storage.googleapis.com/gpt-engineer-file-uploads/{user_id}/{file_id}?...
    const extractFileIdFromUrl = (url) => {
      if (!url) return null;
      try {
        const match = url.match(/gpt-engineer-file-uploads\/[^\/]+\/([a-f0-9-]{36})/);
        return match ? match[1] : null;
      } catch (e) {
        return null;
      }
    };

    // ==========================================
    // 🕵️ INTERCEPTADOR HÍBRIDO (AUTO-CAPTURE)
    // ==========================================
    const startNetworkMonitor = () => {
      // === CAMADA 1: Fetch interceptor ===
      const originalFetch = window.fetch;
      const patchedFetch = async function (...args) {
        let url = typeof args[0] === "string" ? args[0] : args[0] instanceof Request ? args[0].url : "";
        const config = args[1] || {};

        try {
          if (url.includes("api.lovable.dev/projects/")) {
            const match = url.match(/projects\/([^\/]+)\//);
            if (match && match[1]) {
              let authHeader =
                config.headers instanceof Headers
                  ? config.headers.get("Authorization")
                  : config.headers
                    ? config.headers[Object.keys(config.headers).find((k) => k.toLowerCase() === "authorization")]
                    : null;

              if (authHeader && authHeader.startsWith("Bearer ")) {
                capturedToken = authHeader;
                hasTokenExpiryWarning = false;
                capturedProjectId = match[1];
                unlockWidget();
              }
            }
          }
        } catch (e) {}

        const response = await originalFetch.apply(this, args);

        // Detect expired Lovable token from API 401 responses
        try {
          if (url.includes("api.lovable.dev/") && response.status === 401 && capturedToken) {
            console.log("[NexxusPRO] API Lovable retornou 401 — token expirado.");
            triggerTokenRefreshReload();
          }
        } catch (e) {}

        // Interceptar /details para capturar dados do projeto
        try {
          if (url.includes("/details") && url.includes("api.lovable.dev/projects/") && response.ok) {
            const clone = response.clone();
            clone
              .json()
              .then((data) => {
                if (data && data.id) {
                  capturedProjectDetails = {
                    id: data.id,
                    workspace_id: data.workspace_id,
                    name: data.name,
                    display_name: data.display_name,
                    description: data.description,
                    tech_stack: data.tech_stack,
                    status: data.status,
                    visibility: data.visibility,
                    is_published: data.is_published,
                    url: data.url,
                    latest_screenshot_url: data.latest_screenshot_url,
                  };
                  console.log("[NexxusPRO] Detalhes do projeto capturados:", capturedProjectDetails.display_name);
                }
              })
              .catch(() => {});
          }
        } catch (e) {}

        try {
          if (url.includes("/auth-token") && response.ok) {
            const match = url.match(/projects\/([^\/]+)\/auth-token/);
            if (match && match[1]) {
              const clone = response.clone();
              clone
                .json()
                .then((data) => {
                  if (data && data.token) {
                    capturedToken = data.token.startsWith("Bearer ") ? data.token : `Bearer ${data.token}`;
                    hasTokenExpiryWarning = false;
                    capturedProjectId = match[1];
                    unlockWidget();
                  }
                })
                .catch(() => {});
            }
          }
        } catch (e) {}

        // Interceptar generate-upload-url para capturar file_id
        try {
          if (url.includes("files/generate-upload-url") && response.ok) {
            const clone = response.clone();
            clone
              .json()
              .then((data) => {
                console.log("[NexxusPRO] [FETCH] generate-upload-url response:", JSON.stringify(data));
                // file_id vem do path da URL, não do JSON diretamente
                const fileId = data.file_id || data.id || extractFileIdFromUrl(data.url);
                if (fileId) {
                  lastCapturedUpload = {
                    file_id: fileId,
                    file_name: data.file_name || "image.png",
                    url: data.url || data.upload_url,
                  };
                  console.log("[NexxusPRO] [FETCH] Upload capturado! file_id:", fileId);
                } else {
                  console.warn("[NexxusPRO] [FETCH] Resposta sem file_id identificável:", JSON.stringify(data));
                }
              })
              .catch((e) => {
                console.warn("[NexxusPRO] Erro ao parsear generate-upload-url:", e);
              });
          }
        } catch (e) {}

        return response;
      };
      window.fetch = patchedFetch;

      // === CAMADA 2: Proteger fetch com Object.defineProperty ===
      try {
        let currentFetch = patchedFetch;
        Object.defineProperty(window, "fetch", {
          get() {
            return currentFetch;
          },
          set(newFetch) {
            console.log("[NexxusPRO] Tentativa de sobrescrita de fetch detectada - re-wrapping");
            // Wrap the new fetch too so our interception stays active
            const wrappedNewFetch = async function (...args) {
              let url = typeof args[0] === "string" ? args[0] : args[0] instanceof Request ? args[0].url : "";
              const config = args[1] || {};

              // Capture token
              try {
                if (url.includes("api.lovable.dev/projects/")) {
                  const match = url.match(/projects\/([^\/]+)\//);
                  if (match && match[1]) {
                    let authHeader =
                      config.headers instanceof Headers
                        ? config.headers.get("Authorization")
                        : config.headers
                          ? config.headers[Object.keys(config.headers).find((k) => k.toLowerCase() === "authorization")]
                          : null;
                    if (authHeader && authHeader.startsWith("Bearer ")) {
                      capturedToken = authHeader;
                      hasTokenExpiryWarning = false;
                      capturedProjectId = match[1];
                      unlockWidget();
                    }
                  }
                }
              } catch (e) {}

              const response = await newFetch.apply(this, args);

              // Capture upload URL
              try {
                if (url.includes("files/generate-upload-url") && response.ok) {
                  const clone = response.clone();
                  clone
                    .json()
                    .then((data) => {
                      console.log("[NexxusPRO] [FETCH-REWRAP] generate-upload-url response:", JSON.stringify(data));
                      const fileId = data.file_id || data.id || extractFileIdFromUrl(data.url);
                      if (fileId) {
                        lastCapturedUpload = {
                          file_id: fileId,
                          file_name: data.file_name || "image.png",
                          url: data.url || data.upload_url,
                        };
                        console.log("[NexxusPRO] [FETCH-REWRAP] Upload capturado! file_id:", fileId);
                      }
                    })
                    .catch(() => {});
                }
              } catch (e) {}

              return response;
            };
            currentFetch = wrappedNewFetch;
          },
          configurable: true,
        });
      } catch (e) {
        console.warn("[NexxusPRO] defineProperty falhou:", e);
      }

      // === CAMADA 3: XMLHttpRequest interceptor ===
      const originalXHROpen = XMLHttpRequest.prototype.open;
      const originalXHRSend = XMLHttpRequest.prototype.send;

      XMLHttpRequest.prototype.open = function (method, url, ...rest) {
        this._nxUrl = typeof url === "string" ? url : String(url);
        this._nxMethod = method;
        return originalXHROpen.apply(this, [method, url, ...rest]);
      };

      XMLHttpRequest.prototype.send = function (...args) {
        if (this._nxUrl && this._nxUrl.includes("files/generate-upload-url")) {
          this.addEventListener("load", function () {
            try {
              if (this.status >= 200 && this.status < 300) {
                const data = JSON.parse(this.responseText);
                console.log("[NexxusPRO] [XHR] generate-upload-url response:", JSON.stringify(data));
                const fileId = data.file_id || data.id || extractFileIdFromUrl(data.url);
                if (fileId) {
                  lastCapturedUpload = {
                    file_id: fileId,
                    file_name: data.file_name || "image.png",
                    url: data.url || data.upload_url,
                  };
                  console.log("[NexxusPRO] [XHR] Upload capturado! file_id:", fileId);
                }
              }
            } catch (e) {
              console.warn("[NexxusPRO] Erro XHR parse:", e);
            }
          });
        }
        return originalXHRSend.apply(this, args);
      };

      // === CAMADA 4: PerformanceObserver fallback ===
      try {
        const perfObserver = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.name && entry.name.includes("generate-upload-url")) {
              console.log("[NexxusPRO] [PERF] PerformanceObserver detectou generate-upload-url:", entry.name);
              if (!lastCapturedUpload) {
                console.log("[NexxusPRO] [PERF] Nenhum interceptador capturou ainda - aguardando...");
              }
            }
          }
        });
        perfObserver.observe({ entryTypes: ["resource"] });
        console.log("[NexxusPRO] PerformanceObserver ativo");
      } catch (e) {
        console.warn("[NexxusPRO] PerformanceObserver nao suportado:", e);
      }

      console.log("[NexxusPRO] Tripla interceptação ativa (fetch + defineProperty + XHR + PerformanceObserver)");
    };

    startNetworkMonitor();
    
    // Initial check for current project from page
    const initialProjectId = getCurrentProjectIdFromPage();
    if (initialProjectId) {
      capturedProjectId = initialProjectId;
      unlockWidget();
    }

    // ==========================================
    // 🚀 DISPARO SEGURO (VIA N8N WEBHOOK)
    // ==========================================
    btnSendChat.addEventListener("click", async () => {
      if (!capturedToken || !capturedProjectId) return;
      const messageText = inputMsg.value.trim();
      if (!messageText && attachedFiles.length === 0) return;

      // Check if Lovable token is expired before sending
      if (capturedToken && isTokenExpired(capturedToken)) {
        triggerTokenRefreshReload();
        return;
      }

      if (currentLicense) {
        btnSendChat.disabled = true;
        logBox.innerText = "Verificando licença...";
        const check = await validateTokenSupabase(currentLicense, currentSessionId);
        if (!check.valida) {
          lockWidget(check.motivo);
          return;
        }
        if (check.session_id) {
          currentSessionId = check.session_id;
          persistSession(currentLicense, check.session_id);
        }
      }

      btnSendChat.disabled = true;
      logBox.innerText = "Enviando comando...";

      const WEBHOOK_URL = "https://iuvzpvhaxlrbwaitizci.supabase.co/functions/v1/proxy-command";

      try {
        const response = await fetch(WEBHOOK_URL, {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "x-license-key": token || "",
          },
          body: JSON.stringify({
            projeto_id: capturedProjectId,
            token_lovable: capturedToken,
            mensagem: messageText,
            modo_pensar: toggleChatOnly.checked,
            rota_atual: window.location.pathname,
            files: attachedFiles.map((f) => ({ file_id: f.file_id, file_name: f.file_name })),
            session_id: currentSessionId,
            projeto_nome: capturedProjectDetails ? capturedProjectDetails.name : null,
            projeto_visibilidade: capturedProjectDetails ? capturedProjectDetails.visibility : null,
            projeto_publicado: capturedProjectDetails ? capturedProjectDetails.is_published : null,
            projeto_url: capturedProjectDetails ? capturedProjectDetails.url : null,
            projeto_screenshot: capturedProjectDetails ? capturedProjectDetails.latest_screenshot_url : null,
          }),
        });

        if (response.ok) {
          const data = await response.json().catch(() => ({}));
          if (data.session_id && currentLicense) {
            currentSessionId = data.session_id;
            persistSession(currentLicense, data.session_id);
          }

          if (data.success === false) {
            // Detecta error_type real via fallback na mensagem
            let resolvedType = data.error_type;
            if (!resolvedType || resolvedType === "unknown") {
              const em = String(data.error_message || "");
              if (
                em.includes("402") ||
                em.toLowerCase().includes("payment required") ||
                em.toLowerCase().includes("out of credits")
              ) {
                resolvedType = "payment_required";
              } else if (em.includes("429")) {
                resolvedType = "rate_limited";
              } else if (em.includes("401") || em.includes("403")) {
                resolvedType = "unauthorized";
              }
            }

            // Stop flow on token expiration without automatic page reload
            if (resolvedType === "unauthorized") {
              triggerTokenRefreshReload();
              return;
            }

            // Handle fraud detection from server-side track_project_usage
            if (data.fraud_detected || data.error === "usuario_banido") {
              lockWidget("usuario_banido");
              logBox.innerHTML =
                '<span style="color: hsl(0, 84%, 60%);">🚫 Atividade suspeita detectada. Conta suspensa.</span>';
              localStorage.removeItem(TOKEN_STORAGE_KEY);
              clearStoredSession();
              return;
            }

            const errorMessages = {
              payment_required: "💳 Créditos insuficientes no Workspace!",
              rate_limited: "⏳ Limite de requisições atingido. Aguarde alguns segundos.",
              unauthorized: "🔒 Token expirado. Auto-refresh desativado — atualize manualmente.",
              server_error: "⚠️ Erro no servidor Lovable. Tente novamente.",
              unknown: "❌ Erro inesperado. Tente novamente.",
            };
            const msg =
              data.error_display || errorMessages[resolvedType] || data.error_message || errorMessages.unknown;
            logBox.innerHTML = `<span style="color: hsl(0, 84%, 60%);">${msg}</span>`;

            if (notificationsEnabled) {
              playNotificationSound();
              sendBrowserNotification("Erro: " + (data.error_message || "Falha no comando"));
            }
          } else {
            // Sucesso real
            logBox.innerHTML = `<span style="color: hsl(142, 71%, 45%);">✅ Comando processado ${toggleChatOnly.checked ? "🧠" : "⚡"}</span>`;
            inputMsg.value = "";
            toggleChatOnly.checked = false;
            clearAllAttachments();

            if (notificationsEnabled) {
              playNotificationSound();
              sendBrowserNotification("✅ Comando processado!");
            }

            // Credit and fraud tracking are now handled server-side by proxy-command
            // Update UI from the proxy response
            if (data.command_count !== undefined) {
              updateCreditBar(data.command_count, data.credit_limit);
            }
            if (data.credits_exhausted) {
              lockWidget("creditos_esgotados");
            }
          }
        } else {
          // Handle non-OK responses (403 from proxy = ban/fraud/credits)
          try {
            const errData = await response.json();
            if (errData.fraud_detected || errData.error === "usuario_banido") {
              lockWidget("usuario_banido");
              logBox.innerHTML =
                '<span style="color: hsl(0, 84%, 60%);">🚫 Atividade suspeita detectada. Conta suspensa.</span>';
              localStorage.removeItem(TOKEN_STORAGE_KEY);
              clearStoredSession();
              return;
            }
            if (errData.error === "creditos_esgotados") {
              lockWidget("creditos_esgotados");
              return;
            }
            logBox.innerHTML = `<span style="color: hsl(0, 84%, 60%);">Erro: ${errData.error || response.status}</span>`;
          } catch (_) {
            logBox.innerHTML = `<span style="color: hsl(0, 84%, 60%);">Erro no servidor: Status ${response.status}</span>`;
          }
        }
      } catch (error) {
        logBox.innerHTML = `<span style="color: hsl(0, 84%, 60%);">Falha de comunicação com o servidor.</span>`;
      } finally {
        btnSendChat.disabled = false;
        // Desativa modo pensar após envio
        toggleChatOnly.checked = false;
        if (btnThinkAction) btnThinkAction.classList.remove("active");
      }
    });
  };

  // ==========================================
  // 🔐 GATILHOS DE LOGIN E SESSÃO
  // ==========================================
  btnValidate.addEventListener("click", async () => {
    const token = licenseInput.value.trim();
    if (!token) {
      loginMsg.innerText = "Insira uma chave.";
      loginMsg.style.color = "hsl(25, 95%, 53%)";
      return;
    }

    btnValidate.disabled = true;
    loginMsg.style.color = "hsl(220, 9%, 46%)";
    loginMsg.innerText = "Verificando...";

    // Força nova sessão ao trocar/revalidar token manualmente
    clearStoredSession();
    const result = await validateTokenSupabase(token);

    if (result.valida) {
      currentSessionId = result.session_id || null;
      loginMsg.style.color = "hsl(142, 71%, 45%)";
      loginMsg.innerText = "✅ Licença ativa! Iniciando...";
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
      persistSession(token, currentSessionId);
      setTimeout(
        () =>
          buildChatInterface(token, result.nome, result.tipo, result.command_count, result.credit_limit, result.expires_at),
        800,
      );
    } else {
      loginMsg.style.color = "hsl(0, 84%, 60%)";
      if (result.motivo === "usuario_banido") {
        loginMsg.innerText = "⛔ Conta suspensa. Contate o suporte.";
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        clearStoredSession();
      } else if (result.motivo === "sessao_duplicada") {
        loginMsg.innerText = "⚠️ Sessão ativa em outro dispositivo. Aguarde alguns minutos e tente novamente.";
      } else {
        loginMsg.innerText = "Licença inválida ou inativa.";
      }
      btnValidate.disabled = false;
    }
  });

  const savedLicense = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (savedLicense) {
    btnValidate.disabled = true;
    loginMsg.innerText = "Restaurando sessão...";
    const restoredSessionId = getStoredSessionForToken(savedLicense);
    validateTokenSupabase(savedLicense, restoredSessionId).then((result) => {
      if (result.valida) {
        currentSessionId = result.session_id || restoredSessionId || null;
        persistSession(savedLicense, currentSessionId);
        buildChatInterface(savedLicense, result.nome, result.tipo, result.command_count, result.credit_limit, result.expires_at);
      } else {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        clearStoredSession();
        btnValidate.disabled = false;
        if (result.motivo === "usuario_banido") {
          loginMsg.style.color = "hsl(0, 84%, 60%)";
          loginMsg.innerText = "⛔ Conta suspensa. Contate o suporte.";
        } else {
          loginMsg.innerText = "Sessão expirada. Faça login novamente.";
        }
      }
    });
  }
})();
