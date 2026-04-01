(function () {
  if (document.getElementById("nexus-login-shell")) return;

  var FUNCTION_URL =
    "https://iuvzpvhaxlrbwaitizci.supabase.co/functions/v1/serve-extension";
  var TOKEN_KEY = "lovable_pro_license";
  var DARK_KEY = "nexus_dark_mode";

  // Detect system/saved dark mode
  var isDark =
    localStorage.getItem(DARK_KEY) === "1" ||
    (localStorage.getItem(DARK_KEY) === null &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);

  var shell = document.createElement("div");
  shell.id = "nexus-login-shell";
  shell.innerHTML = `
    <style>
      #nexus-login-shell * { box-sizing: border-box; margin: 0; padding: 0; }
      #nexus-login-overlay {
        position: fixed; inset: 0; z-index: 999999;
        background: rgba(0,0,0,0.4); backdrop-filter: blur(8px);
        display: flex; align-items: center; justify-content: center;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        animation: nxFadeIn 0.3s ease;
      }
      @keyframes nxFadeIn { from { opacity: 0; } to { opacity: 1; } }
      @keyframes nxSlideUp { 
        from { opacity: 0; transform: translateY(20px) scale(0.95); } 
        to { opacity: 1; transform: translateY(0) scale(1); } 
      }
      @keyframes nxPulse {
        0% { transform: scale(1); }
        50% { transform: scale(1.02); }
        100% { transform: scale(1); }
      }
      
      .nx-card {
        width: 360px; max-width: 90vw;
        border-radius: 24px;
        padding: 40px 32px;
        display: flex; flex-direction: column; gap: 24px;
        animation: nxSlideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1);
        box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.1);
        position: relative;
        overflow: hidden;
      }
      .nx-card.nx-light {
        background: #ffffff;
        color: #1f2937;
        box-shadow: 0 25px 50px -12px rgba(0,0,0,0.15), 0 0 0 1px rgba(0,0,0,0.05);
      }
      .nx-card.nx-dark {
        background: #0f172a;
        color: #f8fafc;
      }

      .nx-header {
        text-align: center;
        margin-bottom: 8px;
      }
      .nx-logo {
        width: 48px; height: 48px;
        background: linear-gradient(135deg, #6366f1, #a855f7);
        border-radius: 12px;
        margin: 0 auto 16px;
        display: flex; align-items: center; justify-content: center;
        box-shadow: 0 8px 16px rgba(99, 102, 241, 0.3);
      }
      .nx-logo svg { width: 28px; height: 28px; fill: white; }

      .nx-title {
        font-size: 20px; font-weight: 700; color: inherit;
        margin-bottom: 4px;
      }
      .nx-subtitle {
        font-size: 14px; font-weight: 400; opacity: 0.7;
      }

      .nx-input-group {
        display: flex; flex-direction: column; gap: 8px;
      }
      .nx-input {
        width: 100%; height: 52px;
        border-radius: 14px;
        padding: 0 16px;
        font-size: 15px;
        outline: none;
        transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        font-family: inherit;
      }
      .nx-card.nx-light .nx-input {
        background: #f3f4f6;
        border: 2px solid transparent;
        color: #111827;
      }
      .nx-card.nx-light .nx-input:focus {
        background: #ffffff;
        border-color: #6366f1;
        box-shadow: 0 0 0 4px rgba(99,102,241,0.1);
      }
      .nx-card.nx-dark .nx-input {
        background: #1e293b;
        border: 2px solid transparent;
        color: #f8fafc;
      }
      .nx-card.nx-dark .nx-input:focus {
        background: #0f172a;
        border-color: #818cf8;
        box-shadow: 0 0 0 4px rgba(129,140,248,0.2);
      }
      .nx-input::placeholder { color: #94a3b8; }

      .nx-btn {
        width: 100%; height: 52px;
        border: none; border-radius: 14px;
        font-size: 16px; font-weight: 600;
        color: #fff; cursor: pointer;
        background: linear-gradient(135deg, #6366f1, #4f46e5);
        box-shadow: 0 4px 12px rgba(99, 102, 241, 0.25);
        transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        display: flex; align-items: center; justify-content: center;
        gap: 8px;
      }
      .nx-btn:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: 0 8px 20px rgba(99, 102, 241, 0.35);
        background: linear-gradient(135deg, #4f46e5, #4338ca);
      }
      .nx-btn:active:not(:disabled) {
        transform: translateY(0) scale(0.98);
      }
      .nx-btn:disabled {
        opacity: 0.7; cursor: not-allowed;
        filter: grayscale(0.5);
      }

      .nx-msg {
        font-size: 13px; text-align: center;
        padding: 12px; border-radius: 12px;
        display: none;
        animation: nxFadeIn 0.3s ease;
        line-height: 1.4;
      }
      .nx-msg.nx-error {
        display: block;
        background: rgba(239,68,68,0.1);
        color: #ef4444;
        border: 1px solid rgba(239,68,68,0.2);
      }
      .nx-msg.nx-success {
        display: block;
        background: rgba(34,197,94,0.1);
        color: #10b981;
        border: 1px solid rgba(34,197,94,0.2);
      }

      .nx-theme-toggle {
        position: absolute; top: 16px; right: 16px;
        width: 36px; height: 36px;
        border-radius: 10px; border: none;
        cursor: pointer; display: flex;
        align-items: center; justify-content: center;
        font-size: 18px; transition: all 0.2s;
        z-index: 10;
      }
      .nx-card.nx-light .nx-theme-toggle { background: #f3f4f6; color: #4b5563; }
      .nx-card.nx-dark .nx-theme-toggle { background: #1e293b; color: #94a3b8; }
      .nx-card:hover .nx-theme-toggle { opacity: 1; }
      .nx-theme-toggle:hover { transform: rotate(15deg) scale(1.1); }
      
      .nx-loading-spinner {
        width: 20px; height: 20px;
        border: 2px solid rgba(255,255,255,0.3);
        border-radius: 50%;
        border-top-color: #fff;
        animation: nxSpin 0.8s linear infinite;
        display: none;
      }
      @keyframes nxSpin { to { transform: rotate(360deg); } }
      .nx-btn.loading .nx-loading-spinner { display: block; }
      .nx-btn.loading span { display: none; }
    </style>
    <div id="nexus-login-overlay">
      <div class="nx-card ${isDark ? "nx-dark" : "nx-light"}">
        <button class="nx-theme-toggle" id="nx-theme-btn" title="Alternar tema">${isDark ? "☀️" : "🌙"}</button>
        
        <div class="nx-header">
          <div class="nx-logo">
            <svg viewBox="0 0 24 24"><path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71L12 2z"/></svg>
          </div>
          <h1 class="nx-title">Bem-vindo ao Nexus</h1>
          <p class="nx-subtitle">Ative sua licença para começar</p>
        </div>

        <div class="nx-input-group">
          <input class="nx-input" id="nx-key-input" type="text" placeholder="Insira sua chave de licença" autocomplete="off" spellcheck="false" />
        </div>

        <button class="nx-btn" id="nx-activate-btn">
          <div class="nx-loading-spinner"></div>
          <span>Ativar Licença</span>
        </button>
        
        <div class="nx-msg" id="nx-msg"></div>
      </div>
    </div>
  `;

  document.body.appendChild(shell);

  var input = document.getElementById("nx-key-input");
  var btn = document.getElementById("nx-activate-btn");
  var msg = document.getElementById("nx-msg");
  var card = shell.querySelector(".nx-card");
  var themeBtn = document.getElementById("nx-theme-btn");

  // Theme toggle
  themeBtn.addEventListener("click", function () {
    isDark = !isDark;
    localStorage.setItem(DARK_KEY, isDark ? "1" : "0");
    card.className = "nx-card " + (isDark ? "nx-dark" : "nx-light");
    themeBtn.textContent = isDark ? "☀️" : "🌙";
  });

  // Activate
  function activate() {
    var key = input.value.trim();
    if (!key) {
      msg.className = "nx-msg nx-error";
      msg.textContent = "Digite sua chave de licença.";
      return;
    }

    btn.disabled = true;
    btn.textContent = "Verificando...";
    msg.className = "nx-msg";
    msg.style.display = "none";

    fetch(FUNCTION_URL, {
      method: "GET",
      headers: { "x-license-key": key },
    })
      .then(function (res) {
        if (res.status === 403 || res.status === 401) {
          msg.className = "nx-msg nx-error";
          msg.textContent = "Chave inválida ou expirada.";
          return;
        }
        if (!res.ok) throw new Error("HTTP " + res.status);

        localStorage.setItem(TOKEN_KEY, key);
        msg.className = "nx-msg nx-success";
        msg.textContent = "✅ Licença ativada! Recarregando...";

        setTimeout(function () {
          location.reload();
        }, 1200);
      })
      .catch(function () {
        msg.className = "nx-msg nx-error";
        msg.textContent = "Erro de conexão. Tente novamente.";
      })
      .finally(function () {
        btn.disabled = false;
        btn.textContent = "Ativar Licença";
      });
  }

  btn.addEventListener("click", activate);
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter") activate();
  });
})();
