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
        position: fixed; inset: 0; z-index: 999998;
        background: rgba(0,0,0,0.35); backdrop-filter: blur(6px);
        display: flex; align-items: center; justify-content: center;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        animation: nxFadeIn 0.3s ease;
      }
      @keyframes nxFadeIn { from { opacity: 0; } to { opacity: 1; } }
      @keyframes nxSlideUp { from { opacity: 0; transform: translateY(16px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
      
      .nx-card {
        width: 340px; max-width: 90vw;
        border-radius: 20px;
        padding: 36px 28px 28px;
        display: flex; flex-direction: column; gap: 20px;
        animation: nxSlideUp 0.35s ease;
        box-shadow: 0 20px 60px rgba(0,0,0,0.25), 0 0 0 1px rgba(255,255,255,0.06);
      }
      .nx-card.nx-light {
        background: #ffffff;
        color: #1a1a2e;
      }
      .nx-card.nx-dark {
        background: #13131a;
        color: #e4e4ef;
      }

      .nx-title {
        font-size: 15px; font-weight: 500; line-height: 1.5;
        text-align: center;
      }
      .nx-card.nx-light .nx-title { color: #555; }
      .nx-card.nx-dark .nx-title { color: #9ca3af; }

      .nx-input {
        width: 100%; height: 46px;
        border-radius: 12px;
        padding: 0 16px;
        font-size: 14px;
        outline: none;
        transition: border-color 0.2s, box-shadow 0.2s;
      }
      .nx-card.nx-light .nx-input {
        background: #f5f5fa;
        border: 1.5px solid #e0e0ea;
        color: #1a1a2e;
      }
      .nx-card.nx-light .nx-input:focus {
        border-color: #4f6ef7;
        box-shadow: 0 0 0 3px rgba(79,110,247,0.12);
      }
      .nx-card.nx-dark .nx-input {
        background: #1e1e2a;
        border: 1.5px solid #2d2d3d;
        color: #e4e4ef;
      }
      .nx-card.nx-dark .nx-input:focus {
        border-color: #6366f1;
        box-shadow: 0 0 0 3px rgba(99,102,241,0.18);
      }
      .nx-input::placeholder {
        color: #888;
      }

      .nx-btn {
        width: 100%; height: 46px;
        border: none; border-radius: 12px;
        font-size: 14px; font-weight: 700;
        color: #fff; cursor: pointer;
        background: linear-gradient(135deg, #4f6ef7, #6366f1);
        box-shadow: 0 4px 14px rgba(79,110,247,0.3);
        transition: transform 0.15s, box-shadow 0.15s, opacity 0.2s;
        letter-spacing: 0.3px;
      }
      .nx-btn:hover:not(:disabled) {
        transform: translateY(-1px);
        box-shadow: 0 6px 20px rgba(79,110,247,0.4);
      }
      .nx-btn:active:not(:disabled) {
        transform: scale(0.98);
      }
      .nx-btn:disabled {
        opacity: 0.6; cursor: not-allowed;
      }

      .nx-msg {
        font-size: 12px; text-align: center;
        padding: 8px 12px; border-radius: 10px;
        display: none;
        animation: nxFadeIn 0.2s ease;
      }
      .nx-msg.nx-error {
        display: block;
        background: rgba(239,68,68,0.1);
        color: #ef4444;
      }
      .nx-msg.nx-success {
        display: block;
        background: rgba(34,197,94,0.1);
        color: #22c55e;
      }

      .nx-theme-toggle {
        position: absolute; top: 12px; right: 12px;
        width: 30px; height: 30px;
        border-radius: 8px; border: none;
        cursor: pointer; display: flex;
        align-items: center; justify-content: center;
        font-size: 14px; transition: background 0.2s;
      }
      .nx-card.nx-light .nx-theme-toggle { background: #f0f0f5; color: #666; }
      .nx-card.nx-dark .nx-theme-toggle { background: #252535; color: #aaa; }
      .nx-card.nx-light .nx-theme-toggle:hover { background: #e5e5ee; }
      .nx-card.nx-dark .nx-theme-toggle:hover { background: #30303f; }
    </style>
    <div id="nexus-login-overlay">
      <div class="nx-card ${isDark ? "nx-dark" : "nx-light"}" style="position:relative;">
        <button class="nx-theme-toggle" id="nx-theme-btn" title="Alternar tema">${isDark ? "☀️" : "🌙"}</button>
        <p class="nx-title">Insira sua chave para ativar a extensão.</p>
        <input class="nx-input" id="nx-key-input" type="text" placeholder="Sua chave de licença..." autocomplete="off" spellcheck="false" />
        <button class="nx-btn" id="nx-activate-btn">Ativar Licença</button>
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
