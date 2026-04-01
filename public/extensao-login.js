(function () {
  if (document.getElementById("nexus-login-shell")) return;

  var FUNCTION_URL =
    "https://iuvzpvhaxlrbwaitizci.supabase.co/functions/v1/serve-extension";
  var TOKEN_KEY = "lovable_pro_license";
  var DARK_KEY = "nexus_dark_mode";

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
        background: rgba(0,0,0,0.35); backdrop-filter: blur(6px);
        display: flex; align-items: center; justify-content: center;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        animation: nxFadeIn 0.3s ease;
      }
      @keyframes nxFadeIn { from { opacity: 0; } to { opacity: 1; } }
      @keyframes nxSlideUp { from { opacity: 0; transform: translateY(16px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }

      .nx-card {
        width: 380px; max-width: 92vw;
        border-radius: 20px;
        padding: 28px 28px 24px;
        display: flex; flex-direction: column; gap: 0;
        animation: nxSlideUp 0.35s ease;
        position: relative;
      }
      .nx-card.nx-light {
        background: #ffffff;
        color: #1a1a2e;
        box-shadow: 0 20px 60px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.04);
      }
      .nx-card.nx-dark {
        background: #13131a;
        color: #e4e4ef;
        box-shadow: 0 20px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.06);
      }

      /* Top bar: dot + theme toggle */
      .nx-topbar {
        display: flex; align-items: center; justify-content: space-between;
        padding-bottom: 20px;
        border-bottom: 1px solid rgba(0,0,0,0.06);
      }
      .nx-card.nx-dark .nx-topbar {
        border-bottom-color: rgba(255,255,255,0.06);
      }
      .nx-dot {
        width: 10px; height: 10px;
        border-radius: 50%;
        background: #4f6ef7;
      }
      .nx-theme-toggle {
        width: 28px; height: 28px;
        border-radius: 6px; border: none;
        cursor: pointer; display: flex;
        align-items: center; justify-content: center;
        background: transparent;
        transition: background 0.2s;
      }
      .nx-theme-toggle svg {
        width: 18px; height: 18px;
      }
      .nx-card.nx-light .nx-theme-toggle { color: #6b7280; }
      .nx-card.nx-dark .nx-theme-toggle { color: #9ca3af; }
      .nx-card.nx-light .nx-theme-toggle:hover { background: #f3f4f6; }
      .nx-card.nx-dark .nx-theme-toggle:hover { background: #1e1e2a; }

      /* Content */
      .nx-body {
        padding: 28px 0 0;
        display: flex; flex-direction: column; gap: 20px;
      }
      .nx-text {
        font-size: 15px; font-weight: 400; line-height: 1.5;
      }
      .nx-card.nx-light .nx-text { color: #4b5563; }
      .nx-card.nx-dark .nx-text { color: #9ca3af; }

      .nx-input {
        width: 100%; height: 50px;
        border-radius: 12px;
        padding: 0 16px;
        font-size: 14px;
        outline: none;
        transition: border-color 0.2s, box-shadow 0.2s;
        font-family: inherit;
      }
      .nx-card.nx-light .nx-input {
        background: #ffffff;
        border: 1.5px solid #e5e7eb;
        color: #1a1a2e;
      }
      .nx-card.nx-light .nx-input:focus {
        border-color: #4f6ef7;
        box-shadow: 0 0 0 3px rgba(79,110,247,0.1);
      }
      .nx-card.nx-dark .nx-input {
        background: #1e1e2a;
        border: 1.5px solid #2d2d3d;
        color: #e4e4ef;
      }
      .nx-card.nx-dark .nx-input:focus {
        border-color: #6366f1;
        box-shadow: 0 0 0 3px rgba(99,102,241,0.15);
      }
      .nx-input::placeholder { color: #9ca3b0; }

      .nx-btn {
        width: 100%; height: 50px;
        border: none; border-radius: 12px;
        font-size: 15px; font-weight: 700;
        color: #fff; cursor: pointer;
        background: #4f6ef7;
        transition: background 0.2s, transform 0.15s, box-shadow 0.15s;
        letter-spacing: 0.2px;
        display: flex; align-items: center; justify-content: center; gap: 8px;
      }
      .nx-btn:hover:not(:disabled) {
        background: #4361ee;
        box-shadow: 0 4px 16px rgba(79,110,247,0.3);
      }
      .nx-btn:active:not(:disabled) {
        transform: scale(0.98);
      }
      .nx-btn:disabled {
        opacity: 0.6; cursor: not-allowed;
      }

      .nx-loading-spinner {
        width: 18px; height: 18px;
        border: 2px solid rgba(255,255,255,0.3);
        border-radius: 50%;
        border-top-color: #fff;
        animation: nxSpin 0.8s linear infinite;
        display: none;
      }
      @keyframes nxSpin { to { transform: rotate(360deg); } }
      .nx-btn.loading .nx-loading-spinner { display: block; }
      .nx-btn.loading span { display: none; }

      .nx-msg {
        font-size: 13px; text-align: center;
        padding: 10px 12px; border-radius: 10px;
        display: none;
        animation: nxFadeIn 0.2s ease;
        line-height: 1.4;
      }
      .nx-msg.nx-error {
        display: block;
        background: rgba(239,68,68,0.08);
        color: #ef4444;
        border: 1px solid rgba(239,68,68,0.15);
      }
      .nx-msg.nx-success {
        display: block;
        background: rgba(34,197,94,0.08);
        color: #22c55e;
        border: 1px solid rgba(34,197,94,0.15);
      }

      /* Bottom divider */
      .nx-bottom {
        margin-top: 20px;
        border-top: 1px solid rgba(0,0,0,0.06);
        padding-top: 8px;
      }
      .nx-card.nx-dark .nx-bottom {
        border-top-color: rgba(255,255,255,0.06);
      }
    </style>
    <div id="nexus-login-overlay">
      <div class="nx-card ${isDark ? "nx-dark" : "nx-light"}">
        <div class="nx-topbar">
          <div class="nx-dot"></div>
          <button class="nx-theme-toggle" id="nx-theme-btn" title="Alternar tema">
            ${isDark
              ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>'
              : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>'
            }
          </button>
        </div>

        <div class="nx-body">
          <p class="nx-text">Insira sua chave para ativar a extensão.</p>
          <input class="nx-input" id="nx-key-input" type="text" placeholder="Sua chave de licença..." autocomplete="off" spellcheck="false" />
          <button class="nx-btn" id="nx-activate-btn">
            <div class="nx-loading-spinner"></div>
            <span>Ativar Licença</span>
          </button>
          <div class="nx-msg" id="nx-msg"></div>
        </div>

        <div class="nx-bottom"></div>
      </div>
    </div>
  `;

  document.body.appendChild(shell);

  var input = document.getElementById("nx-key-input");
  var btn = document.getElementById("nx-activate-btn");
  var msg = document.getElementById("nx-msg");
  var card = shell.querySelector(".nx-card");
  var themeBtn = document.getElementById("nx-theme-btn");

  var sunSVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';
  var moonSVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

  themeBtn.addEventListener("click", function () {
    isDark = !isDark;
    localStorage.setItem(DARK_KEY, isDark ? "1" : "0");
    card.className = "nx-card " + (isDark ? "nx-dark" : "nx-light");
    themeBtn.innerHTML = isDark ? sunSVG : moonSVG;
  });

  function activate() {
    var key = input.value.trim();
    if (!key) {
      msg.className = "nx-msg nx-error";
      msg.textContent = "Digite sua chave de licença.";
      return;
    }

    btn.disabled = true;
    btn.classList.add("loading");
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
        btn.classList.remove("loading");
      });
  }

  btn.addEventListener("click", activate);
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter") activate();
  });
})();
