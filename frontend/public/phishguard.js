/* PhishGuard shared client — nav rendering + API client. */
(function () {
  var DEFAULT_API = "https://email-safe-check.emergent.host";

  function apiBase() {
    var stored = localStorage.getItem("phishguard.api");
    if (location.protocol.indexOf("http") === 0 && location.origin && location.origin.indexOf("file://") !== 0) {
      return location.origin;
    }
    return stored || DEFAULT_API;
  }

  async function call(path, body, method) {
    var opts = { method: method || "GET", headers: { "Content-Type": "application/json" } };
    if (body) opts.body = JSON.stringify(body);
    var res = await fetch(apiBase() + path, opts);
    if (!res.ok) {
      var detail = res.statusText;
      try { var j = await res.json(); detail = j.detail || detail; } catch (e) {}
      throw new Error(res.status + ": " + detail);
    }
    return res.json();
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  function renderNav(active) {
    var items = [
      { href: "home.html", id: "home", label: "URL Scan", icon: "◎" },
      { href: "email.html", id: "email", label: "Email Scan", icon: "✉" },
      { href: "dashboard.html", id: "dashboard", label: "Dashboard", icon: "▤" },
      { href: "extension.html", id: "extension", label: "Extension", icon: "▣" },
      { href: "about.html", id: "about", label: "About", icon: "ⓘ" },
    ];
    var linksHtml = items.map(function (i) {
      return '<a class="nav-link ' + (i.id === active ? "active" : "") + '" href="' + i.href + '"><span>' + i.icon + '</span> ' + i.label + "</a>";
    }).join("");
    return (
      '<header class="nav"><div class="nav-inner">' +
        '<a class="brand" href="home.html">' +
          '<div class="brand-logo">🛡</div>' +
          '<div class="brand-text">' +
            '<div class="brand-name">PHISH<span>GUARD</span></div>' +
            '<div class="brand-tag">Detection · Prevention</div>' +
          '</div>' +
        '</a>' +
        '<nav class="nav-links">' + linksHtml + '</nav>' +
      '</div></header>'
    );
  }

  function mountNav(active) {
    var slot = document.getElementById("nav-slot");
    if (slot) slot.outerHTML = renderNav(active);
  }

  function renderResult(data) {
    var verdict = data.verdict || "suspicious";
    var colorMap = { safe: "#00FF66", suspicious: "#FFD600", phishing: "#FF2A2A" };
    var c = colorMap[verdict];
    var dash = (data.score / 100) * 282.74;
    var indicators = (data.indicators || []).map(function (i) {
      return '<div class="ind ' + (i.severity || "low") + '"><span>⚠</span><span>' + escapeHtml(i.label) + '</span><span class="sev">' + escapeHtml(i.severity || "") + '</span></div>';
    }).join("");
    var ai = (data.ai_available && data.ai_reasoning)
      ? '<div class="ai-card"><div class="card-title">✦ Claude AI Analysis</div><p>' + escapeHtml(data.ai_reasoning) + '</p></div>'
      : "";
    return (
      '<div class="result-card ' + verdict + '">' +
        '<div class="score-pane">' +
          '<div class="dial">' +
            '<svg viewBox="0 0 100 100">' +
              '<circle cx="50" cy="50" r="45" stroke="#1a1a1a" stroke-width="6" fill="none"></circle>' +
              '<circle cx="50" cy="50" r="45" stroke="' + c + '" stroke-width="6" fill="none" stroke-dasharray="' + dash + ' 282.74"></circle>' +
            '</svg>' +
            '<div class="dial-text">' +
              '<div class="dial-cap">RISK</div>' +
              '<div class="dial-num" style="color:' + c + '">' + data.score + '</div>' +
              '<div class="dial-cap">/ 100</div>' +
            '</div>' +
          '</div>' +
          '<span class="badge ' + verdict + '">▣ ' + verdict.toUpperCase() + '</span>' +
          '<div class="dial-cap">' + (data.kind === "email" ? "Email Analysis" : "URL Analysis") + '</div>' +
        '</div>' +
        '<div class="info-pane">' +
          '<div>' +
            '<div class="dial-cap" style="margin-bottom:6px">Target</div>' +
            '<div class="target">' + escapeHtml(data.target || "") + '</div>' +
          '</div>' +
          '<div>' +
            '<div class="card-title">⊕ Heuristic Signals · ' + (data.indicators || []).length + ' found</div>' +
            (indicators || '<div class="ind low">No suspicious signals detected.</div>') +
          '</div>' +
          ai +
        '</div>' +
      '</div>'
    );
  }

  function renderError(container, msg) {
    container.innerHTML = '<div class="error">⚠ ' + escapeHtml(msg) + '</div>';
  }

  function setBusy(form, busy) {
    form.classList.toggle("scanning", busy);
    form.querySelectorAll("button,input,textarea").forEach(function (el) { el.disabled = busy; });
    var btn = form.querySelector("button[type=submit]");
    if (!btn) return;
    if (busy) {
      btn.dataset.label = btn.dataset.label || btn.textContent;
      btn.innerHTML = '<span class="loader"></span> Scanning…';
    } else if (btn.dataset.label) {
      btn.textContent = btn.dataset.label;
    }
  }

  window.PhishGuard = {
    apiBase: apiBase,
    call: call,
    escapeHtml: escapeHtml,
    mountNav: mountNav,
    renderResult: renderResult,
    renderError: renderError,
    setBusy: setBusy,
  };
})();
