// NexxusPRO Login Shell v2.0
// Widget mínimo — exibe apenas tela de login.
// Identidade visual idêntica ao core.
(function () {
  if (document.getElementById("custom-api-chat-widget")) return;

  var TOKEN_KEY = "lovable_pro_license";
  var VALIDATE_URL =
    "https://iuvzpvhaxlrbwaitizci.supabase.co/functions/v1/serve-extension";

  var isDarkMode = localStorage.getItem("nexus_dark_mode") === "true";

  // Estilos idênticos ao core
  var style = document.createElement("style");
  style.textContent = [
    "#custom-api-chat-widget{position:fixed;bottom:20px;right:20px;width:360px;background:hsl(0,0%,100%);border:1px solid hsl(220,13%,91%);border-radius:14px;padding:16px;z-index:999999;color:hsl(222,47%,11%);box-shadow:0 8px 30px rgba(0,0,0,0.08),0 2px 8px rgba(0,0,0,0.04);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif}",

    // Drag header
    ".nexus-drag-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid hsl(220,13%,91%);cursor:grab}",
    ".nexus-drag-header:active{cursor:grabbing}",

    // Dark mode toggle btn
    ".nexus-darkmode-btn{background:none;border:none;cursor:pointer;padding:4px;border-radius:6px;color:hsl(220,9%,46%);display:flex;align-items:center;justify-content:center;transition:color .2s,background .2s}",
    ".nexus-darkmode-btn:hover{background:hsl(220,14%,96%);color:hsl(234,89%,56%)}",

    // Input
    ".nexus-input{width:100%;padding:10px 12px;background:hsl(0,0%,100%);color:hsl(222,47%,11%);border:1px solid hsl(220,13%,91%);border-radius:8px;font-size:13px;transition:border-color .2s,box-shadow .2s;outline:none;box-sizing:border-box}",
    ".nexus-input:focus{border-color:hsl(234,89%,56%);box-shadow:0 0 0 3px hsla(234,89%,56%,0.1)}",
    ".nexus-input::placeholder{color:hsl(220,9%,46%)}",

    // Primary button
    ".nexus-btn{width:100%;padding:10px 16px;background:hsl(234,89%,56%);color:white;border:none;border-radius:8px;font-weight:600;font-size:13px;cursor:pointer;transition:background .2s,transform .1s,box-shadow .2s;box-shadow:0 1px 3px hsla(234,89%,56%,0.3);box-sizing:border-box}",
    ".nexus-btn:hover{background:hsl(234,89%,46%);box-shadow:0 4px 12px hsla(234,89%,56%,0.35)}",
    ".nexus-btn:active{transform:scale(0.98)}",
    ".nexus-btn:disabled{background:hsl(220,14%,96%);color:hsl(220,9%,46%);cursor:not-allowed;box-shadow:none}",

    // Secondary button
    ".nexus-btn-secondary{width:100%;padding:10px 16px;background:hsl(220,14%,96%);color:hsl(222,47%,11%);border:1px solid hsl(220,13%,91%);border-radius:8px;font-weight:600;font-size:13px;cursor:pointer;transition:background .2s;display:flex;align-items:center;justify-content:center;gap:8px;box-sizing:border-box}",
    ".nexus-btn-secondary:hover{background:hsl(220,13%,87%)}",

    // Layout selector
    ".nexus-layout-selector{display:flex;gap:8px;margin-bottom:16px;background:hsl(220,14%,96%);padding:4px;border-radius:10px}",
    ".nexus-layout-btn{flex:1;padding:8px;border:none;border-radius:7px;font-size:12px;font-weight:600;cursor:pointer;background:transparent;color:hsl(220,9%,46%);transition:all .2s}",
    ".nexus-layout-btn.active{background:white;color:hsl(234,89%,56%);box-shadow:0 2px 4px rgba(0,0,0,0.05)}",
    "#custom-api-chat-widget.nexus-dark .nexus-layout-selector{background:hsl(222,20%,14%)}",
    "#custom-api-chat-widget.nexus-dark .nexus-layout-btn.active{background:hsl(222,20%,22%);color:hsl(234,89%,70%)}",

    // Support center
    ".nexus-support-center{display:flex;justify-content:center;margin-top:12px;padding-top:8px;border-top:1px solid hsl(220,13%,91%)}",
    ".nexus-support-center a{display:inline-flex;align-items:center;gap:4px;font-size:11px;color:hsl(220,9%,46%);text-decoration:none;cursor:pointer;transition:color .2s}",
    ".nexus-support-center a:hover{color:hsl(234,89%,56%)}",

    // Login msg
    "#login-msg{margin-top:10px;font-size:12px;font-weight:500;text-align:center;min-height:18px}",
    ".nexxus-error{color:hsl(0,84%,60%)}",
    ".nexxus-success{color:hsl(142,71%,45%)}",

    // Dark mode overrides
    "#custom-api-chat-widget.nexus-dark{background:hsl(222,20%,10%)!important;border-color:hsl(222,15%,18%)!important;color:hsl(0,0%,95%)!important}",
    "#custom-api-chat-widget.nexus-dark .nexus-drag-header{border-color:hsl(222,15%,18%)!important}",
    "#custom-api-chat-widget.nexus-dark .nexus-input{background:hsl(222,20%,14%)!important;border-color:hsl(222,15%,22%)!important;color:hsl(0,0%,95%)!important}",
    "#custom-api-chat-widget.nexus-dark .nexus-input::placeholder{color:hsl(220,10%,45%)!important}",
    "#custom-api-chat-widget.nexus-dark .nexus-btn-secondary{background:hsl(222,20%,14%)!important;color:hsl(0,0%,95%)!important;border-color:hsl(222,15%,22%)!important}",
    "#custom-api-chat-widget.nexus-dark .nexus-btn-secondary:hover{background:hsl(222,20%,18%)!important}",
    "#custom-api-chat-widget.nexus-dark .nexus-darkmode-btn{color:hsl(220,10%,50%)!important}",
    "#custom-api-chat-widget.nexus-dark .nexus-darkmode-btn:hover{background:hsl(222,20%,18%)!important;color:hsl(234,89%,70%)!important}",
    "#custom-api-chat-widget.nexus-dark .nexus-support-center{border-color:hsl(222,15%,18%)!important}",
    "#custom-api-chat-widget.nexus-dark .nexus-support-center a{color:hsl(220,10%,55%)!important}",
    "#custom-api-chat-widget.nexus-dark .nexus-support-center a:hover{color:hsl(234,89%,70%)!important}",
    "#custom-api-chat-widget.nexus-dark .nexus-login-tutorial{color:hsl(234,89%,70%)!important}"
  ].join("\n");
  document.head.appendChild(style);

  var moonSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
  var sunSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';

  // Widget
  var widget = document.createElement("div");
  widget.id = "custom-api-chat-widget";
  if (isDarkMode) widget.className = "nexus-dark";

  widget.innerHTML = [
    '<div class="nexus-drag-header">',
    '  <div style="display:flex;align-items:center;gap:8px;">',
    '    <div style="width:8px;height:8px;border-radius:50%;background:hsl(234,89%,56%);box-shadow:0 0 6px hsla(234,89%,56%,0.4);"></div>',
    '    <span style="font-size:14px;font-weight:700;letter-spacing:-0.3px;">Nexus</span>',
    '  </div>',
    '  <div style="display:flex;align-items:center;gap:4px;">',
    '    <button id="btn-darkmode" class="nexus-darkmode-btn" title="Modo Escuro">' + (isDarkMode ? sunSvg : moonSvg) + '</button>',
    '  </div>',
    '</div>',

    '<div style="padding-top:4px;">',
    '  <p style="font-size:13px;color:hsl(220,9%,46%);margin-top:0;margin-bottom:16px;line-height:1.5;">Insira sua chave para ativar a extensão.</p>',
'  <input type="text" id="license-input" class="nexus-input" placeholder="Sua chave de licença..." autocomplete="off" style="margin-bottom:12px;">',
    '  <div class="nexus-layout-selector">',
    '    <button class="nexus-layout-btn active" data-layout="floating">Flutuante</button>',
    '    <button class="nexus-layout-btn" data-layout="sidebar">Lateral</button>',
    '  </div>',
    '  <button id="btn-validate" class="nexus-btn" style="margin-bottom:10px;">Ativar Licença</button>',
    '  <button id="btn-get-key" class="nexus-btn-secondary">',
    '    <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    '    Obter chave de acesso',
    '  </button>',
    '  <a href="https://youtu.be/UY5y0RnVIDg" target="_blank" rel="noopener noreferrer" class="nexus-login-tutorial" style="display:block;margin-top:12px;font-size:12px;font-weight:600;color:hsl(234,89%,64%);text-align:center;cursor:pointer;text-decoration:none;">🎬 Aprenda a usar!</a>',
    '  <div id="login-msg"></div>',
    '</div>',

    '<div class="nexus-support-center">',
    '  <a href="https://nexxus-pro.online/support" target="_blank" rel="noopener noreferrer" title="Suporte">',
    '    <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    '    Suporte',
    '  </a>',
    '</div>'
  ].join("\n");
  document.body.appendChild(widget);

  // Dark mode toggle
  var btnDarkMode = document.getElementById("btn-darkmode");
  btnDarkMode.addEventListener("click", function () {
    isDarkMode = !isDarkMode;
    localStorage.setItem("nexus_dark_mode", isDarkMode);
    widget.className = isDarkMode ? "nexus-dark" : "";
    btnDarkMode.innerHTML = isDarkMode ? sunSvg : moonSvg;
  });
  
  // Layout selection
  var currentLayout = localStorage.getItem("nexus_layout") || "floating";
  var layoutBtns = widget.querySelectorAll(".nexus-layout-btn");
  
  function updateLayoutUI(layout) {
    layoutBtns.forEach(function(btn) {
      btn.classList.toggle("active", btn.getAttribute("data-layout") === layout);
    });
  }
  
  updateLayoutUI(currentLayout);
  
  layoutBtns.forEach(function(btn) {
    btn.addEventListener("click", function() {
      currentLayout = this.getAttribute("data-layout");
      localStorage.setItem("nexus_layout", currentLayout);
      updateLayoutUI(currentLayout);
    });
  });

  // Get key button → site
  document.getElementById("btn-get-key").addEventListener("click", function () {
    window.open("https://nexxus-pro.online", "_blank");
  });

  // Validate license
  var input = document.getElementById("license-input");
  var btn = document.getElementById("btn-validate");
  var msg = document.getElementById("login-msg");

  btn.addEventListener("click", function () {
    var key = (input.value || "").trim();
    if (!key) {
      msg.className = "nexxus-error";
      msg.textContent = "Digite sua chave de licença.";
      return;
    }

    btn.disabled = true;
    btn.textContent = "Verificando...";
    msg.textContent = "";

    fetch(VALIDATE_URL, {
      method: "GET",
      headers: { "x-license-key": key },
    })
      .then(function (res) {
        if (res.status === 403 || res.status === 401) {
          msg.className = "nexxus-error";
          msg.textContent = "Chave inválida ou expirada.";
          return;
        }
        if (!res.ok) throw new Error("HTTP " + res.status);
        localStorage.setItem(TOKEN_KEY, key);
        msg.className = "nexxus-success";
        msg.textContent = "✅ Licença ativada! Recarregando...";
        setTimeout(function () { location.reload(); }, 1000);
      })
      .catch(function () {
        msg.className = "nexxus-error";
        msg.textContent = "Erro de conexão. Tente novamente.";
      })
      .finally(function () {
        btn.disabled = false;
        btn.textContent = "Ativar Licença";
      });
  });

  input.addEventListener("keypress", function (e) {
    if (e.key === "Enter") btn.click();
  });
})();
