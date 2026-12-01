/* NODE Development: admin panel */
(function () {
  "use strict";
  var CFG = window.NODE_CONFIG;
  var API = (CFG.apiBase || "").replace(/\/+$/, "");
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var me = null, token = null, apps = [], editing = null, statDays = 30;
  var CAT = { software: "Software", fivem: "FiveM", games: "Games" };
  var PLAT = { windows: "Windows", android: "Android", ios: "iOS", macos: "macOS", linux: "Linux", web: "Web", fivem: "FiveM server" };
  var STATUS = { released: "Released", development: "In development", planning: "In planning" };

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]; }); }
  function num(n) { return Number(n || 0).toLocaleString("en-US"); }
  function date(d) { if (!d) return ""; var t = new Date(d.length === 10 ? d + "T00:00:00" : d); return isNaN(t) ? d : t.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); }
  function ago(ms) { if (!ms) return "Never"; var m = Math.round((Date.now() - ms) / 60000); if (m < 2) return "Just now"; if (m < 60) return m + " min ago"; var h = Math.round(m / 60); if (h < 24) return h + " h ago"; return date(new Date(ms).toISOString()); }
  function img(u) { return u && u.indexOf("/img/") === 0 ? API + u : u; }
  function save(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  function toast(msg, isErr) {
    var t = $("#toast"); t.textContent = msg; t.className = "toast" + (isErr ? " err" : ""); t.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 3200);
  }
  function api(method, path, data) {
    return fetch(API + path, {
      method: method,
      headers: Object.assign({ "Content-Type": "application/json" }, token ? { Authorization: "Bearer " + token } : {}),
      body: data ? JSON.stringify(data) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.status === 401 && token && path !== "/api/login") { signedOut("Your session has ended. Sign in again."); }
        if (!r.ok) throw new Error(j.error || "Request failed (" + r.status + ").");
        return j;
      });
    }, function () { throw new Error("Can't reach the backend. Check your connection and try again."); });
  }
  function formErr(form, msg) { var p = $(".form-err", form); p.textContent = msg || ""; }
  function busy(btn, on) { if (!btn) return; btn.disabled = on; btn.classList.toggle("busy", on); }

  /* ---------------- auth ---------------- */
  function showAuth(mode) {
    $("#panel").hidden = true; $("#auth").hidden = false;
    $("#no-api").hidden = mode !== "noapi"; $("#setup-form").hidden = mode !== "setup"; $("#login-form").hidden = mode !== "login";
    var f = mode === "setup" ? $("#setup-form") : $("#login-form");
    if (mode !== "noapi") setTimeout(function () { var i = $("input", f); if (i) i.focus(); }, 30);
  }
  function signedOut(msg) {
    token = null; me = null; save("nd-token", null);
    api("GET", "/api/setup-status").then(function (s) { showAuth(s.needsSetup ? "setup" : "login"); if (msg) formErr($("#login-form"), msg); }, function () { showAuth("login"); });
  }
  function signedIn(t, user) {
    token = t; me = user; save("nd-token", t);
    $("#auth").hidden = true; $("#panel").hidden = false;
    $("#who").innerHTML = "<strong>" + esc(user.username) + "</strong>" + (user.role === "owner" ? "Owner" : "Admin");
    $$("[data-owner]").forEach(function (el) { el.hidden = user.role !== "owner"; });
    go(location.hash.replace("#", "") || "dashboard");
  }
  $("#login-form").addEventListener("submit", function (e) {
    e.preventDefault(); var f = e.target, b = $("button[type=submit]", f); formErr(f, ""); busy(b, true);
    api("POST", "/api/login", { username: f.username.value, password: f.password.value })
      .then(function (r) { f.reset(); signedIn(r.token, r.user); }, function (err) { formErr(f, err.message); })
      .then(function () { busy(b, false); });
  });
  $("#setup-form").addEventListener("submit", function (e) {
    e.preventDefault(); var f = e.target, b = $("button[type=submit]", f); formErr(f, "");
    if (f.password.value !== f.confirm.value) return formErr(f, "The two passwords don't match.");
    busy(b, true);
    api("POST", "/api/setup", { setupKey: f.setupKey.value, username: f.username.value, password: f.password.value })
      .then(function (r) { f.reset(); signedIn(r.token, r.user); toast("Owner account created. Your existing projects were added."); }, function (err) { formErr(f, err.message); })
      .then(function () { busy(b, false); });
  });
  $("#logout").addEventListener("click", function () { api("POST", "/api/logout").catch(function () {}); signedOut(); });

  /* ---------------- navigation ---------------- */
  function go(view) {
    if (view === "accounts" && (!me || me.role !== "owner")) view = "dashboard";
    if (["dashboard", "apps", "accounts", "me", "edit"].indexOf(view) < 0) view = "dashboard";
    $$("[data-v]").forEach(function (s) { s.hidden = s.getAttribute("data-v") !== view; });
    $$(".side-nav button").forEach(function (b) { b.setAttribute("aria-current", b.getAttribute("data-view") === (view === "edit" ? "apps" : view) ? "page" : "false"); });
    if (view !== "edit") history.replaceState(null, "", "#" + view);
    if (view === "dashboard") loadStats();
    if (view === "apps") loadApps();
    if (view === "accounts") loadUsers();
    window.scrollTo(0, 0);
  }
  $$(".side-nav button").forEach(function (b) { b.addEventListener("click", function () { go(b.getAttribute("data-view")); }); });
  $$("[data-go]").forEach(function (b) { b.addEventListener("click", function () { go(b.getAttribute("data-go")); }); });
  $("#cc-mini").href = CFG.commandCenterUrl; $("#cc-tile").href = CFG.commandCenterUrl;

  /* ---------------- dashboard ---------------- */
  $$(".seg button").forEach(function (b) {
    b.addEventListener("click", function () {
      $$(".seg button").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
      b.setAttribute("aria-pressed", "true"); statDays = +b.getAttribute("data-days"); loadStats();
    });
  });
  function loadStats() {
    api("GET", "/api/admin/stats?days=" + statDays).then(renderStats, function (e) { toast(e.message, true); });
  }
  function renderStats(s) {
    var t = s.totals;
    $("#t-vis").textContent = num(t.visitors); $("#t-views").textContent = num(t.views); $("#t-dl").textContent = num(t.downloads);
    $("#t-vis-today").textContent = num(t.today.visitors) + " today"; $("#t-views-today").textContent = num(t.today.views) + " today"; $("#t-dl-today").textContent = num(t.today.downloads) + " today";
    lineChart($("#traffic-chart"), s.daily);
    $("#traffic-table").innerHTML = "<table><thead><tr><th>Day</th><th class=num>Visitors</th><th class=num>Page views</th><th class=num>Downloads</th></tr></thead><tbody>" +
      s.daily.slice().reverse().map(function (d) { return "<tr><td>" + esc(date(d.day)) + "</td><td class=num>" + num(d.visitors) + "</td><td class=num>" + num(d.views) + "</td><td class=num>" + num(d.downloads) + "</td></tr>"; }).join("") + "</tbody></table>";
    $("#dl-range").textContent = "Last " + s.days + " days";
    var maxP = Math.max.apply(null, s.apps.map(function (a) { return a.period; }).concat([1]));
    $("#dl-apps").innerHTML = s.apps.map(function (a) {
      return "<tr><td>" + esc(a.name) + "</td><td class=bar-col><div class=hbar><i style=\"width:" + (a.period / maxP * 100) + "%\"></i><span>" + num(a.period) + "</span></div></td><td class=num>" + num(a.site + a.base) + "</td><td class=num>" + (a.github == null ? "<span class=muted>No repo</span>" : a.github < 0 ? "<span class=muted>Repo not found</span>" : num(a.github)) + "</td></tr>";
    }).join("");
    barList($("#top-pages"), s.topPages.map(function (r) { return { k: prettyPath(r.path), n: r.n }; }), "No page views yet.");
    barList($("#referrers"), s.referrers.map(function (r) { return { k: r.host, n: r.n }; }), "No outside visits yet. Direct visits and visits from your own site aren't listed.");
    barList($("#countries"), s.countries.map(function (r) { return { k: countryName(r.country), n: r.n }; }), "No visitors yet.");
  }
  function prettyPath(p) {
    var m = p.match(/project\.html\?p=([a-z0-9-]+)/); if (m) return "App: " + m[1];
    if (p === "/" || p === "") return "Home";
    return p.replace(/^\//, "").replace(/\.html.*$/, "").replace(/^./, function (c) { return c.toUpperCase(); });
  }
  function countryName(c) {
    if (!c || c === "??") return "Unknown";
    try { return new Intl.DisplayNames(["en"], { type: "region" }).of(c) || c; } catch (e) { return c; }
  }
  function barList(el, rows, empty) {
    if (!rows.length) { el.innerHTML = '<p class="muted small">' + esc(empty) + "</p>"; return; }
    var max = Math.max.apply(null, rows.map(function (r) { return r.n; }));
    el.innerHTML = rows.map(function (r) { return '<div class="bl"><span class="bl-k">' + esc(r.k) + '</span><div class="hbar"><i style="width:' + (r.n / max * 100) + '%"></i><span>' + num(r.n) + "</span></div></div>"; }).join("");
  }

  /* Line chart: visitors vs page views, one axis, crosshair tooltip */
  function lineChart(el, data) {
    var W = el.clientWidth || 800, H = 240, P = { l: 40, r: 76, t: 12, b: 26 };
    var max = Math.max(4, Math.max.apply(null, data.map(function (d) { return Math.max(d.visitors, d.views); })));
    var step = niceStep(max / 4); max = Math.ceil(max / step) * step;
    var n = data.length, x = function (i) { return P.l + (n === 1 ? 0 : i * (W - P.l - P.r) / (n - 1)); }, y = function (v) { return P.t + (H - P.t - P.b) * (1 - v / max); };
    function path(k) { return data.map(function (d, i) { return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(d[k]).toFixed(1); }).join(""); }
    var grid = "", ticks = "";
    for (var v = 0; v <= max; v += step) { grid += '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="g"/>'; ticks += '<text x="' + (P.l - 8) + '" y="' + (y(v) + 4) + '" class="ax" text-anchor="end">' + num(v) + "</text>"; }
    var every = Math.ceil(n / (W < 520 ? 3 : 6)), xl = "";
    data.forEach(function (d, i) { if (i % every === 0 || i === n - 1) xl += '<text x="' + x(i) + '" y="' + (H - 6) + '" class="ax" text-anchor="middle">' + esc(new Date(d.day + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })) + "</text>"; });
    var last = data[n - 1];
    var la = y(last.visitors), lb = y(last.views); if (Math.abs(la - lb) < 14) { if (la > lb) la = lb + 14; else lb = la + 14; }
    el.innerHTML = '<svg viewBox="0 0 ' + W + " " + H + '" width="100%" height="' + H + '" role="img" aria-label="Visitors and page views per day">' + grid + ticks + xl +
      '<path d="' + path("views") + '" class="ln ln-b"/><path d="' + path("visitors") + '" class="ln ln-a"/>' +
      '<circle cx="' + x(n - 1) + '" cy="' + y(last.views) + '" r="4" class="pt-b"/><circle cx="' + x(n - 1) + '" cy="' + y(last.visitors) + '" r="4" class="pt-a"/>' +
      '<text x="' + (x(n - 1) + 10) + '" y="' + (la + 4) + '" class="dl">Visitors</text><text x="' + (x(n - 1) + 10) + '" y="' + (lb + 4) + '" class="dl">Views</text>' +
      '<line class="xh" y1="' + P.t + '" y2="' + (H - P.b) + '" hidden/><circle class="hv hv-a" r="5" hidden/><circle class="hv hv-b" r="5" hidden/>' +
      '<rect x="' + P.l + '" y="0" width="' + (W - P.l - P.r) + '" height="' + H + '" fill="transparent" class="hit"/></svg>';
    var svg = $("svg", el), tip = $("#tip"), xh = $(".xh", svg), ha = $(".hv-a", svg), hb = $(".hv-b", svg);
    function show(evt) {
      var r = svg.getBoundingClientRect(), px = (evt.clientX - r.left) * (W / r.width);
      var i = Math.max(0, Math.min(n - 1, Math.round((px - P.l) / ((W - P.l - P.r) / Math.max(1, n - 1))))), d = data[i];
      [xh, ha, hb].forEach(function (e) { e.removeAttribute("hidden"); });
      xh.setAttribute("x1", x(i)); xh.setAttribute("x2", x(i));
      ha.setAttribute("cx", x(i)); ha.setAttribute("cy", y(d.visitors)); hb.setAttribute("cx", x(i)); hb.setAttribute("cy", y(d.views));
      tip.innerHTML = "<strong>" + esc(date(d.day)) + '</strong><span class="lg lg-a">Visitors ' + num(d.visitors) + '</span><span class="lg lg-b">Page views ' + num(d.views) + "</span><span>Downloads " + num(d.downloads) + "</span>";
      tip.hidden = false;
      var tx = r.left + x(i) * (r.width / W) + 14; if (tx + 190 > window.innerWidth) tx -= 210;
      tip.style.left = tx + "px"; tip.style.top = (r.top + window.scrollY + 20) + "px";
    }
    function hide() { tip.hidden = true; [xh, ha, hb].forEach(function (e) { e.setAttribute("hidden", ""); }); }
    var hit = $(".hit", svg);
    hit.addEventListener("mousemove", show); hit.addEventListener("mouseleave", hide);
    hit.addEventListener("touchstart", function (e) { show(e.touches[0]); }, { passive: true });
  }
  function niceStep(v) { var p = Math.pow(10, Math.floor(Math.log10(Math.max(v, 1)))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; }
  window.addEventListener("resize", function () { if (!$('[data-v="dashboard"]').hidden && lineChart.last) lineChart(lineChart.el, lineChart.last); });
  var _lc = lineChart; lineChart = function (el, data) { lineChart.el = el; lineChart.last = data; _lc(el, data); };

  /* ---------------- apps ---------------- */
  function loadApps() {
    $("#apps-list").innerHTML = '<tr><td colspan="7" class="muted">Loading apps…</td></tr>';
    api("GET", "/api/admin/projects").then(function (r) { apps = r.projects; renderApps(); }, function (e) { toast(e.message, true); });
  }
  var REPO = { ok: ["ok", "Connected"], no_releases: ["warn", "No releases yet"], not_found: ["bad", "Repo not found"], unreachable: ["warn", "Can't reach GitHub"], none: ["muted", "Not linked"] };
  function renderApps() {
    if (!apps.length) { $("#apps-list").innerHTML = '<tr><td colspan="7" class="muted">No apps yet. Add your first one.</td></tr>'; return; }
    $("#apps-list").innerHTML = apps.map(function (a) {
      var rs = REPO[a.repoStatus] || REPO.none;
      return "<tr>" +
        '<td><div class="app-cell">' + (a.icon ? '<img src="' + esc(img(a.icon)) + '" alt="">' : '<span class="ph">' + esc(a.name.replace(/^NODE[- ]?/, "").charAt(0)) + "</span>") +
        "<span><strong>" + esc(a.name) + "</strong><small>" + esc(a.platforms.map(function (p) { return PLAT[p]; }).join(", ")) + "</small></span></div></td>" +
        "<td>" + esc(CAT[a.category]) + "<small class=sub>" + esc(STATUS[a.status]) + "</small></td>" +
        "<td>" + (a.version ? "v" + esc(a.version) : '<span class="muted">–</span>') + "<small class=sub>" + esc(date(a.date)) + "</small></td>" +
        "<td class=num>" + num(a.downloads) + "</td>" +
        '<td><span class="badge ' + rs[0] + '">' + rs[1] + "</span></td>" +
        "<td>" + (a.published ? '<span class="badge ok">Visible</span>' : '<span class="badge muted">Hidden</span>') + (a.featured ? ' <span class="badge feat">Featured</span>' : "") + "</td>" +
        '<td class="right"><button class="btn sm" data-edit="' + esc(a.slug) + '">Edit</button></td></tr>';
    }).join("");
    $$("[data-edit]").forEach(function (b) { b.addEventListener("click", function () { openEditor(apps.filter(function (a) { return a.slug === b.getAttribute("data-edit"); })[0]); }); });
  }
  $("#add-app").addEventListener("click", function () { openEditor(null); });

  /* ---------------- editor ---------------- */
  var form = $("#app-form"), icon = "", shots = [], slugTouched = false;
  function openEditor(a) {
    editing = a; form.reset(); formErr(form, ""); $("#repo-result").hidden = true;
    var p = a ? a.raw : { category: "software", status: "released", platforms: [], price: "Free", features: [], requirements: [], screenshots: [] };
    $("#edit-title").textContent = a ? "Edit " + p.name : "Add app";
    form.name.value = p.name || ""; form.slug.value = a ? a.slug : ""; form.slug.readOnly = !!a; slugTouched = !!a;
    form.category.value = p.category; form.status.value = p.status || "released";
    form.tagline.value = p.tagline || ""; form.description.value = p.description || "";
    form.repo.value = p.repo || ""; form.download_url.value = p.download_url || "";
    form.manual_version.value = p.manual_version || ""; form.manual_date.value = p.manual_date || "";
    $$('input[name="platforms"]', form).forEach(function (c) { c.checked = (p.platforms || []).indexOf(c.value) > -1; });
    form.features.value = (p.features || []).join("\n"); form.requirements.value = (p.requirements || []).join("\n");
    form.install.value = p.install || ""; form.site.value = p.site || "";
    form.published.checked = a ? a.published : true; form.featured.checked = !!p.featured;
    form.price.value = p.price || "Free"; form.base_downloads.value = p.base_downloads || 0;
    $(".more", form).open = !!(p.download_url || (!p.repo && p.manual_version));
    icon = p.icon || ""; shots = (p.screenshots || []).slice(); drawImages();
    $("#delete-app").hidden = !a || me.role !== "owner";
    $("#slug-preview").textContent = form.slug.value || "…";
    go("edit");
  }
  form.name.addEventListener("input", function () {
    if (slugTouched) return;
    form.slug.value = form.name.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
    $("#slug-preview").textContent = form.slug.value || "…";
  });
  form.slug.addEventListener("input", function () { slugTouched = true; $("#slug-preview").textContent = form.slug.value || "…"; });

  $("#check-repo").addEventListener("click", function () {
    var b = this, box = $("#repo-result"), repo = form.repo.value.trim();
    if (!repo) { box.hidden = false; box.className = "repo-result bad"; box.textContent = "Paste a GitHub repo first, like nodedevfivem/NODE-TV."; return; }
    busy(b, true);
    api("GET", "/api/admin/repo-check?repo=" + encodeURIComponent(repo)).then(function (r) {
      box.hidden = false;
      if (!r.ok) { box.className = "repo-result bad"; box.textContent = r.error; return; }
      form.repo.value = r.repo;
      if (!r.release) { box.className = "repo-result warn"; box.textContent = "Repo found, but it has no releases yet. Publish a release on GitHub and the site will pick it up."; return; }
      if (r.platforms.length) $$('input[name="platforms"]', form).forEach(function (c) { if (form.category.value !== "fivem" || c.value !== "fivem") c.checked = r.platforms.indexOf(c.value) > -1 || (c.value === "fivem" && c.checked); });
      box.className = "repo-result ok";
      box.innerHTML = "<strong>Found " + esc(r.release.tag) + "</strong>, published " + esc(date(r.release.date)) + "." +
        (r.platforms.length ? " Platforms detected: " + esc(r.platforms.map(function (p) { return PLAT[p]; }).join(", ")) + "." : " No app file type detected, so pick platforms yourself.") +
        '<ul class="files">' + r.release.assets.map(function (f) { return "<li>" + esc(f.name) + " <span>" + (f.size / 1048576).toFixed(1) + " MB" + (f.platform ? ", " + esc(PLAT[f.platform]) : "") + "</span></li>"; }).join("") + "</ul>";
    }, function (e) { box.hidden = false; box.className = "repo-result bad"; box.textContent = e.message; }).then(function () { busy(b, false); });
  });

  /* images */
  function shrink(file, maxSide) {
    return new Promise(function (res, rej) {
      if (!/^image\//.test(file.type)) return rej(new Error("That file isn't an image."));
      if (file.type === "image/gif") {
        if (file.size > 1.5 * 1048576) return rej(new Error("GIFs must be 1.5 MB or smaller."));
        var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = function () { rej(new Error("Couldn't read the file.")); }; return fr.readAsDataURL(file);
      }
      var im = new Image(), u = URL.createObjectURL(file);
      im.onload = function () {
        var s = Math.min(1, maxSide / Math.max(im.width, im.height)), c = document.createElement("canvas");
        c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        var q = 0.88, out = c.toDataURL("image/webp", q);
        while (out.length * 0.75 > 1.4 * 1048576 && q > 0.4) { q -= 0.12; out = c.toDataURL("image/webp", q); }
        res(out);
      };
      im.onerror = function () { rej(new Error("Couldn't open that image.")); };
      im.src = u;
    });
  }
  function upload(file, maxSide) { return shrink(file, maxSide).then(function (data) { return api("POST", "/api/admin/images", { data: data }); }).then(function (r) { return r.url; }); }
  $("#icon-file").addEventListener("change", function () {
    var f = this.files[0]; this.value = ""; if (!f) return;
    $("#icon-drop").classList.add("busy");
    upload(f, 512).then(function (u) { icon = u; drawImages(); }, function (e) { toast(e.message, true); }).then(function () { $("#icon-drop").classList.remove("busy"); });
  });
  $("#icon-clear").addEventListener("click", function () { icon = ""; drawImages(); });
  $("#shot-file").addEventListener("change", function () {
    var files = Array.prototype.slice.call(this.files, 0, 12 - shots.length); this.value = "";
    if (!files.length) return toast("You can add up to 12 screenshots.", true);
    toast("Uploading " + files.length + (files.length === 1 ? " screenshot…" : " screenshots…"));
    files.reduce(function (pr, f) { return pr.then(function () { return upload(f, 1600).then(function (u) { shots.push(u); drawImages(); }); }); }, Promise.resolve())
      .then(function () { toast("Screenshots uploaded. Save the app to keep them."); }, function (e) { toast(e.message, true); });
  });
  function drawImages() {
    var p = $("#icon-preview"); p.hidden = !icon; if (icon) p.src = img(icon);
    $("#icon-drop span").hidden = !!icon;
    var box = $("#shots");
    box.innerHTML = shots.length ? shots.map(function (s, i) { return '<figure draggable="true" data-i="' + i + '"><img src="' + esc(img(s)) + '" alt="Screenshot ' + (i + 1) + '"><button type="button" aria-label="Remove screenshot ' + (i + 1) + '" data-rm="' + i + '">×</button></figure>'; }).join("") : '<p class="muted small">No screenshots yet.</p>';
    $$("[data-rm]", box).forEach(function (b) { b.addEventListener("click", function () { shots.splice(+b.getAttribute("data-rm"), 1); drawImages(); }); });
    var from = null;
    $$("figure", box).forEach(function (f) {
      f.addEventListener("dragstart", function () { from = +f.getAttribute("data-i"); f.classList.add("drag"); });
      f.addEventListener("dragend", function () { f.classList.remove("drag"); });
      f.addEventListener("dragover", function (e) { e.preventDefault(); });
      f.addEventListener("drop", function (e) { e.preventDefault(); var to = +f.getAttribute("data-i"); if (from === null || from === to) return; var it = shots.splice(from, 1)[0]; shots.splice(to, 0, it); drawImages(); });
    });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault(); formErr(form, "");
    var data = {
      slug: form.slug.value.trim(), name: form.name.value, category: form.category.value, status: form.status.value,
      tagline: form.tagline.value, description: form.description.value, repo: form.repo.value.trim(), download_url: form.download_url.value.trim(),
      manual_version: form.manual_version.value, manual_date: form.manual_date.value,
      platforms: $$('input[name="platforms"]:checked', form).map(function (c) { return c.value; }),
      features: form.features.value, requirements: form.requirements.value, install: form.install.value, site: form.site.value.trim(),
      icon: icon, screenshots: shots, published: form.published.checked, featured: form.featured.checked, price: form.price.value, base_downloads: form.base_downloads.value
    };
    if (!data.name.trim()) return formErr(form, "Give the app a name.");
    if (!data.platforms.length) return formErr(form, "Pick at least one platform, or use Check repo to detect them.");
    var b = $("#save-app"); busy(b, true);
    (editing ? api("PUT", "/api/admin/projects/" + editing.slug, data) : api("POST", "/api/admin/projects", data))
      .then(function () { toast(editing ? "Saved " + data.name + "." : "Added " + data.name + ". It's on the site now" + (data.published ? "." : " but hidden.")); go("apps"); }, function (err) { formErr(form, err.message); })
      .then(function () { busy(b, false); });
  });
  $("#delete-app").addEventListener("click", function () {
    if (!editing) return;
    if (!window.confirm("Delete " + editing.name + " from the website? Its download stats stay, but the app page is removed. This can't be undone.")) return;
    api("DELETE", "/api/admin/projects/" + editing.slug).then(function () { toast("Deleted " + editing.name + "."); go("apps"); }, function (e) { formErr(form, e.message); });
  });

  /* ---------------- accounts ---------------- */
  function loadUsers() {
    api("GET", "/api/admin/users").then(function (r) {
      $("#users").innerHTML = r.users.map(function (u) {
        return "<tr><td><strong>" + esc(u.username) + "</strong></td><td>" + (u.role === "owner" ? '<span class="badge feat">Owner</span>' : '<span class="badge">Admin</span>') + "</td><td>" + esc(ago(u.last_login)) + '</td><td class="right">' +
          (u.role === "owner" ? "" : '<button class="btn sm" data-reset="' + u.id + '" data-name="' + esc(u.username) + '">Reset password</button> <button class="btn sm danger" data-del="' + u.id + '" data-name="' + esc(u.username) + '">Remove</button>') + "</td></tr>";
      }).join("");
      $$("[data-reset]").forEach(function (b) { b.addEventListener("click", function () {
        var pw = window.prompt("New password for " + b.getAttribute("data-name") + " (at least 10 characters). They'll be signed out everywhere.");
        if (!pw) return;
        api("PUT", "/api/admin/users/" + b.getAttribute("data-reset"), { password: pw }).then(function () { toast("Password reset for " + b.getAttribute("data-name") + "."); }, function (e) { toast(e.message, true); });
      }); });
      $$("[data-del]").forEach(function (b) { b.addEventListener("click", function () {
        if (!window.confirm("Remove " + b.getAttribute("data-name") + "? They'll lose access to the admin panel right away.")) return;
        api("DELETE", "/api/admin/users/" + b.getAttribute("data-del")).then(function () { toast("Removed " + b.getAttribute("data-name") + "."); loadUsers(); }, function (e) { toast(e.message, true); });
      }); });
    }, function (e) { toast(e.message, true); });
  }
  $("#user-form").addEventListener("submit", function (e) {
    e.preventDefault(); var f = e.target, b = $("button[type=submit]", f); formErr(f, ""); busy(b, true);
    api("POST", "/api/admin/users", { username: f.username.value, password: f.password.value })
      .then(function () { toast("Added " + f.username.value + " as an admin."); f.reset(); loadUsers(); }, function (err) { formErr(f, err.message); })
      .then(function () { busy(b, false); });
  });
  $("#pw-form").addEventListener("submit", function (e) {
    e.preventDefault(); var f = e.target, b = $("button[type=submit]", f); formErr(f, "");
    if (f.next.value !== f.confirm.value) return formErr(f, "The new passwords don't match.");
    busy(b, true);
    api("POST", "/api/me/password", { current: f.current.value, next: f.next.value })
      .then(function (r) { token = r.token; save("nd-token", r.token); f.reset(); toast("Password changed. Other devices were signed out."); }, function (err) { formErr(f, err.message); })
      .then(function () { busy(b, false); });
  });

  /* ---------------- start ---------------- */
  if (!API) { showAuth("noapi"); return; }
  token = load("nd-token");
  if (token) api("GET", "/api/me").then(function (r) { signedIn(token, r.user); }, function () { signedOut(); });
  else signedOut();
})();
