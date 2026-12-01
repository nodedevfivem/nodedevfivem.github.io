/* NODE Development: site script */
(function () {
  "use strict";
  var CFG = window.NODE_CONFIG, PROJECTS = window.NODE_PROJECTS, PLATFORMS = window.NODE_PLATFORMS;
  var page = document.body.getAttribute("data-page") || "";
  var root = document.body.getAttribute("data-root") || "";

  /* ---------- helpers ---------- */
  function $(s, c) { return (c || document).querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]; }); }
  function bySlug(slug) { for (var i = 0; i < PROJECTS.length; i++) if (PROJECTS[i].slug === slug) return PROJECTS[i]; return null; }
  function param(name) { return new URLSearchParams(location.search).get(name); }
  function fmtDate(d) {
    if (!d) return "";
    var dt = new Date(d.length === 10 ? d + "T00:00:00" : d);
    if (isNaN(dt)) return d;
    return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }
  function fmtNum(n) { return Number(n || 0).toLocaleString("en-US"); }
  function store(key, val) {
    try {
      if (val === undefined) { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; }
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) { return null; }
  }
  function statusLabel(p) {
    return p.status === "released" ? "Released" : p.status === "development" ? "In development" : "In planning";
  }
  function projectUrl(p) { return root + "project.html?p=" + encodeURIComponent(p.slug); }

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
        '<p>Software. Innovation. Beyond limits.<br>Windows apps, Android apps, FiveM scripts and games, made in the Philippines.</p></div>' +
        '<div class="foot-links"><h3>Projects</h3><a href="' + root + 'software.html">Software</a><a href="' + root + 'fivem.html">FiveM</a><a href="' + root + 'games.html">Games</a><a href="' + root + 'updates.html">Updates</a></div>' +
        '<div class="foot-links"><h3>Studio</h3><a href="' + root + 'about.html">About</a><a href="' + root + 'contact.html">Contact</a><a href="' + root + 'privacy.html">Privacy</a></div>' +
        '<div class="foot-links"><h3>Community</h3><a href="https://discord.gg/' + CFG.discordInvite + '" target="_blank" rel="noopener">Discord</a><a href="https://github.com/' + CFG.githubUser + '" target="_blank" rel="noopener">GitHub</a></div>' +
        '</div><div class="wrap copy">© ' + new Date().getFullYear() + " NODE Development</div>";
      // Hidden owner entry: triple-click the footer logo
      var clicks = 0, t;
      $("#foot-logo").addEventListener("click", function () {
        clicks++; clearTimeout(t); t = setTimeout(function () { clicks = 0; }, 600);
        if (clicks >= 3) location.href = root + "admin/";
      });
    }
  }

  /* Hidden owner entry: type the secret word anywhere (not inside a text field) */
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
      var hits = PROJECTS.filter(function (p) {
        return (p.name + " " + p.tagline + " " + p.description + " " + PLATFORMS[p.platform].name).toLowerCase().indexOf(v) > -1;
      });
      box.innerHTML = hits.length
        ? hits.map(function (p) { return '<a href="' + projectUrl(p) + '" class="hit plat-' + p.platform + '"><i></i><span>' + esc(p.name) + "<small>" + esc(PLATFORMS[p.platform].name) + ", " + esc(statusLabel(p)) + "</small></span></a>"; }).join("")
        : '<p class="nohit">No projects match "' + esc(q.value) + '".</p>';
      box.hidden = false;
    }
    q.addEventListener("input", run);
    q.addEventListener("focus", run);
    q.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { var a = box.querySelector("a"); if (a) location.href = a.href; }
      if (e.key === "Escape") { q.value = ""; box.hidden = true; }
    });
    document.addEventListener("click", function (e) { if (!e.target.closest(".search")) box.hidden = true; });
  }

  /* ---------- GitHub releases ---------- */
  var releaseCache = {};
  function getReleases(repo) {
    if (!repo) return Promise.resolve(null);
    if (releaseCache[repo]) return releaseCache[repo];
    var key = "nd-rel:" + repo, cached = store(key);
    if (cached && Date.now() - cached.t < CFG.releaseCacheMinutes * 60000) return (releaseCache[repo] = Promise.resolve(cached.d));
    releaseCache[repo] = fetch("https://api.github.com/repos/" + repo + "/releases?per_page=30", { headers: { Accept: "application/vnd.github+json" } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (list) {
        var rels = list.filter(function (r) { return !r.draft; }).map(function (r) {
          var assets = (r.assets || []).map(function (a) { return { name: a.name, url: a.browser_download_url, size: a.size, count: a.download_count }; });
          return { tag: r.tag_name, name: r.name, date: r.published_at, body: r.body || "", url: r.html_url, pre: r.prerelease, assets: assets };
        });
        store(key, { t: Date.now(), d: rels });
        return rels;
      })
      .catch(function () { return cached ? cached.d : null; });
    return releaseCache[repo];
  }
  // Merge live release data into a project
  function live(p) {
    return getReleases(p.repo).then(function (rels) {
      var out = { version: p.version, date: p.date, downloads: p.downloads, download: "", releaseUrl: p.repo ? "https://github.com/" + p.repo + "/releases" : "", releases: rels || [], live: false };
      if (rels && rels.length) {
        var latest = rels.filter(function (r) { return !r.pre; })[0] || rels[0];
        out.version = String(latest.tag || "").replace(/^v/i, "");
        out.date = latest.date;
        out.releaseUrl = latest.url;
        var want = p.platform === "android" ? /\.apk$/i : /\.(exe|msi|zip)$/i;
        var asset = latest.assets.filter(function (a) { return want.test(a.name); })[0] || latest.assets[0];
        out.download = asset ? asset.url : "";
        out.size = asset ? asset.size : 0;
        var total = 0; rels.forEach(function (r) { r.assets.forEach(function (a) { total += a.count || 0; }); });
        out.downloads = Math.max(total, p.downloads || 0);
        out.live = true;
      }
      return out;
    });
  }

  /* Tiny, safe markdown for release notes */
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

  /* ---------- shared bits ---------- */
  function projectRow(p) {
    var el = document.createElement("a");
    el.className = "prow plat-" + p.platform;
    el.href = projectUrl(p);
    el.innerHTML =
      '<span class="prow-glyph" aria-hidden="true">' + esc(p.name.replace(/^NODE[- ]?/, "").charAt(0)) + "</span>" +
      '<span class="prow-main"><strong>' + esc(p.name) + "</strong><span>" + esc(p.tagline) + "</span></span>" +
      '<span class="prow-meta"><span class="ver">' + (p.version ? "v" + esc(p.version) : esc(statusLabel(p))) + "</span>" +
      '<span class="dl">' + (p.status === "released" ? fmtNum(p.downloads) + " downloads" : "") + "</span></span>";
    if (p.repo) live(p).then(function (d) {
      if (d.version) el.querySelector(".ver").textContent = "v" + d.version;
      if (p.status === "released") el.querySelector(".dl").textContent = fmtNum(d.downloads) + " downloads";
    });
    return el;
  }
  function fillList(sel, list) {
    var box = $(sel); if (!box) return;
    box.innerHTML = "";
    if (!list.length) { box.innerHTML = '<p class="empty">Nothing here yet. Check the Updates page or Discord for what is coming next.</p>'; return; }
    list.forEach(function (p) { box.appendChild(projectRow(p)); });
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
    var COLORS = { windows: "#3ee6ff", android: "#9dff6a", fivem: "#ffb547", games: "#ff4fa3" };
    var nodes = [], hub, W, H, hover = null, t0 = performance.now();
    var tip = $("#graph-tip");
    var mark = new Image(); mark.src = root + "assets/img/node-mark.png";
    mark.onload = function () { if (reduce) draw(performance.now()); };

    function layout() {
      var r = canvas.getBoundingClientRect(); W = r.width; H = r.height;
      canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      hub = { x: W / 2, y: H / 2 };
      var R = Math.min(W * (W < 480 ? 0.27 : 0.31), H * 0.38);
      nodes = PROJECTS.map(function (p, i) {
        var a = (i / PROJECTS.length) * Math.PI * 2 - Math.PI / 2;
        var rr = R * (i % 2 ? 0.82 : 1);
        return { p: p, a: a, rr: rr, x: hub.x + Math.cos(a) * rr, y: hub.y + Math.sin(a) * rr, c: COLORS[p.platform], phase: Math.random() * 6.28, size: p.status === "released" ? 9 : 7 };
      });
    }
    function draw(now) {
      var t = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      // ring
      ctx.strokeStyle = "rgba(141,138,184,.12)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(hub.x, hub.y, nodes.length ? nodes[0].rr : 0, 0, 6.283); ctx.stroke();
      nodes.forEach(function (n, i) {
        if (!reduce) { n.x = hub.x + Math.cos(n.a + Math.sin(t * 0.3 + n.phase) * 0.04) * n.rr; n.y = hub.y + Math.sin(n.a + Math.sin(t * 0.3 + n.phase) * 0.04) * n.rr; }
        var on = hover === n;
        ctx.strokeStyle = on ? n.c : "rgba(236,235,255,.14)"; ctx.lineWidth = on ? 2 : 1;
        if (n.p.status === "planning") ctx.setLineDash([3, 5]); else ctx.setLineDash([]);
        ctx.beginPath(); ctx.moveTo(hub.x, hub.y); ctx.lineTo(n.x, n.y); ctx.stroke();
        ctx.setLineDash([]);
        // pulse travelling out from the hub
        if (!reduce && n.p.status !== "planning") {
          var k = ((t * 0.35 + i * 0.37) % 1);
          ctx.fillStyle = n.c; ctx.globalAlpha = 1 - k;
          ctx.beginPath(); ctx.arc(hub.x + (n.x - hub.x) * k, hub.y + (n.y - hub.y) * k, 2.4, 0, 6.283); ctx.fill();
          ctx.globalAlpha = 1;
        }
      });
      // neighbour links within the same platform
      ctx.strokeStyle = "rgba(236,235,255,.06)";
      for (var i = 0; i < nodes.length; i++) for (var j = i + 1; j < nodes.length; j++)
        if (nodes[i].p.platform === nodes[j].p.platform) { ctx.beginPath(); ctx.moveTo(nodes[i].x, nodes[i].y); ctx.lineTo(nodes[j].x, nodes[j].y); ctx.stroke(); }
      // nodes
      nodes.forEach(function (n) {
        var on = hover === n, s = n.size + (on ? 3 : 0);
        ctx.shadowColor = n.c; ctx.shadowBlur = on ? 26 : 14;
        ctx.fillStyle = n.p.status === "released" ? n.c : "#08071a";
        ctx.strokeStyle = n.c; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(n.x, n.y, s, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = on ? "#ecebff" : "rgba(236,235,255,.72)";
        ctx.font = (on ? "600 " : "500 ") + (W < 480 ? "11px" : "13px") + " Manrope, system-ui, sans-serif";
        var right = n.x >= hub.x - 1;
        ctx.textAlign = Math.abs(n.x - hub.x) < 12 ? "center" : right ? "left" : "right";
        var dy = Math.abs(n.x - hub.x) < 12 ? (n.y < hub.y ? -s - 10 : s + 18) : 4;
        var dx = ctx.textAlign === "center" ? 0 : right ? s + 9 : -s - 9;
        var tx = n.x + dx, tw = ctx.measureText(n.p.name).width;
        if (ctx.textAlign === "left" && tx + tw > W - 4) tx = W - 4 - tw;
        if (ctx.textAlign === "right" && tx - tw < 4) tx = 4 + tw;
        if (ctx.textAlign === "center") tx = Math.min(Math.max(tx, tw / 2 + 4), W - tw / 2 - 4);
        ctx.fillText(n.p.name, tx, n.y + dy);
      });
      // hub
      var pulse = reduce ? 0 : (Math.sin(t * 2) + 1) / 2;
      ctx.fillStyle = "rgba(47,124,240," + (0.08 + pulse * 0.08) + ")";
      ctx.beginPath(); ctx.arc(hub.x, hub.y, 46 + pulse * 6, 0, 6.283); ctx.fill();
      ctx.fillStyle = "#0b0a20"; ctx.strokeStyle = "#2f7cf0"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(hub.x, hub.y, 40, 0, 6.283); ctx.fill(); ctx.stroke();
      if (mark.complete && mark.naturalWidth) ctx.drawImage(mark, hub.x - 27, hub.y - 27, 54, 54);
      else { ctx.fillStyle = "#ecebff"; ctx.font = "700 15px 'Chakra Petch', system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillText("NODE", hub.x, hub.y + 5); }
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
        tip.innerHTML = "<strong>" + esc(n.p.name) + "</strong>" + esc(PLATFORMS[n.p.platform].name) + ", " + esc(statusLabel(n.p).toLowerCase());
        tip.style.left = n.x + "px"; tip.style.top = n.y + "px"; tip.hidden = false;
      } else if (tip) tip.hidden = true;
    });
    canvas.addEventListener("mouseleave", function () { hover = null; if (tip) tip.hidden = true; if (reduce) draw(performance.now()); });
    canvas.addEventListener("click", function (e) { var n = pick(e); if (n) location.href = projectUrl(n.p); });
    window.addEventListener("resize", function () { layout(); if (reduce) draw(performance.now()); });
    layout();
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { requestAnimationFrame(draw); });
  }

  /* ---------- pages ---------- */
  function releaseFeed(limit) {
    var withRepo = PROJECTS.filter(function (p) { return p.repo; });
    return Promise.all(withRepo.map(function (p) { return getReleases(p.repo).then(function (r) { return { p: p, r: r }; }); }))
      .then(function (all) {
        var items = [], anyLive = false;
        all.forEach(function (x) {
          if (x.r && x.r.length) { anyLive = true; x.r.forEach(function (r) { items.push({ p: x.p, version: String(r.tag).replace(/^v/i, ""), date: r.date, body: r.body, url: r.url, pre: r.pre }); }); }
        });
        // fill in projects GitHub couldn't give us
        window.NODE_FALLBACK_RELEASES.forEach(function (f) {
          var p = bySlug(f.slug);
          var hasLive = all.some(function (x) { return x.p.slug === f.slug && x.r && x.r.length; });
          if (p && !hasLive) items.push({ p: p, version: f.version, date: f.date, body: f.notes, url: projectUrl(p), local: true });
        });
        items.sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
        return { items: limit ? items.slice(0, limit) : items, live: anyLive };
      });
  }
  function releaseItem(it, full) {
    var body = full ? md(it.body) : "<p>" + esc((it.body || "").replace(/^\s*[-*+]\s+/gm, "").replace(/[#*`>\[\]]/g, "").replace(/\s+/g, " ").trim().slice(0, 150)) + ((it.body || "").length > 150 ? "…" : "") + "</p>";
    return '<article class="rel plat-' + it.p.platform + '">' +
      '<time datetime="' + esc(it.date) + '">' + esc(fmtDate(it.date)) + "</time>" +
      '<div class="rel-body"><h3><a href="' + projectUrl(it.p) + '">' + esc(it.p.name) + "</a> <span class=\"ver\">v" + esc(it.version) + "</span>" + (it.pre ? ' <span class="pill">Pre-release</span>' : "") + "</h3>" +
      '<div class="notes">' + (body || "<p>No release notes.</p>") + "</div>" +
      (it.url && !it.local ? '<a class="textlink" href="' + esc(it.url) + '" target="_blank" rel="noopener">Open on GitHub</a>' : "") +
      "</div></article>";
  }

  var pages = {
    home: function () {
      nodeGraph();
      ["windows", "android", "fivem", "games"].forEach(function (pl) {
        fillList("#list-" + pl, PROJECTS.filter(function (p) { return p.platform === pl; }));
        var c = $("#count-" + pl); if (c) { var n = PROJECTS.filter(function (p) { return p.platform === pl; }).length; c.textContent = n + (n === 1 ? " project" : " projects"); }
      });
      releaseFeed(4).then(function (f) { $("#latest").innerHTML = f.items.map(function (it) { return releaseItem(it, false); }).join(""); });
      var dl = 0, pending = PROJECTS.filter(function (p) { return p.status === "released"; });
      Promise.all(pending.map(live)).then(function (ds) { ds.forEach(function (d) { dl += d.downloads || 0; }); var el = $("#total-dl"); if (el) el.textContent = fmtNum(dl); });
      discordCounts();
    },
    software: function () {
      var pl = param("platform");
      var list = PROJECTS.filter(function (p) { return p.platform === "windows" || p.platform === "android"; });
      document.querySelectorAll(".filter button").forEach(function (b) {
        var v = b.getAttribute("data-f");
        if ((pl || "all") === v) b.setAttribute("aria-pressed", "true");
        b.addEventListener("click", function () {
          document.querySelectorAll(".filter button").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
          b.setAttribute("aria-pressed", "true");
          history.replaceState(null, "", v === "all" ? "software.html" : "software.html?platform=" + v);
          fillList("#list", v === "all" ? list : list.filter(function (p) { return p.platform === v; }));
        });
      });
      fillList("#list", pl ? list.filter(function (p) { return p.platform === pl; }) : list);
    },
    fivem: function () { fillList("#list", PROJECTS.filter(function (p) { return p.platform === "fivem"; })); discordCounts(); },
    games: function () {
      var so = bySlug("strike-one");
      if (so && so.repo) live(so).then(function (d) {
        var b = $("#so-download");
        if (b && d.download) { b.href = d.download; b.hidden = false; $("#so-ver").textContent = "Latest build v" + d.version + ", " + fmtDate(d.date); }
      });
    },
    updates: function () {
      releaseFeed(0).then(function (f) {
        $("#feed").innerHTML = f.items.map(function (it) { return releaseItem(it, true); }).join("");
        if (!f.live) $("#feed-note").hidden = false;
      });
    },
    project: function () {
      var p = bySlug(param("p"));
      var main = $("#project");
      if (!p) {
        main.innerHTML = '<section class="wrap pad"><h1>Project not found</h1><p class="lead">That link doesn\'t match any NODE project. Pick one from the list below.</p><div class="plist" id="list"></div></section>';
        fillList("#list", PROJECTS); return;
      }
      document.title = p.name + " | NODE Development";
      document.body.className += " plat-" + p.platform;
      var pf = PLATFORMS[p.platform];
      main.innerHTML =
        '<section class="phero"><div class="wrap">' +
        '<a class="crumb" href="' + root + pf.page + '">' + esc(pf.plural) + "</a>" +
        '<h1>' + esc(p.name) + "</h1>" +
        '<p class="ptag">' + esc(p.tagline) + "</p>" +
        '<div class="pfacts"><span class="pill plat">' + esc(pf.name) + '</span><span class="pill">' + esc(statusLabel(p)) + "</span>" +
        '<span id="p-ver">' + (p.version ? "Version " + esc(p.version) : "") + "</span>" +
        '<span id="p-date">' + (p.date ? "Updated " + esc(fmtDate(p.date)) : "") + "</span>" +
        '<span id="p-dl">' + (p.status === "released" ? fmtNum(p.downloads) + " downloads" : "") + "</span></div>" +
        '<div class="actions" id="p-actions"></div>' +
        "</div></section>" +
        '<section class="wrap pad pgrid">' +
        '<div><h2>About</h2><p class="lead">' + esc(p.description) + "</p>" +
        (p.features.length ? "<h2>Features</h2><ul class=\"ticks\">" + p.features.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>" : "") +
        '<div id="p-notes"></div></div>' +
        "<aside>" + (p.requirements.length ? '<div class="panel"><h2>Requirements</h2><ul class="plain">' + p.requirements.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ul></div>" : "") +
        '<div class="panel" id="p-history" hidden><h2>Release history</h2><ol class="history"></ol></div>' +
        '<div class="panel"><h2>Need help?</h2><p>Report bugs or ask questions in the NODE Discord.</p><a class="textlink" href="https://discord.gg/' + CFG.discordInvite + '" target="_blank" rel="noopener">Join the Discord</a></div>' +
        "</aside></section>";

      function actions(d) {
        var a = $("#p-actions"), h = "";
        if (d && d.download) h += '<a class="btn primary" href="' + esc(d.download) + '">Download v' + esc(d.version) + (d.size ? ' <small>' + (d.size / 1048576).toFixed(1) + " MB</small>" : "") + "</a>";
        if (p.site) h += '<a class="btn' + (h ? "" : " primary") + '" href="' + esc(p.site) + '" target="_blank" rel="noopener">Visit the ' + esc(p.name) + " site</a>";
        if (d && d.releaseUrl) h += '<a class="btn" href="' + esc(d.releaseUrl) + '" target="_blank" rel="noopener">View release on GitHub</a>';
        if (!h) h = '<a class="btn" href="https://discord.gg/' + CFG.discordInvite + '" target="_blank" rel="noopener">Follow progress on Discord</a>';
        a.innerHTML = h;
      }
      actions(null);
      if (p.repo) live(p).then(function (d) {
        actions(d);
        if (d.version) $("#p-ver").textContent = "Version " + d.version;
        if (d.date) $("#p-date").textContent = "Updated " + fmtDate(d.date);
        if (p.status === "released") $("#p-dl").textContent = fmtNum(d.downloads) + " downloads";
        if (d.releases.length) {
          var latest = d.releases[0];
          if (latest.body) $("#p-notes").innerHTML = "<h2>What's new in v" + esc(String(latest.tag).replace(/^v/i, "")) + '</h2><div class="notes">' + md(latest.body) + "</div>";
          var hist = $("#p-history"); hist.hidden = false;
          hist.querySelector("ol").innerHTML = d.releases.slice(0, 10).map(function (r) {
            return '<li><a href="' + esc(r.url) + '" target="_blank" rel="noopener">v' + esc(String(r.tag).replace(/^v/i, "")) + "</a><time>" + esc(fmtDate(r.date)) + "</time></li>";
          }).join("");
        }
      });
    },
    admin: function () {
      $("#cc-link").href = CFG.commandCenterUrl;
      $("#cc-url").textContent = CFG.commandCenterUrl.replace(/^https?:\/\//, "");
      var tbody = $("#rel-status");
      PROJECTS.forEach(function (p) {
        var tr = document.createElement("tr");
        tr.innerHTML = "<td>" + esc(p.name) + "</td><td>" + (p.repo ? '<a href="https://github.com/' + esc(p.repo) + '" target="_blank" rel="noopener">' + esc(p.repo) + "</a>" : "<span class=\"muted\">No repo set</span>") + '</td><td class="st">' + (p.repo ? "Checking…" : "") + '</td><td class="v"></td><td class="d"></td>';
        tbody.appendChild(tr);
        if (p.repo) live(p).then(function (d) {
          tr.querySelector(".st").innerHTML = d.live ? '<span class="ok">Connected</span>' : '<span class="bad">Not found or GitHub unreachable</span>';
          tr.querySelector(".v").textContent = d.version ? "v" + d.version : "";
          tr.querySelector(".d").textContent = d.live ? fmtNum(d.downloads) : "";
        });
      });
      $("#clear-cache").addEventListener("click", function () {
        try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf("nd-rel:") === 0) localStorage.removeItem(k); }); } catch (e) {}
        location.reload();
      });
      discordCounts();
    }
  };

  renderChrome();
  if (pages[page]) pages[page]();
})();
