// NexxusPRO Extension Loader v3.0
// Loader seguro — nunca entrega o core sem licença válida.
// Sem token: carrega apenas o login shell mínimo.
// Com token: busca o core via Edge Function autenticada.
(function () {
  // Captura document.currentScript ANTES de qualquer async
  var _currentScript = document.currentScript;

  // Guard robusto: só bloqueia se widget existe E está visível
  var existingWidget = document.getElementById("custom-api-chat-widget");
  if (existingWidget && existingWidget.offsetParent !== null) return;
  if (window.__nexxus_loader_executed) return;
  window.__nexxus_loader_executed = true;

  var FUNCTION_URL =
    "https://iuvzpvhaxlrbwaitizci.supabase.co/functions/v1/serve-extension";
  var TOKEN_KEY = "lovable_pro_license";

  // Resolve base URL para carregar arquivos irmãos (extensao-login.js)
  var baseUrl = "";
  if (_currentScript && _currentScript.src) {
    baseUrl = _currentScript.src.replace(/[^/]*$/, "");
  }

  function injectScript(code) {
    try {
      var blob = new Blob([code], { type: "application/javascript" });
      var url = URL.createObjectURL(blob);
      var s = document.createElement("script");
      s.src = url;
      s.onload = function () {
        URL.revokeObjectURL(url);
      };
      s.onerror = function () {
        URL.revokeObjectURL(url);
        console.error("[NexxusPRO Loader] Erro ao executar script via Blob URL.");
      };
      document.head.appendChild(s);
    } catch (e) {
      console.error("[NexxusPRO Loader] Erro ao injetar script:", e);
    }
  }

  // Carrega o login shell mínimo (embutido, sem código da extensão)
  function loadLoginShell() {
    var script = document.createElement("script");
    script.src = baseUrl + "extensao-login.js";
    script.onerror = function () {
      console.debug("[NexxusPRO Loader] Login shell não encontrado.");
    };
    document.head.appendChild(script);
  }

  var token = localStorage.getItem(TOKEN_KEY);

  if (!token) {
    // Sem token: apenas exibe tela de login (sem enviar o core)
    loadLoginShell();
    return;
  }

  // Retry logic for transient errors (429, 5xx)
  var MAX_RETRIES = 3;
  var RETRY_DELAY = 2000;

  function attemptLoad(attempt) {
    var layout = localStorage.getItem("nexus_layout") || "floating";
    fetch(FUNCTION_URL, {
      method: "GET",
      headers: {
        "x-license-key": token,
        "x-layout-mode": layout,
      },
    })
      .then(function (res) {
        if (res.status === 403 || res.status === 401) {
          // License truly invalid — remove and show login
          localStorage.removeItem(TOKEN_KEY);
          console.debug("[NexxusPRO Loader] Licença inválida ou expirada.");
          loadLoginShell();
          return null;
        }
        // Transient errors — retry
        if ((res.status === 429 || res.status >= 500) && attempt < MAX_RETRIES) {
          console.debug("[NexxusPRO Loader] Erro temporário (" + res.status + "), tentativa " + (attempt + 1) + "/" + MAX_RETRIES);
          setTimeout(function () { attemptLoad(attempt + 1); }, RETRY_DELAY * attempt);
          return null;
        }
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.text();
      })
      .then(function (code) {
        if (!code) return;
        console.log("[NexxusPRO Loader] Core carregado via Edge Function.");
        injectScript(code);
      })
      .catch(function (err) {
        console.debug("[NexxusPRO Loader] Falha ao buscar core:", err.message);
        if (attempt < MAX_RETRIES) {
          setTimeout(function () { attemptLoad(attempt + 1); }, RETRY_DELAY * attempt);
        } else {
          // After all retries failed, show login only if it seems like a persistent issue
          loadLoginShell();
        }
      });
  }

  attemptLoad(1);
})();
