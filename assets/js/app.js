/* NODE Development: site script */
(function () {
  "use strict";
  var CFG = window.NODE_CONFIG;
  var API = (CFG.apiBase || "").replace(/\/+$/, "");
  var page = document.body.getAttribute("data-page") || "";
  var root = document.body.getAttribute("data-root") || "";
  var PROJECTS = [];
  var CAT = { software: "Software", fivem: "FiveM", games: "Games" };
  var PLAT = { windows: "Windows", android: "Android", ios: "iOS", macos: "macOS", linux: "Linux", web: "Web", fivem: "FiveM" };
  var COLORS = { windows: "#3ee6ff", android: "#9dff6a", ios: "#c3a6ff", fivem: "#ffb547", games: "#ff4fa3" };

  /* ---------- helpers ---------- */
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]; }); }
  function bySlug(slug) { for (var i = 0; i < PROJECTS.length; i++) if (PROJECTS[i].slug === slug) return PROJECTS[i]; return null; }
  function param(name) { return new URLSearchParams(location.search).get(name); }
  function fmtDate(d) { if (!d) return ""; var dt = new Date(d.length === 10 ? d + "T00:00:00" : d); return isNaN(dt) ? d : dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); }
  function fmtNum(n) { return Number(n || 0).toLocaleString("en-US"); }
  function mb(b) { return b ? (b / 1048576).toFixed(1) + " MB" : ""; }
  function img(u) { return u && u.indexOf("/img/") === 0 ? API + u : u; }
  function statusLabel(p) { return p.status === "released" ? "Released" : p.status === "development" ? "In development" : "In planning"; }
  function projectUrl(p) { return root + "project.html?p=" + encodeURIComponent(p.slug); }
  function kind(p) {
    if (p.category === "fivem" || p.category === "games") return p.category;
    var pl = p.platforms || [];
    if (pl.indexOf("windows") > -1 || pl.indexOf("macos") > -1 || pl.indexOf("linux") > -1 || pl.indexOf("web") > -1) return "windows";
    if (pl.indexOf("android") > -1) return "android";
    if (pl.indexOf("ios") > -1) return "ios";
    return "windows";
  }
  function isMobile(p) { return p.category === "software" && kind(p) !== "windows"; }
  function platNames(p) { return (p.platforms || []).map(function (x) { return PLAT[x] || x; }).join(", "); }
  function dlUrl(p) { return API ? API + "/dl/" + encodeURIComponent(p.slug) : (p.releaseUrl || ""); }

  /* ---------- data ---------- */
  function normalize(p) {
    if (!p.category) { p.category = p.platform === "fivem" ? "fivem" : p.platform === "games" ? "games" : "software"; p.platforms = p.platform === "fivem" ? ["fivem"] : p.platform === "games" ? ["windows"] : [p.platform]; }
    if (!p.platforms) p.platforms = [];
    p.kind = kind(p);
    if (!API && p.repo && p.status === "released") { p.releaseUrl = "https://github.com/" + p.repo + "/releases/latest"; p.hasDownload = true; }
    return p;
  }
  var loaded = null;
  function loadProjects() {
    if (loaded) return loaded;
    var fallback = function () { PROJECTS = window.NODE_PROJECTS.map(function (p) { return normalize(Object.assign({}, p)); }); return PROJECTS; };
    loaded = !API ? Promise.resolve(fallback()) :
      fetch(API + "/api/projects").then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (j) { PROJECTS = j.projects.map(normalize); return PROJECTS; })
        .catch(fallback);
    return loaded;
  }

  /* ---------- visit counter ---------- */
  function trackVisit() {
    if (!API || page === "admin") return;
    var data = JSON.stringify({ p: location.pathname.replace(/^.*?(\/[^/]*)$/, "$1") + (page === "project" ? "?p=" + (param("p") || "") : ""), r: document.referrer });
    try {
      var blob = new Blob([data], { type: "text/plain" });
      if (!(navigator.sendBeacon && navigator.sendBeacon(API + "/api/hit", blob))) fetch(API + "/api/hit", { method: "POST", body: data, keepalive: true, headers: { "Content-Type": "text/plain" } }).catch(function () {});
    } catch (e) {}
  }

  /* ---------- logo ---------- */
  var LOGO = '<img class="logo-mark" src="' + root + 'assets/img/node-mark.png" alt="" width="34" height="34">';

  /* ---------- header & footer ---------- */
  var NAV = [
    ["home", "index.html", "Home"], ["software", "software.html", "Software"], ["fivem", "fivem.html", "FiveM"],
    ["games", "games.html", "Games"], ["updates", "updates.html", "Updates"], ["about", "about.html", "About"], ["contact", "contact.html", "Contact"]
  ];
  function renderChrome() {
    var h = $("#site-header");
    if (h) {
      h.innerHTML =
        '<a class="skip" href="#main">Skip to content</a>' +
        '<div class="bar wrap">' +
        '<a class="brand" href="' + root + 'index.html" aria-label="NODE Development home">' + LOGO + '<span>NODE<b>Development</b></span></a>' +
        '<nav class="nav" id="nav" aria-label="Main">' +
        NAV.map(function (n) { return '<a href="' + root + n[1] + '"' + (page === n[0] ? ' aria-current="page"' : "") + ">" + n[2] + "</a>"; }).join("") +
        "</nav>" +
        '<div class="search" role="search"><label class="sr" for="q">Search projects</label>' +
        '<input id="q" type="search" placeholder="Search projects" autocomplete="off"><div class="search-results" id="search-results" hidden></div></div>' +
        '<button class="menu-btn" id="menu-btn" aria-expanded="false" aria-controls="nav"><span></span><span></span><span class="sr">Menu</span></button>' +
        "</div>";
      $("#menu-btn").addEventListener("click", function () {
        var open = document.body.classList.toggle("nav-open");
        this.setAttribute("aria-expanded", open ? "true" : "false");
      });
      initSearch();
    }
    var f = $("#site-footer");
    if (f) {
      f.innerHTML =
        '<div class="wrap foot">' +
        '<div class="foot-brand"><img id="foot-logo" class="foot-logo" src="' + root + 'assets/img/node-logo.png" alt="NODE Development" width="120" height="124">' +
        '<p>Software. Innovation. Beyond limits.<br>Windows apps, mobile apps, FiveM scripts and games, made in the Philippines.</p></div>' +
        '<div class="foot-links"><h3>Projects</h3><a href="' + root + 'software.html">Software</a><a href="' + root + 'fivem.html">FiveM</a><a href="' + root + 'games.html">Games</a><a href="' + root + 'updates.html">Updates</a></div>' +
        '<div class="foot-links"><h3>Studio</h3><a href="' + root + 'about.html">About</a><a href="' + root + 'contact.html">Contact</a><a href="' + root + 'privacy.html">Privacy</a></div>' +
        '<div class="foot-links"><h3>Community</h3><a href="https://discord.gg/' + CFG.discordInvite + '" target="_blank" rel="noopener">Discord</a><a href="https://github.com/' + CFG.githubUser + '" target="_blank" rel="noopener">GitHub</a></div>' +
        '</div><div class="wrap copy">© ' + new Date().getFullYear() + " NODE Development</div>";
      var clicks = 0, t;
      $("#foot-logo").addEventListener("click", function () {
        clicks++; clearTimeout(t); t = setTimeout(function () { clicks = 0; }, 600);
        if (clicks >= 3) location.href = root + "admin/";
      });
    }
  }
  (function () {
    var buf = "";
    document.addEventListener("keydown", function (e) {
      var tag = (e.target.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea") return;
      if (!e.key || e.key.length !== 1) return;
      buf = (buf + e.key.toLowerCase()).slice(-CFG.adminSecret.length);
      if (buf === CFG.adminSecret) location.href = root + "admin/";
    });
  })();

  /* ---------- search ---------- */
  function initSearch() {
    var q = $("#q"), box = $("#search-results");
    function run() {
      var v = q.value.trim().toLowerCase();
      if (!v) { box.hidden = true; return; }
      loadProjects().then(function () {
        var hits = PROJECTS.filter(function (p) { return (p.name + " " + (p.tagline || "") + " " + CAT[p.category] + " " + platNames(p)).toLowerCase().indexOf(v) > -1; });
        box.innerHTML = hits.length
          ? hits.map(function (p) { return '<a href="' + projectUrl(p) + '" class="hit plat-' + p.kind + '"><i></i><span>' + esc(p.name) + "<small>" + esc(platNames(p)) + ", " + esc(statusLabel(p).toLowerCase()) + "</small></span></a>"; }).join("")
          : '<p class="nohit">No projects match "' + esc(q.value) + '".</p>';
        box.hidden = false;
      });
    }
    q.addEventListener("input", run);
    q.addEventListener("focus", run);
    q.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { var a = box.querySelector("a"); if (a) location.href = a.href; }
      if (e.key === "Escape") { q.value = ""; box.hidden = true; }
    });
    document.addEventListener("click", function (e) { if (!e.target.closest(".search")) box.hidden = true; });
  }

  /* ---------- markdown for release notes ---------- */
  function md(src) {
    var lines = esc(src).replace(/\r/g, "").split("\n"), html = "", inList = false;
    function inline(s) {
      return s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/`([^`]+)`/g, "<code>$1</code>")
        .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    }
    lines.forEach(function (l) {
      var m;
      if ((m = l.match(/^\s*[-*+]\s+(.*)/))) { if (!inList) { html += "<ul>"; inList = true; } html += "<li>" + inline(m[1]) + "</li>"; return; }
      if (inList) { html += "</ul>"; inList = false; }
      if ((m = l.match(/^#{1,6}\s+(.*)/))) html += "<h4>" + inline(m[1]) + "</h4>";
      else if (l.trim()) html += "<p>" + inline(l) + "</p>";
    });
    if (inList) html += "</ul>";
    return html;
  }
  function plain(s, n) { s = (s || "").replace(/^\s*[-*+]\s+/gm, "").replace(/[#*`>\[\]]/g, "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n) + "…" : s; }

  /* ---------- shared bits ---------- */
  function glyph(p, cls) {
    return p.icon ? '<img class="' + cls + ' has-icon" src="' + esc(img(p.icon)) + '" alt="" loading="lazy">' : '<span class="' + cls + '" aria-hidden="true">' + esc(p.name.replace(/^NODE[- ]?/, "").charAt(0)) + "</span>";
  }
  function projectRow(p) {
    var el = document.createElement("a");
    el.className = "prow plat-" + p.kind;
    el.href = projectUrl(p);
    el.innerHTML = glyph(p, "prow-glyph") +
      '<span class="prow-main"><strong>' + esc(p.name) + "</strong><span>" + esc(p.tagline) + "</span></span>" +
      '<span class="prow-meta"><span class="ver">' + (p.version ? "v" + esc(p.version) : esc(statusLabel(p))) + "</span>" +
      '<span class="dl">' + (p.status === "released" ? fmtNum(p.downloads) + " downloads" : "") + "</span></span>";
    return el;
  }
  function fillList(sel, list) {
    var box = $(sel); if (!box) return;
    box.innerHTML = "";
    if (!list.length) { box.innerHTML = '<p class="empty">Nothing here yet. Check the Updates page or Discord for what is coming next.</p>'; return; }
    list.forEach(function (p) { box.appendChild(projectRow(p)); });
  }
  function featureCard(p) {
    var shot = (p.screenshots && p.screenshots[0]) || "";
    return '<article class="fcard plat-' + p.kind + '">' +
      '<a class="fcard-art" href="' + projectUrl(p) + '" tabindex="-1" aria-hidden="true">' +
      (p.icon ? '<img src="' + esc(img(p.icon)) + '" alt="" loading="lazy">' : '<span class="fcard-letter">' + esc(p.name.replace(/^NODE[- ]?/, "").charAt(0)) + "</span>") +
      '<span class="pill plat">' + esc(platNames(p)) + "</span></a>" +
      '<div class="fcard-body"><h3><a href="' + projectUrl(p) + '">' + esc(p.name) + "</a></h3><p>" + esc(p.tagline) + "</p>" +
      '<div class="fcard-meta"><span>' + (p.version ? "v" + esc(p.version) : esc(statusLabel(p))) + "</span><span>" + (p.status === "released" ? fmtNum(p.downloads) + " downloads" : "") + "</span></div>" +
      '<div class="fcard-actions">' + (p.hasDownload && p.status === "released" ? '<a class="btn primary sm" href="' + esc(dlUrl(p)) + '">Download</a>' : "") + '<a class="btn sm" href="' + projectUrl(p) + '">Details</a></div></div></article>';
  }

  function discordCounts() {
    var els = document.querySelectorAll("[data-discord]");
    if (!els.length) return;
    fetch("https://discord.com/api/v10/invites/" + CFG.discordInvite + "?with_counts=true")
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) {
        els.forEach(function (el) {
          el.innerHTML = '<span class="dot"></span>' + fmtNum(d.approximate_presence_count) + " online now, " + fmtNum(d.approximate_member_count) + " members";
          el.hidden = false;
        });
      })
      .catch(function () {});
  }

  /* ---------- node graph (home hero) ---------- */
  function nodeGraph() {
    var canvas = $("#graph"); if (!canvas) return;
    var ctx = canvas.getContext("2d"), dpr = Math.min(window.devicePixelRatio || 1, 2);
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var list = PROJECTS.slice(0, 12);
    var nodes = [], hub, W, H, hover = null, t0 = performance.now();
    var tip = $("#graph-tip");
    var mark = new Image(); mark.src = root + "assets/img/node-mark.png";
    mark.onload = function () { if (reduce) draw(performance.now()); };

    function layout() {
      var r = canvas.getBoundingClientRect(); W = r.width; H = r.height;
      canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      hub = { x: W / 2, y: H / 2 };
      var R = Math.min(W * (W < 480 ? 0.27 : 0.31), H * 0.38);
      nodes = list.map(function (p, i) {
        var a = (i / list.length) * Math.PI * 2 - Math.PI / 2;
        var rr = R * (i % 2 ? 0.82 : 1);
        return { p: p, a: a, rr: rr, x: hub.x + Math.cos(a) * rr, y: hub.y + Math.sin(a) * rr, c: COLORS[p.kind], phase: Math.random() * 6.28, size: p.status === "released" ? 9 : 7 };
      });
    }
    function draw(now) {
      var t = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(141,138,184,.12)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(hub.x, hub.y, nodes.length ? nodes[0].rr : 0, 0, 6.283); ctx.stroke();
      nodes.forEach(function (n, i) {
        if (!reduce) { var w = Math.sin(t * 0.3 + n.phase) * 0.04; n.x = hub.x + Math.cos(n.a + w) * n.rr; n.y = hub.y + Math.sin(n.a + w) * n.rr; }
        var on = hover === n;
        ctx.strokeStyle = on ? n.c : "rgba(236,235,255,.14)"; ctx.lineWidth = on ? 2 : 1;
        ctx.setLineDash(n.p.status === "planning" ? [3, 5] : []);
        ctx.beginPath(); ctx.moveTo(hub.x, hub.y); ctx.lineTo(n.x, n.y); ctx.stroke();
        ctx.setLineDash([]);
        if (!reduce && n.p.status !== "planning") {
          var k = ((t * 0.35 + i * 0.37) % 1);
          ctx.fillStyle = n.c; ctx.globalAlpha = 1 - k;
          ctx.beginPath(); ctx.arc(hub.x + (n.x - hub.x) * k, hub.y + (n.y - hub.y) * k, 2.4, 0, 6.283); ctx.fill();
          ctx.globalAlpha = 1;
        }
      });
      ctx.strokeStyle = "rgba(236,235,255,.06)";
      for (var i = 0; i < nodes.length; i++) for (var j = i + 1; j < nodes.length; j++)
        if (nodes[i].p.kind === nodes[j].p.kind) { ctx.beginPath(); ctx.moveTo(nodes[i].x, nodes[i].y); ctx.lineTo(nodes[j].x, nodes[j].y); ctx.stroke(); }
      nodes.forEach(function (n) {
        var on = hover === n, s = n.size + (on ? 3 : 0);
        ctx.shadowColor = n.c; ctx.shadowBlur = on ? 26 : 14;
        ctx.fillStyle = n.p.status === "released" ? n.c : "#08071a";
        ctx.strokeStyle = n.c; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(n.x, n.y, s, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = on ? "#ecebff" : "rgba(236,235,255,.72)";
        ctx.font = (on ? "600 " : "500 ") + (W < 480 ? "11px" : "13px") + " Manrope, system-ui, sans-serif";
        var right = n.x >= hub.x - 1, center = Math.abs(n.x - hub.x) < 12;
        ctx.textAlign = center ? "center" : right ? "left" : "right";
        var dy = center ? (n.y < hub.y ? -s - 10 : s + 18) : 4;
        var tx = n.x + (center ? 0 : right ? s + 9 : -s - 9), tw = ctx.measureText(n.p.name).width;
        if (ctx.textAlign === "left" && tx + tw > W - 4) tx = W - 4 - tw;
        if (ctx.textAlign === "right" && tx - tw < 4) tx = 4 + tw;
        if (center) tx = Math.min(Math.max(tx, tw / 2 + 4), W - tw / 2 - 4);
        ctx.fillText(n.p.name, tx, n.y + dy);
      });
      var pulse = reduce ? 0 : (Math.sin(t * 2) + 1) / 2;
      ctx.fillStyle = "rgba(47,124,240," + (0.08 + pulse * 0.08) + ")";
      ctx.beginPath(); ctx.arc(hub.x, hub.y, 46 + pulse * 6, 0, 6.283); ctx.fill();
      ctx.fillStyle = "#0b0a20"; ctx.strokeStyle = "#2f7cf0"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(hub.x, hub.y, 40, 0, 6.283); ctx.fill(); ctx.stroke();
      if (mark.complete && mark.naturalWidth) ctx.drawImage(mark, hub.x - 27, hub.y - 27, 54, 54);
      if (!reduce) requestAnimationFrame(draw);
    }
    function pick(e) {
      var r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, best = null, bd = 22;
      nodes.forEach(function (n) { var d = Math.hypot(n.x - x, n.y - y); if (d < bd) { bd = d; best = n; } });
      return best;
    }
    canvas.addEventListener("mousemove", function (e) {
      var n = pick(e);
      if (n !== hover) { hover = n; canvas.style.cursor = n ? "pointer" : "default"; if (reduce) draw(performance.now()); }
      if (n && tip) {
        tip.innerHTML = "<strong>" + esc(n.p.name) + "</strong>" + esc(platNames(n.p)) + ", " + esc(statusLabel(n.p).toLowerCase());
        tip.style.left = n.x + "px"; tip.style.top = n.y + "px"; tip.hidden = false;
      } else if (tip) tip.hidden = true;
    });
    canvas.addEventListener("mouseleave", function () { hover = null; if (tip) tip.hidden = true; if (reduce) draw(performance.now()); });
    canvas.addEventListener("click", function (e) { var n = pick(e); if (n) location.href = projectUrl(n.p); });
    window.addEventListener("resize", function () { layout(); if (reduce) draw(performance.now()); });
    layout();
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { requestAnimationFrame(draw); });
  }

  /* ---------- releases feed ---------- */
  function releaseFeed(limit) {
    var get = API ? fetch(API + "/api/releases").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { return { items: j.releases, live: true }; }) : Promise.reject();
    return get.catch(function () {
      return loadProjects().then(function () {
        var items = window.NODE_FALLBACK_RELEASES.map(function (f) { var p = bySlug(f.slug) || {}; return { slug: f.slug, name: p.name || f.slug, category: p.category, platforms: p.platforms, version: f.version, date: f.date, body: f.notes, url: "" }; });
        return { items: items, live: false };
      });
    }).then(function (f) { if (limit) f.items = f.items.slice(0, limit); return f; });
  }
  function releaseItem(it, full) {
    var k = kind(it), href = root + "project.html?p=" + encodeURIComponent(it.slug);
    var body = full ? md(it.body) : (it.body ? "<p>" + esc(plain(it.body, 150)) + "</p>" : "");
    return '<article class="rel plat-' + k + '">' +
      '<time datetime="' + esc(it.date) + '">' + esc(fmtDate(it.date)) + "</time>" +
      '<div class="rel-body"><h3><a href="' + href + '">' + esc(it.name) + '</a> <span class="ver">v' + esc(it.version) + "</span>" + (it.pre ? ' <span class="pill">Pre-release</span>' : "") + "</h3>" +
      '<div class="notes">' + (body || '<p class="muted">No release notes.</p>') + "</div>" +
      (it.url ? '<a class="textlink" href="' + esc(it.url) + '" target="_blank" rel="noopener">Open on GitHub</a>' : "") +
      "</div></article>";
  }

  /* ---------- pages ---------- */
  var pages = {
    home: function () {
      loadProjects().then(function () {
        nodeGraph();
        var lanes = {
          desktop: PROJECTS.filter(function (p) { return p.category === "software" && !isMobile(p); }),
          mobile: PROJECTS.filter(isMobile),
          fivem: PROJECTS.filter(function (p) { return p.category === "fivem"; }),
          games: PROJECTS.filter(function (p) { return p.category === "games"; })
        };
        Object.keys(lanes).forEach(function (k) {
          fillList("#list-" + k, lanes[k]);
          var c = $("#count-" + k), n = lanes[k].length; if (c) c.textContent = n + (n === 1 ? " project" : " projects");
        });
        var feat = PROJECTS.filter(function (p) { return p.featured; }).slice(0, 6);
        var fbox = $("#featured");
        if (fbox) { if (feat.length) fbox.innerHTML = feat.map(featureCard).join(""); else $("#featured-wrap").hidden = true; }
        var dl = 0; PROJECTS.forEach(function (p) { dl += p.downloads || 0; });
        $("#total-dl").textContent = fmtNum(dl);
        $("#total-projects").textContent = PROJECTS.length;
        var plats = {}; PROJECTS.forEach(function (p) { plats[p.kind] = 1; });
        $("#total-platforms").textContent = Object.keys(plats).length;
        var legend = $("#graph-legend");
        if (legend) legend.innerHTML = Object.keys(plats).map(function (k) { return '<span class="plat-' + k + '">' + ({ windows: "Windows", android: "Android", ios: "iOS", fivem: "FiveM", games: "Games" })[k] + "</span>"; }).join("");
      });
      releaseFeed(4).then(function (f) { $("#latest").innerHTML = f.items.map(function (it) { return releaseItem(it, false); }).join(""); });
      discordCounts();
    },
    software: function () {
      loadProjects().then(function () {
        var list = PROJECTS.filter(function (p) { return p.category === "software"; });
        var has = function (pl) { return list.some(function (p) { return p.platforms.indexOf(pl) > -1; }); };
        var bar = $(".filter");
        bar.innerHTML = '<button data-f="all">All</button>' + ["windows", "android", "ios", "macos", "linux", "web"].filter(has).map(function (pl) { return '<button data-f="' + pl + '">' + PLAT[pl] + "</button>"; }).join("");
        var pick = function (v) { return v === "all" ? list : list.filter(function (p) { return p.platforms.indexOf(v) > -1; }); };
        var cur = param("platform") || "all";
        $$("button", bar).forEach(function (b) {
          var v = b.getAttribute("data-f");
          b.setAttribute("aria-pressed", v === cur ? "true" : "false");
          b.addEventListener("click", function () {
            $$("button", bar).forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
            b.setAttribute("aria-pressed", "true");
            history.replaceState(null, "", v === "all" ? "software.html" : "software.html?platform=" + v);
            fillList("#list", pick(v));
          });
        });
        fillList("#list", pick(cur));
      });
    },
    fivem: function () { loadProjects().then(function () { fillList("#list", PROJECTS.filter(function (p) { return p.category === "fivem"; })); }); },
    games: function () {
      loadProjects().then(function () {
        var others = PROJECTS.filter(function (p) { return p.category === "games" && ["strike-one", "open-world-rp"].indexOf(p.slug) < 0; });
        if (others.length) { $("#more-games").hidden = false; fillList("#more-games-list", others); }
        var so = bySlug("strike-one");
        if (so && so.hasDownload && API) {
          var b = $("#so-download"); b.href = dlUrl(so); b.hidden = false;
          if (so.version) $("#so-ver").textContent = "Latest build v" + so.version + (so.date ? ", " + fmtDate(so.date) : "");
        }
      });
    },
    updates: function () {
      releaseFeed(0).then(function (f) {
        $("#feed").innerHTML = f.items.map(function (it) { return releaseItem(it, true); }).join("") || '<p class="empty">No releases yet.</p>';
        if (!f.live && API) $("#feed-note").hidden = false;
      });
    },
    project: function () {
      var slug = param("p"), main = $("#project");
      var get = API ? fetch(API + "/api/projects/" + encodeURIComponent(slug || "")).then(function (r) { if (r.status === 404) return null; if (!r.ok) throw 0; return r.json().then(function (j) { return normalize(j.project); }); })
        : Promise.reject();
      get.catch(function () { return loadProjects().then(function () { var p = bySlug(slug); return p ? Object.assign({ releases: [] }, p) : null; }); })
        .then(function (p) { if (!p) return notFound(main); renderProject(main, p); });
    },
    "404": function () {}
  };

  function notFound(main) {
    main.innerHTML = '<section class="wrap pad"><h1>Project not found</h1><p class="lead">That link doesn\'t match any NODE project. Pick one from the list below.</p><div class="plist biglist" id="list"></div></section>';
    loadProjects().then(function () { fillList("#list", PROJECTS); });
  }

  function renderProject(main, p) {
    document.title = p.name + " | NODE Development";
    document.body.classList.add("plat-" + p.kind);
    var back = p.category === "fivem" ? ["fivem.html", "FiveM scripts"] : p.category === "games" ? ["games.html", "Games"] : ["software.html" + (p.platforms[0] && p.platforms[0] !== "windows" ? "?platform=" + p.platforms[0] : ""), "Software"];
    var shots = (p.screenshots || []).map(img);
    var canDl = p.hasDownload && p.status === "released";
    var dlBtn = canDl ? '<a class="btn primary big" href="' + esc(dlUrl(p)) + '">Download' + (p.platforms.length === 1 ? " for " + esc(PLAT[p.platforms[0]]) : "") + (p.size ? " <small>" + mb(p.size) + "</small>" : "") + "</a>" : "";
    var siteBtn = p.site ? '<a class="btn' + (canDl ? "" : " primary big") + '" href="' + esc(p.site) + '" target="_blank" rel="noopener">Visit the ' + esc(p.name) + " site</a>" : "";
    var tabs = [["overview", "Overview"]];
    if (p.releases && p.releases.length) tabs.push(["changelog", "Changelog"]);
    if (p.install) tabs.push(["install", "Installation"]);

    main.innerHTML =
      '<section class="phero"><div class="wrap">' +
      '<a class="crumb" href="' + root + back[0] + '">' + esc(back[1]) + "</a>" +
      '<div class="phead">' + glyph(p, "picon") +
      '<div class="phead-text"><h1>' + esc(p.name) + "</h1>" +
      (p.tagline ? '<p class="ptag">' + esc(p.tagline) + "</p>" : "") +
      '<div class="pfacts"><span class="pill plat">' + esc(platNames(p)) + '</span><span class="pill">' + esc(statusLabel(p)) + '</span><span class="pill free">' + esc(p.price || "Free") + "</span>" +
      (p.version ? "<span>Version " + esc(p.version) + "</span>" : "") +
      (p.status === "released" ? "<span>" + fmtNum(p.downloads) + " downloads</span>" : "") + "</div></div>" +
      '<div class="phead-cta">' + dlBtn + siteBtn + (p.date ? '<small class="muted">Updated ' + esc(fmtDate(p.date)) + "</small>" : "") + "</div>" +
      "</div></div></section>" +
      '<section class="wrap pad pgrid"><div>' +
      (shots.length ? '<div class="gallery"><button class="gallery-main" type="button" aria-label="Enlarge screenshot"><img id="g-main" src="' + esc(shots[0]) + '" alt="' + esc(p.name) + ' screenshot 1"></button>' +
        (shots.length > 1 ? '<div class="thumbs">' + shots.map(function (s, i) { return '<button type="button" data-i="' + i + '"' + (i ? "" : ' aria-current="true"') + '><img src="' + esc(s) + '" alt="Screenshot ' + (i + 1) + '" loading="lazy"></button>'; }).join("") + "</div>" : "") + "</div>" : "") +
      '<div class="tabs" role="tablist">' + tabs.map(function (t, i) { return '<button role="tab" id="tab-' + t[0] + '" aria-controls="pane-' + t[0] + '" aria-selected="' + (i ? "false" : "true") + '">' + t[1] + "</button>"; }).join("") + "</div>" +
      '<div class="pane" role="tabpanel" id="pane-overview" aria-labelledby="tab-overview">' +
      (p.description ? '<p class="lead">' + esc(p.description) + "</p>" : "") +
      (p.features && p.features.length ? '<h2>Features</h2><ul class="ticks">' + p.features.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>" : "") +
      "</div>" +
      (p.releases && p.releases.length ? '<div class="pane" role="tabpanel" id="pane-changelog" aria-labelledby="tab-changelog" hidden>' + p.releases.map(function (r) {
        return '<article class="changelog"><header><h3>Version ' + esc(String(r.tag).replace(/^v/i, "")) + (r.pre ? ' <span class="pill">Pre-release</span>' : "") + "</h3><time>" + esc(fmtDate(r.date)) + '</time></header><div class="notes">' + (md(r.body) || '<p class="muted">No release notes.</p>') + '</div><a class="textlink" href="' + esc(r.url) + '" target="_blank" rel="noopener">Open on GitHub</a></article>';
      }).join("") + "</div>" : "") +
      (p.install ? '<div class="pane" role="tabpanel" id="pane-install" aria-labelledby="tab-install" hidden><h2>Installation</h2><div class="notes">' + md(p.install) + "</div></div>" : "") +
      "</div><aside>" +
      '<div class="panel"><h2>Download information</h2><dl class="facts">' +
      "<dt>Platform</dt><dd>" + esc(platNames(p)) + "</dd><dt>Price</dt><dd>" + esc(p.price || "Free") + "</dd><dt>Status</dt><dd>" + esc(statusLabel(p)) + "</dd>" +
      (p.version ? "<dt>Latest version</dt><dd>" + esc(p.version) + "</dd>" : "") +
      (p.date ? "<dt>Release date</dt><dd>" + esc(fmtDate(p.date)) + "</dd>" : "") +
      (p.size ? "<dt>File size</dt><dd>" + mb(p.size) + "</dd>" : "") +
      (p.status === "released" ? "<dt>Downloads</dt><dd>" + fmtNum(p.downloads) + "</dd>" : "") +
      "</dl>" + (dlBtn ? '<div class="panel-cta">' + dlBtn.replace("btn primary big", "btn primary full") + "</div>" : "") + "</div>" +
      (p.requirements && p.requirements.length ? '<div class="panel"><h2>System requirements</h2><ul class="plain">' + p.requirements.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ul></div>" : "") +
      '<div class="panel"><h2>Need help?</h2><p>Report bugs or ask questions in the NODE Discord.</p><a class="textlink" href="https://discord.gg/' + CFG.discordInvite + '" target="_blank" rel="noopener">Join the Discord</a></div>' +
      "</aside></section>" +
      '<div class="lightbox" id="lightbox" hidden><button class="lb-close" type="button" aria-label="Close">×</button><button class="lb-nav lb-prev" type="button" aria-label="Previous screenshot">‹</button><img alt=""><button class="lb-nav lb-next" type="button" aria-label="Next screenshot">›</button></div>';

    // tabs
    $$(".tabs button", main).forEach(function (b, i, all) {
      b.addEventListener("click", function () {
        all.forEach(function (x) { x.setAttribute("aria-selected", "false"); $("#" + x.getAttribute("aria-controls")).hidden = true; });
        b.setAttribute("aria-selected", "true"); $("#" + b.getAttribute("aria-controls")).hidden = false;
      });
      b.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return;
        var n = all[(i + d + all.length) % all.length]; n.click(); n.focus();
      });
    });
    if ($$(".tabs button", main).length < 2) $(".tabs", main).hidden = true;
    // gallery + lightbox
    if (shots.length) {
      var cur = 0, lb = $("#lightbox"), lbImg = $("img", lb);
      var set = function (i) {
        cur = (i + shots.length) % shots.length;
        $("#g-main").src = shots[cur]; $("#g-main").alt = p.name + " screenshot " + (cur + 1);
        $$(".thumbs button", main).forEach(function (t, k) { t.setAttribute("aria-current", k === cur ? "true" : "false"); });
        lbImg.src = shots[cur];
      };
      $$(".thumbs button", main).forEach(function (t) { t.addEventListener("click", function () { set(+t.getAttribute("data-i")); }); });
      var open = function () { lbImg.src = shots[cur]; lb.hidden = false; $(".lb-close", lb).focus(); document.body.style.overflow = "hidden"; };
      var close = function () { lb.hidden = true; document.body.style.overflow = ""; $(".gallery-main", main).focus(); };
      $(".gallery-main", main).addEventListener("click", open);
      $(".lb-close", lb).addEventListener("click", close);
      lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
      $(".lb-prev", lb).addEventListener("click", function () { set(cur - 1); });
      $(".lb-next", lb).addEventListener("click", function () { set(cur + 1); });
      if (shots.length < 2) $$(".lb-nav", lb).forEach(function (b) { b.hidden = true; });
      document.addEventListener("keydown", function (e) {
        if (lb.hidden) return;
        if (e.key === "Escape") close(); if (e.key === "ArrowLeft") set(cur - 1); if (e.key === "ArrowRight") set(cur + 1);
      });
    }
  }

  renderChrome();
  if (pages[page]) pages[page]();
  trackVisit();
})();
