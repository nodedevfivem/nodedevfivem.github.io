/* Transferee by NODE Development
 * Peer-to-peer file transfer with limited-use QR codes.
 * Files travel directly between browsers over WebRTC (PeerJS for the handshake).
 * Nothing is uploaded to any server.
 */
(function () {
  "use strict";

  // ---------- constants ----------
  var BASE = location.origin + location.pathname.replace(/index\.html$/, "");
  var PREFIX = "nodetf-";            // peer id namespace on the PeerJS server
  var READ_BLOCK = 1024 * 1024;      // read files 1 MB at a time
  var CHUNK = 64 * 1024;             // send 64 KB messages (safe in every browser)
  var HIGH_WATER = 4 * 1024 * 1024;  // pause sending when 4 MB is waiting
  var BIG_FILE = 500 * 1024 * 1024;  // suggest "save to folder" above this
  var JOIN_TIMEOUT = 35000;          // relayed connections can take a little longer
  var WINDOW = 64 * 1024 * 1024;     // max bytes in flight before the receiver confirms it saved them
  var ACK_EVERY = 8 * 1024 * 1024;   // receiver confirms every 8 MB written
  var BLOB_LIMIT = 1.5 * 1024 * 1024 * 1024; // above this, files must stream to disk (folder or app)
  // Relay (TURN) credentials come from our Cloudflare Worker; without it we fall back to direct only.
  var ICE_URL = "https://transferee-turn.nodedevelopmentfivem.workers.dev/ice";
  var HISTORY_KEY = "transferee-history";
  var PEER_OPTS = {
    debug: 1,
    config: {
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
        { urls: "stun:stun.cloudflare.com:3478" }
      ]
    }
  };

  var NATIVE = window.TransfereeAndroid || null; // present inside the Android app
  var $app = document.getElementById("app");
  var cleanup = null;     // teardown for the current view
  var lastShare = null;   // files + settings, for "Share again"

  // ---------- small helpers ----------
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtBytes(n) {
    if (!n) return "0 B";
    var u = ["B", "KB", "MB", "GB", "TB"], i = Math.min(Math.floor(Math.log(n) / Math.log(1024)), u.length - 1);
    return (n / Math.pow(1024, i)).toFixed(i ? 1 : 0) + " " + u[i];
  }
  function fmtTime(sec) {
    sec = Math.max(0, Math.round(sec));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(s).padStart(2, "0");
  }
  function code6() {
    var a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return String(a[0] % 1000000).padStart(6, "0");
  }
  function deviceName() {
    var ua = navigator.userAgent;
    if (/Android/i.test(ua)) return /Mobile/i.test(ua) ? "Android phone" : "Android tablet";
    if (/iPhone/i.test(ua)) return "iPhone";
    if (/iPad/i.test(ua)) return "iPad";
    if (/Windows/i.test(ua)) return "Windows PC";
    if (/Macintosh/i.test(ua)) return "Mac";
    if (/Linux/i.test(ua)) return "Linux PC";
    return "Device";
  }
  function safeName(path) { return String(path).replace(/[\\/]+/g, "_").replace(/[<>:"|?*\x00-\x1f]/g, "_") || "file"; }
  function fileLabel(f) { return f.webkitRelativePath || f.name; }
  function totalSize(list) { return list.reduce(function (a, f) { return a + (f.size || 0); }, 0); }
  function el(html) { var d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstChild; }
  function q(sel, root) { return (root || document).querySelector(sel); }
  function sendCtl(conn, obj) {
    try { if (conn.dataChannel && conn.dataChannel.readyState === "open") conn.dataChannel.send(JSON.stringify(obj)); } catch (e) { /* closed */ }
  }

  var ICON = {
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>',
    check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>'
  };

  // ---------- history (kept on this device only) ----------
  function loadHistory() {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; } catch (e) { return []; }
  }
  function addHistory(entry) {
    try {
      var h = loadHistory();
      h.unshift(Object.assign({ t: Date.now() }, entry));
      localStorage.setItem(HISTORY_KEY, JSON.stringify(h.slice(0, 100)));
    } catch (e) { /* storage full or blocked */ }
  }

  // ---------- screen wake lock (keeps the sender's phone awake) ----------
  function keepAwake() {
    var lock = null, dead = false;
    function get() {
      if (!("wakeLock" in navigator) || dead) return;
      navigator.wakeLock.request("screen").then(function (l) { lock = l; }).catch(function () {});
    }
    function vis() { if (document.visibilityState === "visible") get(); }
    get();
    if (NATIVE) NATIVE.keepAwake(true);
    document.addEventListener("visibilitychange", vis);
    return function () {
      dead = true;
      if (NATIVE) NATIVE.keepAwake(false);
      document.removeEventListener("visibilitychange", vis);
      if (lock) lock.release().catch(function () {});
    };
  }

  // ---------- QR ----------
  function qrSvg(text) {
    var qr = qrcode(0, "M");
    qr.addData(text);
    qr.make();
    return qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true, alt: "QR code" });
  }

  // ---------- view switching ----------
  function show(html) {
    if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
    $app.innerHTML = html;
    window.scrollTo(0, 0);
  }
  function route() {
    var m = location.hash.match(/^#c=(\d{6})$/);
    if (m) viewJoin(m[1]);
    else if (location.hash === "#check") viewCheck();
    else viewHome();
  }
  window.addEventListener("hashchange", route);
  q("#home-link").addEventListener("click", function (e) {
    e.preventDefault();
    if (location.hash) history.pushState(null, "", BASE); // drop the code
    viewHome();
  });

  // ---------- connection settings: STUN + Cloudflare TURN relay ----------
  var icePromise = null;
  function getPeerOpts() {
    if (!icePromise) {
      icePromise = new Promise(function (resolve) {
        var done = false;
        function fin(extra) {
          if (done) return; done = true;
          var servers = PEER_OPTS.config.iceServers.slice();
          if (extra && extra.length) servers = servers.concat(extra);
          resolve({ debug: 1, config: { iceServers: servers } });
        }
        setTimeout(function () { fin(null); }, 5000);
        try {
          var cached = JSON.parse(sessionStorage.getItem("tf-ice") || "null");
          if (cached && cached.exp > Date.now()) { fin(cached.servers); return; }
        } catch (e) {}
        fetch(ICE_URL, { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
          var list = j && j.iceServers ? (Array.isArray(j.iceServers) ? j.iceServers : [j.iceServers]) : null;
          if (list && list.length) {
            // port 53 relays are often blocked in browsers; drop them
            list = list.map(function (x) {
              var urls = [].concat(x.urls || []).filter(function (u) { return !/:53(\?|$)/.test(u); });
              return { urls: urls, username: x.username, credential: x.credential };
            }).filter(function (x) { return x.urls.length; });
            try { sessionStorage.setItem("tf-ice", JSON.stringify({ servers: list, exp: Date.now() + 6 * 3600 * 1000 })); } catch (e) {}
            fin(list);
          } else fin(null);
        }).catch(function () { fin(null); });
      });
    }
    return icePromise;
  }
  function hasRelay(opts) {
    return opts.config.iceServers.some(function (x) { return [].concat(x.urls).some(function (u) { return /^turns?:/.test(u); }); });
  }

  // ---------- host a peer with a fresh 6-digit code ----------
  function hostPeer(tries) {
    tries = tries || 0;
    return getPeerOpts().then(function (opts) {
      return new Promise(function (resolve, reject) {
        var code = code6();
        var peer = new Peer(PREFIX + code, opts);
        var settled = false;
        peer.on("open", function () { settled = true; resolve({ peer: peer, code: code }); });
        peer.on("error", function (err) {
          if (settled) return;
          settled = true;
          peer.destroy();
          if (err.type === "unavailable-id" && tries < 5) hostPeer(tries + 1).then(resolve, reject);
          else reject(err);
        });
      });
    });
  }
  function peerErrorText(err) {
    var t = err && err.type;
    if (t === "peer-unavailable") return "That code isn't active. It may have expired, been used up, or the sender closed the page.";
    if (t === "browser-incompatible") return "This browser can't do direct transfers. Try Chrome or Edge.";
    if (t === "network" || t === "server-error" || t === "socket-error" || t === "socket-closed")
      return "Can't reach the connection server. Check your internet and try again.";
    return "Something went wrong" + (t ? " (" + t + ")" : "") + ". Please try again.";
  }

  // ---------- sending files over a connection ----------
  function waitDrain(dc) {
    return new Promise(function (resolve) {
      var done = false;
      function fin() { if (done) return; done = true; dc.removeEventListener("bufferedamountlow", fin); clearInterval(t); resolve(); }
      dc.addEventListener("bufferedamountlow", fin);
      var t = setInterval(function () { if (dc.readyState !== "open" || dc.bufferedAmount < HIGH_WATER / 2) fin(); }, 100);
    });
  }
  // files: array of File, idx: which ones, onProgress(sentBytes, currentName)
  // flow: optional {acked: bytes} updated by the receiver's "ack" messages. When present,
  // we never run more than WINDOW bytes ahead of what the receiver has saved, so a slow disk
  // or slow relay never piles gigabytes up in memory.
  async function sendFiles(conn, files, idx, onProgress, flow) {
    var dc = conn.dataChannel;
    dc.bufferedAmountLowThreshold = HIGH_WATER / 4;
    var sent = 0;
    for (var k = 0; k < idx.length; k++) {
      var f = files[idx[k]];
      var name = fileLabel(f);
      sendCtl(conn, { t: "file", i: idx[k], name: name, size: f.size, type: f.type || "" });
      var off = 0;
      while (off < f.size) {
        while (flow && sent - flow.acked > WINDOW) {
          if (dc.readyState !== "open") throw new Error("closed");
          await new Promise(function (r) { setTimeout(r, 40); });
        }
        var block = await f.slice(off, off + READ_BLOCK).arrayBuffer();
        for (var p = 0; p < block.byteLength; p += CHUNK) {
          if (dc.readyState !== "open") throw new Error("closed");
          if (dc.bufferedAmount > HIGH_WATER) await waitDrain(dc);
          if (dc.readyState !== "open") throw new Error("closed");
          dc.send(block.slice(p, p + CHUNK));
        }
        off += block.byteLength;
        sent += block.byteLength;
        onProgress(sent, name);
      }
      sendCtl(conn, { t: "eof", i: idx[k] });
    }
    sendCtl(conn, { t: "done" });
  }

  // ---------- receiving files over a connection ----------
  // opts.dir: FileSystemDirectoryHandle to stream straight to disk (Chrome/Edge on PC)
  // opts.native: save through the Android app into Download/Transferee
  // opts.onAck(bytes): called as data is safely written, for sender flow control
  function makeReceiver(opts) {
    var cur = null, received = 0, saved = 0, lastAck = 0, results = [], pending = [];
    function persisted(n) {
      saved += n;
      if (opts.onAck && saved - lastAck >= ACK_EVERY) { lastAck = saved; opts.onAck(saved); }
    }
    function start(meta) {
      cur = { meta: meta, got: 0, chunks: [], pend: [], pendBytes: 0, writer: null, chain: Promise.resolve() };
      if (opts.native && NATIVE) {
        var nid = NATIVE.openFile(safeName(meta.name), meta.type || "");
        if (nid > 0) cur.nid = nid;
      } else if (opts.dir) {
        var c = cur;
        c.disk = true;
        c.chain = opts.dir.getFileHandle(safeName(meta.name), { create: true })
          .then(function (h) { return h.createWritable(); })
          .then(function (w) { c.writer = w; })
          .catch(function () { c.failed = true; });
      }
    }
    function data(buf) {
      if (!cur) return;
      var c = cur;
      c.got += buf.byteLength;
      received += buf.byteLength;
      if (c.nid || c.disk) {
        c.pend.push(buf); c.pendBytes += buf.byteLength;
        if (c.pendBytes >= READ_BLOCK) flush(c);
      } else {
        c.chunks.push(buf);
        persisted(buf.byteLength);
      }
      opts.onProgress(received, c.meta.name);
    }
    // write in 1 MB pieces (far faster than thousands of tiny writes)
    function flush(c) {
      var parts = c.pend, n = c.pendBytes;
      c.pend = []; c.pendBytes = 0;
      if (!parts.length) return;
      var blob = new Blob(parts);
      if (c.nid) {
        c.chain = c.chain.then(function () { return toBase64(blob); })
          .then(function (b64) { if (!NATIVE.write(c.nid, b64)) c.failed = true; persisted(n); });
      } else {
        c.chain = c.chain.then(function () {
          if (!c.writer || c.failed) { c.failed = true; return; }
          return c.writer.write(blob);
        }).then(function () { persisted(n); }, function () { c.failed = true; persisted(n); });
      }
    }
    function end() {
      if (!cur) return;
      var c = cur; cur = null;
      flush(c);
      var job = c.chain.then(function () {
        var r = { name: c.meta.name, size: c.meta.size, got: c.got, ok: c.got === c.meta.size && !c.failed };
        if (c.nid) {
          var closed = NATIVE.closeFile(c.nid);
          r.ok = r.ok && closed;
          r.savedToFolder = true; r.nativeId = c.nid;
          return r;
        }
        if (c.disk) {
          if (!c.writer) { r.ok = false; return r; }
          return c.writer.close().then(function () { r.savedToFolder = true; return r; }, function () { r.ok = false; return r; });
        }
        r.blob = new Blob(c.chunks, { type: c.meta.type || "application/octet-stream" });
        c.chunks = null;
        return r;
      }).then(function (r) { results.push(r); return r; });
      pending.push(job);
    }
    return {
      onMessage: function (msg) {
        if (msg.t === "file") start(msg);
        else if (msg.t === "eof") end();
      },
      onData: data,
      finish: function () { return Promise.all(pending).then(function () { return results; }); },
      abort: function () {
        if (cur && cur.writer) cur.writer.abort().catch(function () {});
        if (cur && cur.nid) NATIVE.abortFile(cur.nid);
        cur = null;
      }
    };
  }

  function toBase64(blob) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { var u = fr.result; resolve(u.slice(u.indexOf(",") + 1)); };
      fr.onerror = reject;
      fr.readAsDataURL(blob);
    });
  }

  // hook a PeerJS connection: JSON text = control message, binary = file data
  function wire(conn, onCtl, onBin) {
    conn.on("data", function (d) {
      if (typeof d === "string") {
        var msg; try { msg = JSON.parse(d); } catch (e) { return; }
        onCtl(msg);
      } else if (d instanceof ArrayBuffer) {
        onBin(d);
      } else if (d && d.buffer instanceof ArrayBuffer) {
        onBin(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength));
      }
    });
    conn.on("open", function () { if (conn.dataChannel) conn.dataChannel.binaryType = "arraybuffer"; });
  }

  // render a list of received results with Save buttons; auto-start downloads
  function resultsHtml(results) {
    return '<ul class="files">' + results.map(function (r, i) {
      var right = r.nativeId && r.ok ? '<button class="btn" type="button" data-open="' + r.nativeId + '">Open</button>'
        : r.savedToFolder ? '<span class="badge ok">' + ICON.check + "Saved</span>"
        : r.ok ? '<a class="btn" data-save="' + i + '" href="#">Save</a>'
        : '<span class="badge red">Incomplete</span>';
      return '<li><span class="name">' + esc(r.name) + '</span><span class="size">' + fmtBytes(r.size) + "</span>" + right + "</li>";
    }).join("") + "</ul>";
  }
  function bindSaves(root, results, autoStart) {
    var urls = [];
    Array.prototype.forEach.call(root.querySelectorAll("[data-open]"), function (b) {
      b.onclick = function () { NATIVE.openSaved(+b.dataset.open); };
    });
    results.forEach(function (r, i) {
      if (!r.blob) return;
      var a = q('[data-save="' + i + '"]', root);
      if (!a) return;
      var url = URL.createObjectURL(r.blob);
      urls.push(url);
      a.href = url;
      a.download = safeName(r.name);
    });
    if (autoStart) {
      var links = root.querySelectorAll("[data-save]");
      Array.prototype.forEach.call(links, function (a, k) { setTimeout(function () { a.click(); }, 300 + k * 700); });
    }
    return function () { urls.forEach(function (u) { URL.revokeObjectURL(u); }); };
  }

  function canPickFolder() { return typeof window.showDirectoryPicker === "function"; }

  // ======================================================================
  // HOME
  // ======================================================================
  function viewHome() {
    show(
      '<section class="home">' +
        '<div class="hero"><img src="img/logo-circle.png" alt="Transferee logo" width="110" height="110">' +
          "<h1>Send files with a QR code</h1>" +
          '<p class="lead">PC to phone or phone to PC. The QR code is destroyed once it\'s used.</p></div>' +
        (NATIVE ? '<button class="btn primary block scan-btn" id="scan" type="button">' +
          '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 12h8"/></svg>Scan QR code</button>' : "") +
        '<div class="big-actions">' +
          '<button class="big' + (NATIVE ? "" : " primary") + '" id="go-send" type="button">' + ICON.up + "<strong>Send files</strong><span>Make a QR for files here</span></button>" +
          '<button class="big" id="go-recv" type="button">' + ICON.down + "<strong>Receive files</strong><span>Let another device send here</span></button>" +
        "</div>" +
        '<form class="card stack" id="join-form" style="gap:10px">' +
          '<label class="field" for="join-code">Have a 6-digit code?</label>' +
          '<div class="code-join"><input id="join-code" class="code-input" type="tel" inputmode="numeric" maxlength="6" pattern="\\d{6}" placeholder="000000" autocomplete="off" required>' +
          '<button class="btn primary" type="submit">Connect</button></div>' +
        "</form>" +
      "</section>"
    );
    q("#go-send").onclick = function () { viewSendSetup(); };
    q("#go-recv").onclick = function () { viewInbox(); };
    if (NATIVE) q("#scan").onclick = function () {
      try { NATIVE.scanQr(); } catch (e) { alert("The scanner couldn't start. Please update the Transferee app."); }
    };
    q("#join-form").onsubmit = function (e) {
      e.preventDefault();
      var c = q("#join-code").value.replace(/\D/g, "");
      if (c.length === 6) location.hash = "#c=" + c;
    };
  }

  // ---------- menu drawer (☰) with transfer history ----------
  var drawer = q("#drawer"), scrim = q("#scrim"), menuBtn = q("#menu-btn"), drawerOpen = false;
  function renderHistory() {
    var hist = loadHistory(), box = q("#drawer-history");
    q("#clear-hist").hidden = !hist.length;
    box.innerHTML = hist.length ? '<ul class="history">' + hist.slice(0, 50).map(function (h) {
      var d = new Date(h.t);
      return '<li><span class="dir' + (h.dir === "in" ? " in" : "") + '">' + (h.dir === "in" ? ICON.down : ICON.up) + "</span>" +
        '<div class="what"><div><b>' + (h.dir === "in" ? "From " : "To ") + esc(h.peer || "device") + "</b></div>" +
        '<div class="muted small">' + esc((h.files || []).slice(0, 3).join(", ")) + ((h.files || []).length > 3 ? " +" + (h.files.length - 3) + " more" : "") + " · " + fmtBytes(h.bytes) + "</div>" +
        '<div class="muted small">' + d.toLocaleDateString() + " " + d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) + "</div></div></li>";
    }).join("") + "</ul>" : '<p class="muted small" style="margin:0">No transfers yet. Finished transfers show up here (saved on this device only).</p>';
  }
  function openDrawer() {
    if (drawerOpen) return;
    drawerOpen = true;
    renderHistory();
    drawer.hidden = false; scrim.hidden = false;
    menuBtn.setAttribute("aria-expanded", "true");
    history.pushState({ drawer: 1 }, "", location.href); // so the phone's back button closes it
    q("#drawer-close").focus();
  }
  function closeDrawer(fromPop) {
    if (!drawerOpen) return;
    drawerOpen = false;
    drawer.hidden = true; scrim.hidden = true;
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.focus();
    if (!fromPop && history.state && history.state.drawer) history.back();
  }
  menuBtn.onclick = function () { drawerOpen ? closeDrawer() : openDrawer(); };
  scrim.onclick = function () { closeDrawer(); };
  q("#drawer-close").onclick = function () { closeDrawer(); };
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && drawerOpen) closeDrawer(); });
  window.addEventListener("popstate", function () { if (drawerOpen) closeDrawer(true); });
  q("#clear-hist").onclick = function () { localStorage.removeItem(HISTORY_KEY); renderHistory(); };
  if (NATIVE) {
    document.body.classList.add("app");
    try { q("#app-version").textContent = "App version " + NATIVE.version(); } catch (e) {}
  }

  // ======================================================================
  // SEND: choose files + rules
  // ======================================================================
  function viewSendSetup(prefill) {
    var files = prefill ? prefill.files.slice() : [];
    var uses = prefill ? prefill.uses : 1;
    var expiry = prefill ? prefill.expiry : 30;
    show(
      '<section class="stack">' +
        '<div><h1>Send files</h1><p class="lead">Pick what to share, set the rules, then show the QR code.</p></div>' +
        '<div class="drop" id="drop" tabindex="0" role="button" aria-label="Choose files to send">' +
          "<strong>Tap to choose files</strong><div class=\"muted small\">or drag them here</div></div>" +
        '<div class="row"><button class="btn" id="add-files" type="button">Add files</button>' +
          (NATIVE ? "" : '<button class="btn" id="add-folder" type="button">Add folder</button>') +
          '<input type="file" id="in-files" multiple hidden><input type="file" id="in-folder" webkitdirectory multiple hidden></div>' +
        '<div id="file-list"></div>' +
        '<div class="card stack">' +
          '<div class="stack" style="gap:8px"><span class="field" id="uses-l">How many times can this QR be used?</span>' +
            '<div class="chips" role="group" aria-labelledby="uses-l" id="uses">' +
            [1, 3, 5, 8, 10].map(function (n) { return '<button type="button" class="chip" data-n="' + n + '" aria-pressed="' + (n === uses) + '">' + n + "</button>"; }).join("") +
          "</div></div>" +
          '<label class="field" for="expiry">QR code expires after' +
            '<select id="expiry">' +
              [[10, "10 minutes"], [30, "30 minutes"], [60, "1 hour"], [180, "3 hours"], [0, "Never (until I stop)"]].map(function (o) {
                return '<option value="' + o[0] + '"' + (o[0] === expiry ? " selected" : "") + ">" + o[1] + "</option>";
              }).join("") +
            "</select></label>" +
          '<label class="toggle"><input type="checkbox" id="pin-on"' + (prefill && prefill.pin ? " checked" : "") + "> Require a PIN</label>" +
          '<label class="field" for="pin" id="pin-row"' + (prefill && prefill.pin ? "" : " hidden") + ">PIN (4 to 6 digits)" +
            '<input id="pin" type="tel" inputmode="numeric" maxlength="6" class="code-input" value="' + esc(prefill && prefill.pin || "") + '" autocomplete="off"></label>' +
        "</div>" +
        '<p class="notice" id="err" hidden></p>' +
        '<button class="btn primary block" id="create" type="button">Create QR code</button>' +
        '<button class="btn block" id="back" type="button">Back</button>' +
      "</section>"
    );
    var inFiles = q("#in-files"), inFolder = q("#in-folder"), drop = q("#drop");
    function render() {
      var box = q("#file-list");
      if (!files.length) { box.innerHTML = ""; q("#create").disabled = true; return; }
      q("#create").disabled = false;
      box.innerHTML = '<div class="row spread small muted" style="margin-bottom:8px"><span>' + files.length + " file" + (files.length > 1 ? "s" : "") + "</span><span>" + fmtBytes(totalSize(files)) + "</span></div>" +
        '<ul class="files">' + files.map(function (f, i) {
          return '<li><span class="name">' + esc(fileLabel(f)) + '</span><span class="size">' + fmtBytes(f.size) + '</span><button class="x" type="button" data-rm="' + i + '" aria-label="Remove ' + esc(f.name) + '">×</button></li>';
        }).join("") + "</ul>";
      Array.prototype.forEach.call(box.querySelectorAll("[data-rm]"), function (b) {
        b.onclick = function () { files.splice(+b.dataset.rm, 1); render(); };
      });
    }
    function add(list) {
      Array.prototype.forEach.call(list, function (f) {
        if (!files.some(function (g) { return fileLabel(g) === fileLabel(f) && g.size === f.size; })) files.push(f);
      });
      render();
    }
    q("#add-files").onclick = drop.onclick = function () { inFiles.click(); };
    drop.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); inFiles.click(); } };
    if (q("#add-folder")) q("#add-folder").onclick = function () { inFolder.click(); };
    inFiles.onchange = function () { add(inFiles.files); inFiles.value = ""; };
    inFolder.onchange = function () { add(inFolder.files); inFolder.value = ""; };
    drop.ondragover = function (e) { e.preventDefault(); drop.classList.add("over"); };
    drop.ondragleave = function () { drop.classList.remove("over"); };
    drop.ondrop = function (e) { e.preventDefault(); drop.classList.remove("over"); add(e.dataTransfer.files); };
    Array.prototype.forEach.call(document.querySelectorAll("#uses .chip"), function (c) {
      c.onclick = function () {
        uses = +c.dataset.n;
        Array.prototype.forEach.call(document.querySelectorAll("#uses .chip"), function (d) { d.setAttribute("aria-pressed", d === c); });
      };
    });
    q("#pin-on").onchange = function () { q("#pin-row").hidden = !this.checked; if (this.checked) q("#pin").focus(); };
    q("#back").onclick = function () { viewHome(); };
    q("#create").onclick = function () {
      var pin = q("#pin-on").checked ? q("#pin").value.replace(/\D/g, "") : "";
      var err = q("#err");
      if (q("#pin-on").checked && (pin.length < 4 || pin.length > 6)) { err.textContent = "The PIN needs 4 to 6 digits."; err.hidden = false; return; }
      if (!files.length) return;
      lastShare = { files: files, uses: uses, expiry: +q("#expiry").value, pin: pin };
      viewShareLive(lastShare);
    };
    render();
  }

  // ======================================================================
  // SEND: live QR session (this device is the host)
  // ======================================================================
  function viewShareLive(cfg) {
    show('<section class="stack center"><div class="row" style="justify-content:center"><div class="spinner" role="status" aria-label="Creating QR code"></div></div><p class="muted">Creating your QR code…</p></section>');
    var s = {
      files: cfg.files, limit: cfg.uses, used: 0, reserved: 0, pin: cfg.pin, badPins: 0,
      expiresAt: cfg.expiry ? Date.now() + cfg.expiry * 60000 : 0,
      closedForNew: false, dead: false, peers: [], peer: null, code: "", timer: null
    };
    var releaseWake = keepAwake();
    function beforeUnload(e) { if (!s.dead) { e.preventDefault(); e.returnValue = ""; } }
    window.addEventListener("beforeunload", beforeUnload);

    var myCleanup = function () {
      window.removeEventListener("beforeunload", beforeUnload);
      releaseWake();
      clearInterval(s.timer);
      s.dead = true;
      if (s.peer) s.peer.destroy();
    };

    hostPeer().then(function (r) {
      if (s.dead) { r.peer.destroy(); return; } // user left while we were setting up
      s.peer = r.peer; s.code = r.code;
      renderLive();
      s.peer.on("connection", onConn);
      s.peer.on("disconnected", function () { if (!s.dead) s.peer.reconnect(); });
      s.timer = setInterval(tick, 1000);
      tick();
    }).catch(function (err) {
      if (s.dead) return;
      $app.innerHTML = '<section class="stack"><p class="notice">' + esc(peerErrorText(err)) + '</p><button class="btn" id="back" type="button">Back</button></section>';
      q("#back").onclick = function () { viewSendSetup(cfg); };
    });

    // set cleanup after show() so it isn't run immediately
    cleanup = myCleanup;

    function link() { return BASE + "#c=" + s.code; }

    function renderLive() {
      var total = totalSize(s.files);
      $app.innerHTML =
        '<section class="stack">' +
          '<div class="row spread"><h1>Scan to receive</h1><span class="badge red" id="live-badge">● Live</span></div>' +
          '<div class="card qr-wrap">' +
            '<div class="qr" id="qr">' + qrSvg(link()) + "</div>" +
            '<div class="code-big" aria-label="Code ' + s.code.split("").join(" ") + '">' + s.code + "</div>" +
            '<div class="row" style="justify-content:center"><button class="btn" id="copy" type="button">Copy link</button>' +
              (navigator.share || NATIVE ? '<button class="btn" id="share" type="button">Share link</button>' : "") + "</div>" +
            '<div class="stats">' +
              '<div class="stat"><b id="st-used">0/' + s.limit + "</b><span>used</span></div>" +
              '<div class="stat"><b id="st-left">' + s.limit + "</b><span>left</span></div>" +
              '<div class="stat"><b id="st-exp">' + (s.expiresAt ? "…" : "∞") + "</b><span>expires in</span></div>" +
            "</div>" +
            (s.pin ? '<p class="muted small" style="margin:0">PIN protected</p>' : "") +
          "</div>" +
          '<p class="notice" id="keep-open">Keep this page open until everyone has their files. Closing it destroys the QR code.</p>' +
          '<div class="card stack"><div class="row spread"><h2>Receivers</h2><span class="muted small">' + s.files.length + " file" + (s.files.length > 1 ? "s" : "") + " · " + fmtBytes(total) + "</span></div>" +
            '<div class="stack" id="peers" style="gap:10px"><p class="muted small" style="margin:0" id="no-peers">Nobody has scanned yet.</p></div></div>' +
          '<button class="btn danger block" id="stop" type="button">Stop sharing and destroy QR</button>' +
        "</section>";
      q("#copy").onclick = function () {
        var b = this;
        function ok() { b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy link"; }, 1500); }
        if (NATIVE) { NATIVE.copy(link()); ok(); }
        else navigator.clipboard.writeText(link()).then(ok);
      };
      var sh = q("#share");
      if (sh) sh.onclick = function () {
        if (NATIVE) NATIVE.share("Get my files on Transferee with code " + s.code + ": " + link());
        else navigator.share({ title: "Transferee", text: "Get my files with code " + s.code, url: link() }).catch(function () {});
      };
      q("#stop").onclick = function () { kill("stopped"); };
    }

    function updateStats() {
      var u = q("#st-used"), l = q("#st-left");
      if (u) u.textContent = s.used + "/" + s.limit;
      if (l) l.textContent = Math.max(0, s.limit - s.used);
    }

    function tick() {
      if (s.dead || !s.expiresAt) return;
      var left = (s.expiresAt - Date.now()) / 1000;
      var e = q("#st-exp");
      if (e) e.textContent = fmtTime(left);
      if (left <= 0 && !s.closedForNew) {
        s.closedForNew = true;
        if (s.reserved === 0) kill("expired");
        else { var b = q("#live-badge"); if (b) b.textContent = "Finishing…"; }
      }
    }

    function peerCard(p) {
      var box = q("#peers");
      if (!box) return;
      var np = q("#no-peers"); if (np) np.remove();
      if (!p.el) { p.el = el('<div class="peer"></div>'); box.appendChild(p.el); }
      var pct = p.total ? Math.min(100, Math.round(p.sent / p.total * 100)) : 0;
      var status = {
        hello: "Connecting…", pin: "Entering PIN…", choosing: "Choosing files…",
        sending: "Downloading " + pct + "%", ok: "Received", left: "Left", denied: "Turned away", failed: "Connection lost"
      }[p.state] || p.state;
      p.el.innerHTML = '<div class="row spread"><b>' + esc(p.name) + "</b>" +
        (p.state === "ok" ? '<span class="badge ok">' + ICON.check + "Received</span>" : '<span class="muted small">' + esc(status) + "</span>") + "</div>" +
        (p.state === "sending" || p.state === "ok" ? '<div class="bar' + (p.state === "ok" ? " done" : "") + '"><i style="width:' + (p.state === "ok" ? 100 : pct) + '%"></i></div>' +
          (p.state === "sending" ? '<div class="muted small">' + esc(p.current || "") + "</div>" : "") : "");
    }

    function onConn(conn) {
      var p = { conn: conn, name: "Device", state: "hello", sent: 0, total: 0, reserved: false, pinTries: 3 };
      s.peers.push(p);
      wire(conn, function (msg) {
        if (msg.t === "hello") {
          p.name = String(msg.name || "Device").slice(0, 40) + " · " + conn.peer.slice(-4);
          if (s.dead || s.closedForNew) { deny(p, "expired"); return; }
          if (s.used + s.reserved >= s.limit) { deny(p, "full"); return; }
          if (s.pin) { p.state = "pin"; sendCtl(conn, { t: "pin?" }); }
          else manifest(p);
          peerCard(p);
        } else if (msg.t === "pin" && p.state === "pin") {
          if (String(msg.pin) === s.pin) { manifest(p); peerCard(p); return; }
          p.pinTries--; s.badPins++;
          if (s.badPins >= 10) { deny(p, "pin"); kill("pin"); return; }
          if (p.pinTries <= 0) { deny(p, "pin"); return; }
          sendCtl(conn, { t: "pinbad", left: p.pinTries });
        } else if (msg.t === "get" && p.state === "choosing") {
          if (s.dead || s.closedForNew) { deny(p, "expired"); return; }
          if (s.used + s.reserved >= s.limit) { deny(p, "full"); return; }
          var idx = (msg.idx || []).filter(function (i) { return i >= 0 && i < s.files.length; });
          if (!idx.length) return;
          s.reserved++; p.reserved = true; p.idx = idx;
          p.total = idx.reduce(function (a, i) { return a + s.files[i].size; }, 0);
          p.state = "sending"; peerCard(p);
          p.flow = msg.ack ? { acked: 0 } : null;
          var lastPaint = 0;
          sendFiles(conn, s.files, idx, function (sent, name) {
            p.sent = sent; p.current = name;
            var now = Date.now();
            if (now - lastPaint > 250) { lastPaint = now; peerCard(p); }
          }, p.flow).catch(function () { /* handled by close */ });
        } else if (msg.t === "ack" && p.flow) {
          p.flow.acked = +msg.b || 0;
        } else if (msg.t === "ok" && p.reserved) {
          p.reserved = false; s.reserved--; s.used++;
          p.state = "ok"; p.sent = p.total; peerCard(p); updateStats();
          addHistory({ dir: "out", peer: p.name, files: p.idx.map(function (i) { return fileLabel(s.files[i]); }), bytes: p.total });
          sendCtl(conn, { t: "bye", usesLeft: Math.max(0, s.limit - s.used) });
          if (s.used >= s.limit) kill("used");
          else if (s.closedForNew && s.reserved === 0) kill("expired");
        }
      }, function () { /* sender ignores binary */ });
      conn.on("close", function () { gone(p); });
      conn.on("error", function () { gone(p); });
    }

    function gone(p) {
      if (p.reserved) {
        p.reserved = false; s.reserved--;
        if (s.closedForNew && s.reserved === 0 && !s.dead) kill("expired");
      }
      if (p.state !== "ok" && p.state !== "denied") { p.state = p.state === "sending" ? "failed" : "left"; peerCard(p); }
    }
    function manifest(p) {
      p.state = "choosing";
      sendCtl(p.conn, {
        t: "manifest", from: deviceName(),
        files: s.files.map(function (f, i) { return { i: i, name: fileLabel(f), size: f.size }; }),
        usesLeft: s.limit - s.used, expiresAt: s.expiresAt
      });
    }
    function deny(p, reason) {
      p.state = "denied";
      sendCtl(p.conn, { t: "denied", reason: reason });
      setTimeout(function () { try { p.conn.close(); } catch (e) {} }, 800);
      peerCard(p);
    }

    function kill(reason) {
      if (s.dead) return;
      s.dead = true;
      clearInterval(s.timer);
      var conns = s.peers.map(function (p) { return p.conn; });
      s.peers.forEach(function (p) { if (p.state !== "ok" && p.state !== "denied") sendCtl(p.conn, { t: "denied", reason: reason === "used" ? "full" : "expired" }); });
      setTimeout(function () {
        conns.forEach(function (c) { try { c.close(); } catch (e) {} });
        if (s.peer) s.peer.destroy();
      }, 1500);
      var msg = {
        used: s.limit > 1 ? "All " + s.limit + " uses are done." : "The file was received.",
        expired: "The time limit ran out.",
        stopped: "You stopped sharing.",
        pin: "Too many wrong PINs, so the QR code was shut down to keep your files safe."
      }[reason] || "";
      var qr = q("#qr"); if (qr) qr.classList.add("dead");
      var b = q("#live-badge"); if (b) { b.textContent = "Destroyed"; b.className = "badge"; }
      var h = q("h1"); if (h) h.textContent = "QR code destroyed";
      var k = q("#keep-open"); if (k) { k.textContent = msg + " This QR code and code " + s.code + " no longer work."; }
      var stop = q("#stop");
      if (stop) {
        var row = el('<div class="row"><button class="btn primary" id="again" type="button">Share again with a new QR</button><button class="btn" id="done" type="button">Done</button></div>');
        stop.replaceWith(row);
        q("#again").onclick = function () { viewShareLive(cfg); };
        q("#done").onclick = function () { viewHome(); };
      }
      window.removeEventListener("beforeunload", beforeUnload);
      releaseWake();
    }
  }

  // ======================================================================
  // RECEIVE: show a QR so another device can push files here (inbox)
  // ======================================================================
  function viewInbox() {
    show('<section class="stack center"><div class="row" style="justify-content:center"><div class="spinner" role="status" aria-label="Creating QR code"></div></div><p class="muted">Getting ready to receive…</p></section>');
    var s = { limit: 1, used: 0, reserved: 0, dead: false, peer: null, code: "", dir: null, results: [], frees: [], expiresAt: Date.now() + 15 * 60000, timer: null };
    var releaseWake = keepAwake();
    cleanup = function () {
      releaseWake(); clearInterval(s.timer); s.dead = true;
      if (s.peer) s.peer.destroy();
      s.frees.forEach(function (f) { f(); });
    };

    hostPeer().then(function (r) {
      if (s.dead) { r.peer.destroy(); return; }
      s.peer = r.peer; s.code = r.code;
      render();
      s.peer.on("connection", onConn);
      s.peer.on("disconnected", function () { if (!s.dead) s.peer.reconnect(); });
      s.timer = setInterval(tick, 1000); tick();
    }).catch(function (err) {
      if (s.dead) return;
      $app.innerHTML = '<section class="stack"><p class="notice">' + esc(peerErrorText(err)) + '</p><button class="btn" id="back" type="button">Back</button></section>';
      q("#back").onclick = function () { viewHome(); };
    });

    function link() { return BASE + "#c=" + s.code; }
    function render() {
      $app.innerHTML =
        '<section class="stack">' +
          '<div class="row spread"><h1>Scan to send here</h1><span class="badge red" id="live-badge">● Ready</span></div>' +
          '<div class="card qr-wrap">' +
            '<div class="qr" id="qr">' + qrSvg(link()) + "</div>" +
            '<div class="code-big" aria-label="Code ' + s.code.split("").join(" ") + '">' + s.code + "</div>" +
            '<p class="muted small center" style="margin:0">Scan with the other device\'s camera, or open this page there and type the code.</p>' +
            '<div class="stack" style="gap:8px;width:100%"><span class="field" id="lim-l">Senders allowed</span>' +
              '<div class="chips" role="group" aria-labelledby="lim-l" id="lim">' +
              [1, 3, 5, 10].map(function (n) { return '<button type="button" class="chip" data-n="' + n + '" aria-pressed="' + (n === s.limit) + '">' + n + "</button>"; }).join("") +
              "</div></div>" +
            '<div class="stats"><div class="stat"><b id="st-used">0/' + s.limit + '</b><span>used</span></div><div class="stat"><b id="st-files">0</b><span>files in</span></div><div class="stat"><b id="st-exp">…</b><span>expires in</span></div></div>' +
          "</div>" +
          (canPickFolder() ? '<div class="card row spread"><span class="small" id="dir-l">Files are kept here until you save them.</span><button class="btn" id="pick-dir" type="button">Save straight to a folder</button></div>' : "") +
          '<div class="card stack"><h2>Incoming</h2><div id="incoming" class="stack" style="gap:10px"><p class="muted small" style="margin:0" id="none-yet">Waiting for a device to connect…</p></div></div>' +
          '<button class="btn danger block" id="stop" type="button">Stop receiving</button>' +
        "</section>";
      Array.prototype.forEach.call(document.querySelectorAll("#lim .chip"), function (c) {
        c.onclick = function () {
          if (s.dead) return;
          s.limit = Math.max(+c.dataset.n, s.used + s.reserved || 1);
          Array.prototype.forEach.call(document.querySelectorAll("#lim .chip"), function (d) { d.setAttribute("aria-pressed", +d.dataset.n === s.limit); });
          stats();
        };
      });
      var pd = q("#pick-dir");
      if (pd) pd.onclick = function () {
        window.showDirectoryPicker({ mode: "readwrite" }).then(function (h) {
          s.dir = h; q("#dir-l").textContent = "Saving into folder: " + h.name; pd.textContent = "Change folder";
        }).catch(function () {});
      };
      q("#stop").onclick = function () { kill("stopped"); };
    }
    function stats() {
      var u = q("#st-used"); if (u) u.textContent = s.used + "/" + s.limit;
      var f = q("#st-files"); if (f) f.textContent = s.results.length;
    }
    function tick() {
      if (s.dead) return;
      var left = (s.expiresAt - Date.now()) / 1000;
      var e = q("#st-exp"); if (e) e.textContent = fmtTime(left);
      if (left <= 0 && s.reserved === 0) kill("expired");
    }

    function onConn(conn) {
      var p = { name: "Device", state: "hello", total: 0, got: 0, reserved: false, rx: null, card: null };
      function card() {
        var box = q("#incoming"); if (!box) return;
        var ny = q("#none-yet"); if (ny) ny.remove();
        if (!p.card) { p.card = el('<div class="peer"></div>'); box.appendChild(p.card); }
        var pct = p.total ? Math.min(100, Math.round(p.got / p.total * 100)) : 0;
        p.card.innerHTML = '<div class="row spread"><b>' + esc(p.name) + '</b><span class="muted small">' +
          esc({ needdir: "Big transfer: pick where to save it", hello: "Choosing files…", recv: "Receiving " + pct + "%", ok: "Done", failed: "Connection lost", denied: "Turned away" }[p.state] || "") + "</span></div>" +
          (p.state === "recv" ? '<div class="bar"><i style="width:' + pct + '%"></i></div><div class="muted small">' + esc(p.current || "") + "</div>" : "") +
          (p.resultsHtml || "");
      }
      wire(conn, function (msg) {
        if (msg.t === "hello") {
          p.name = String(msg.name || "Device").slice(0, 40) + " · " + conn.peer.slice(-4);
          if (s.dead || s.used + s.reserved >= s.limit) { sendCtl(conn, { t: "denied", reason: s.dead ? "expired" : "full" }); p.state = "denied"; card(); setTimeout(function () { conn.close(); }, 800); return; }
          sendCtl(conn, { t: "inbox", to: deviceName() });
          card();
        } else if (msg.t === "offer" && p.state === "hello") {
          if (s.dead || s.used + s.reserved >= s.limit) { sendCtl(conn, { t: "denied", reason: "full" }); return; }
          var files = (msg.files || []).slice(0, 5000);
          p.total = files.reduce(function (a, f) { return a + (+f.size || 0); }, 0);
          p.names = files.map(function (f) { return String(f.name); });
          s.reserved++; p.reserved = true;
          var accept = function () {
            p.state = "recv";
            var lastPaint = 0;
            p.rx = makeReceiver({
              dir: s.dir, native: !!NATIVE,
              onAck: function (b) { sendCtl(conn, { t: "ack", b: b }); },
              onProgress: function (got, name) {
                p.got = got; p.current = name;
                var now = Date.now(); if (now - lastPaint > 250) { lastPaint = now; card(); }
              }
            });
            card();
            sendCtl(conn, { t: "get", ack: true, idx: files.map(function (f, i) { return i; }) });
          };
          if (p.total > BLOB_LIMIT && !NATIVE && !s.dir) {
            if (!canPickFolder()) {
              s.reserved--; p.reserved = false; p.state = "denied"; card();
              sendCtl(conn, { t: "denied", reason: "toobig" });
              return;
            }
            // big transfer: ask this PC's user where to save it (needs a click)
            p.state = "needdir"; card();
            var btn = el('<button class="btn primary" type="button">Choose a folder to save ' + esc(fmtBytes(p.total)) + "</button>");
            p.card.appendChild(btn);
            btn.onclick = function () {
              window.showDirectoryPicker({ mode: "readwrite" }).then(function (h) {
                s.dir = h;
                var l = q("#dir-l"); if (l) l.textContent = "Saving into folder: " + h.name;
                btn.remove(); accept();
              }).catch(function () {});
            };
            return;
          }
          accept();
        } else if (p.rx && (msg.t === "file" || msg.t === "eof")) {
          p.rx.onMessage(msg);
        } else if (msg.t === "done" && p.rx) {
          p.rx.finish().then(function (results) {
            var allOk = results.length && results.every(function (r) { return r.ok; });
            sendCtl(conn, { t: allOk ? "ok" : "bad" });
            p.reserved = false; s.reserved--;
            if (allOk) s.used++;
            p.state = allOk ? "ok" : "failed";
            var offset = s.results.length;
            s.results = s.results.concat(results);
            p.resultsHtml = resultsHtml(results).replace(/data-save="(\d+)"/g, function (m, n) { return 'data-save="' + (offset + +n) + '"'; });
            card();
            s.frees.push(bindSaves(p.card, s.results.slice(0, offset).map(function () { return {}; }).concat(results), true));
            stats();
            if (allOk) addHistory({ dir: "in", peer: p.name, files: results.map(function (r) { return r.name; }), bytes: p.total });
            if (s.used >= s.limit) kill("used");
          });
        }
      }, function (buf) { if (p.rx) p.rx.onData(buf); });
      conn.on("close", function () {
        if (p.reserved) { p.reserved = false; s.reserved--; if (p.rx) p.rx.abort(); p.state = "failed"; card(); }
      });
    }

    function kill(reason) {
      if (s.dead) return;
      s.dead = true; clearInterval(s.timer);
      setTimeout(function () { if (s.peer) s.peer.destroy(); }, 1500);
      var qr = q("#qr"); if (qr) qr.classList.add("dead");
      var b = q("#live-badge"); if (b) { b.textContent = "Destroyed"; b.className = "badge"; }
      var h = q("h1"); if (h) h.textContent = reason === "used" ? "All done" : "QR code destroyed";
      var stop = q("#stop");
      if (stop) {
        var row = el('<div class="row"><button class="btn primary" id="again" type="button">Receive more</button><button class="btn" id="done" type="button">Done</button></div>');
        stop.replaceWith(row);
        q("#again").onclick = function () { viewInbox(); };
        q("#done").onclick = function () { viewHome(); };
      }
      releaseWake();
    }
  }

  // ======================================================================
  // JOIN: opened from a QR / code. The host tells us if it's sharing or receiving.
  // ======================================================================
  function viewJoin(code) {
    show('<section class="stack center" id="join"><div class="row" style="justify-content:center"><div class="spinner" role="status" aria-label="Connecting"></div></div>' +
      '<h1>Connecting…</h1><p class="muted">Code ' + esc(code) + "</p></section>");
    if (typeof Peer === "undefined") { fail("Couldn't load the connection library. Check your internet and refresh."); return; }

    var peer = null, relay = false;
    var conn = null, opened = false, finished = false, rx = null, releaseWake = function () {};
    var noConnText = function () {
      return relay
        ? "Couldn't connect to the other device. Make sure its Transferee page is still open, then try again."
        : "Couldn't connect to the other device directly, and the relay server isn't available right now. Being on the same Wi-Fi works best.";
    };
    var timeout = setTimeout(function () { if (!opened) fail(noConnText()); }, JOIN_TIMEOUT);
    var frees = [];
    cleanup = function () {
      finished = true;
      clearTimeout(timeout); releaseWake();
      if (rx) rx.abort();
      try { if (peer) peer.destroy(); } catch (e) {}
      frees.forEach(function (f) { f(); });
    };

    function fail(text) {
      clearTimeout(timeout);
      finished = true;
      $app.innerHTML = '<section class="stack"><h1>Can\'t connect</h1><p class="notice">' + esc(text) + "</p>" +
        '<div class="row"><button class="btn primary" id="retry" type="button">Try again</button><button class="btn" id="home" type="button">Home</button></div></section>';
      q("#retry").onclick = function () { viewJoin(code); };
      q("#home").onclick = function () { history.pushState(null, "", BASE); viewHome(); };
      try { if (peer) peer.destroy(); } catch (e) {}
    }
    function deniedText(r) {
      return {
        full: "This QR code has already been used the maximum number of times.",
        expired: "This QR code has expired or was stopped by the sender.",
        pin: "Too many wrong PINs.",
        toobig: "That's too big for this browser to receive. Open Transferee in Chrome or Edge on the PC, or use the Android app."
      }[r] || "The other device turned the connection down.";
    }

    getPeerOpts().then(function (opts) {
      if (finished) return;
      relay = hasRelay(opts);
      peer = new Peer(undefined, opts);
      peer.on("error", function (err) { if (!finished) fail(peerErrorText(err)); });
      peer.on("open", startConn);
    });
    function startConn() {
      conn = peer.connect(PREFIX + code, { reliable: true, serialization: "raw" });
      wire(conn, onCtl, function (buf) { if (rx) rx.onData(buf); });
      // give up quickly if every route (direct and relay) has failed
      var watchIce = setInterval(function () {
        var pc = conn && conn.peerConnection;
        if (!pc) return;
        if (pc.iceConnectionState === "failed" && !opened) { clearInterval(watchIce); fail(noConnText()); }
        if (opened || finished) clearInterval(watchIce);
      }, 500);
      conn.on("open", function () {
        opened = true; clearTimeout(timeout);
        sendCtl(conn, { t: "hello", name: deviceName(), v: 2 });
      });
      conn.on("close", function () {
        if (!finished) fail("The connection closed before the transfer finished.");
      });
    }

    var manifest = null;
    function onCtl(msg) {
      if (msg.t === "denied") { finished = true; fail(deniedText(msg.reason)); }
      else if (msg.t === "pin?") askPin("");
      else if (msg.t === "pinbad") askPin("Wrong PIN. " + msg.left + " tr" + (msg.left === 1 ? "y" : "ies") + " left.");
      else if (msg.t === "manifest") { manifest = msg; pickFiles(); }
      else if (msg.t === "inbox") pushFiles(msg.to);
      else if (rx && (msg.t === "file" || msg.t === "eof")) rx.onMessage(msg);
      else if (msg.t === "done" && rx) finishReceive();
      else if (msg.t === "get" && pushState) { pushState.flow = msg.ack ? { acked: 0 } : null; startPush(msg.idx); }
      else if (msg.t === "ack" && pushState && pushState.flow) pushState.flow.acked = +msg.b || 0;
      else if ((msg.t === "ok" || msg.t === "bad") && pushState) pushDone(msg.t === "ok");
      else if (msg.t === "bye") { /* host confirmed */ }
    }

    function askPin(err) {
      $app.innerHTML = '<form class="stack" id="pin-form"><h1>Enter PIN</h1><p class="lead">The sender protected these files with a PIN.</p>' +
        (err ? '<p class="notice">' + esc(err) + "</p>" : "") +
        '<label class="field" for="pin">PIN<input id="pin" class="code-input" type="tel" inputmode="numeric" maxlength="6" autocomplete="off" required></label>' +
        '<button class="btn primary block" type="submit">Unlock</button></form>';
      q("#pin").focus();
      q("#pin-form").onsubmit = function (e) {
        e.preventDefault();
        sendCtl(conn, { t: "pin", pin: q("#pin").value.replace(/\D/g, "") });
        this.querySelector("button").disabled = true;
      };
    }

    // ---- receiving from a sharer ----
    function pickFiles() {
      var m = manifest, total = totalSize(m.files);
      $app.innerHTML =
        '<section class="stack">' +
          '<div><h1>Files from ' + esc(m.from || "device") + '</h1><p class="lead">' + m.files.length + " file" + (m.files.length > 1 ? "s" : "") + " · " + fmtBytes(total) +
            ' · <span class="badge">' + m.usesLeft + " use" + (m.usesLeft === 1 ? "" : "s") + " left</span></p></div>" +
          '<div class="card stack">' +
            '<label class="toggle"><input type="checkbox" id="all" checked> Select all</label>' +
            '<ul class="files">' + m.files.map(function (f) {
              return '<li><input type="checkbox" class="pick" data-i="' + f.i + '" id="f' + f.i + '" checked aria-label="' + esc(f.name) + '">' +
                '<label class="name" for="f' + f.i + '">' + esc(f.name) + '</label><span class="size">' + fmtBytes(f.size) + "</span></li>";
            }).join("") + "</ul></div>" +
          (canPickFolder() ? '<label class="toggle small"><input type="checkbox" id="to-dir"' + (total > BIG_FILE ? " checked" : "") + "> Save straight to a folder (best for big files)</label>" : "") +
          '<p class="notice small" id="big-note" hidden></p>' +
          '<button class="btn primary block" id="get" type="button">Download</button>' +
        "</section>";
      var picks = document.querySelectorAll(".pick");
      function sel() { return Array.prototype.filter.call(picks, function (c) { return c.checked; }).map(function (c) { return +c.dataset.i; }); }
      function upd() {
        var chosen = sel(), n = chosen.length;
        var bytes = m.files.filter(function (f) { return chosen.indexOf(f.i) >= 0; }).reduce(function (a, f) { return a + f.size; }, 0);
        var big = bytes > BLOB_LIMIT && !NATIVE, td = q("#to-dir"), note = q("#big-note"), blocked = false;
        if (td) { if (big) td.checked = true; td.disabled = big; }
        if (big && td) { note.textContent = fmtBytes(bytes) + " is big, so it will be saved straight into a folder you pick."; note.hidden = false; }
        else if (big) { note.textContent = fmtBytes(bytes) + " is too big for this browser to hold. Open this page in Chrome or Edge on a PC, or use the Transferee Android app."; note.hidden = false; blocked = true; }
        else note.hidden = true;
        q("#get").disabled = !n || blocked;
        q("#get").textContent = n ? "Download " + n + " file" + (n > 1 ? "s" : "") + " (" + fmtBytes(bytes) + ")" : "Pick at least one file";
      }
      q("#all").onchange = function () { var v = this.checked; Array.prototype.forEach.call(picks, function (c) { c.checked = v; }); upd(); };
      Array.prototype.forEach.call(picks, function (c) { c.onchange = upd; });
      upd();
      q("#get").onclick = function () {
        var idx = sel(); if (!idx.length) return;
        var want = q("#to-dir") && q("#to-dir").checked;
        var go = function (dir) { startReceive(idx, dir); };
        if (want) window.showDirectoryPicker({ mode: "readwrite" }).then(go, function () { go(null); });
        else go(null);
      };
    }

    var rxInfo = null;
    function startReceive(idx, dir) {
      var files = manifest.files.filter(function (f) { return idx.indexOf(f.i) >= 0; });
      rxInfo = { total: totalSize(files), start: Date.now(), names: files.map(function (f) { return f.name; }) };
      releaseWake = keepAwake();
      $app.innerHTML = progressHtml("Receiving", rxInfo.total);
      var lastPaint = 0;
      rx = makeReceiver({
        dir: dir, native: !!NATIVE,
        onAck: function (b) { sendCtl(conn, { t: "ack", b: b }); },
        onProgress: function (got, name) {
          var now = Date.now(); if (now - lastPaint < 200) return; lastPaint = now;
          paintProgress(got, rxInfo.total, rxInfo.start, name);
        }
      });
      sendCtl(conn, { t: "get", ack: true, idx: idx });
    }
    function finishReceive() {
      rx.finish().then(function (results) {
        var allOk = results.length && results.every(function (r) { return r.ok; });
        sendCtl(conn, { t: allOk ? "ok" : "bad" });
        finished = true; rx = null; releaseWake();
        if (allOk) addHistory({ dir: "in", peer: manifest.from || "device", files: results.map(function (r) { return r.name; }), bytes: rxInfo.total });
        $app.innerHTML = '<section class="stack" id="done">' +
          '<div class="row spread"><h1>' + (allOk ? "Files received" : "Some files are incomplete") + "</h1>" + (allOk ? '<span class="badge ok">' + ICON.check + "Done</span>" : "") + "</div>" +
          '<p class="lead">' + (results.some(function (r) { return r.blob; }) ? "Your downloads should start on their own. Tap Save if one doesn't." : NATIVE ? "Saved to Download/Transferee on this phone." : "Everything was saved into the folder you picked.") + "</p>" +
          resultsHtml(results) +
          '<button class="btn block" id="home" type="button">Done</button></section>';
        frees.push(bindSaves(q("#done"), results, true));
        q("#home").onclick = function () { history.pushState(null, "", BASE); viewHome(); };
        setTimeout(function () { try { conn.close(); } catch (e) {} }, 2000);
      });
    }

    // ---- pushing files to a receiver (inbox) ----
    var pushState = null;
    function pushFiles(to) {
      var files = [];
      pushState = { files: files, to: to || "device" };
      $app.innerHTML =
        '<section class="stack">' +
          '<div><h1>Send to ' + esc(pushState.to) + '</h1><p class="lead">Pick the files to send.</p></div>' +
          '<div class="drop" id="drop" tabindex="0" role="button" aria-label="Choose files to send"><strong>Tap to choose files</strong></div>' +
          '<input type="file" id="in-files" multiple hidden>' +
          '<div id="file-list"></div>' +
          '<button class="btn primary block" id="send" type="button" disabled>Send</button>' +
        "</section>";
      var input = q("#in-files"), drop = q("#drop");
      function render() {
        q("#send").disabled = !files.length;
        q("#send").textContent = files.length ? "Send " + files.length + " file" + (files.length > 1 ? "s" : "") + " (" + fmtBytes(totalSize(files)) + ")" : "Send";
        q("#file-list").innerHTML = files.length ? '<ul class="files">' + files.map(function (f, i) {
          return '<li><span class="name">' + esc(f.name) + '</span><span class="size">' + fmtBytes(f.size) + '</span><button class="x" type="button" data-rm="' + i + '" aria-label="Remove ' + esc(f.name) + '">×</button></li>';
        }).join("") + "</ul>" : "";
        Array.prototype.forEach.call(document.querySelectorAll("[data-rm]"), function (b) { b.onclick = function () { files.splice(+b.dataset.rm, 1); render(); }; });
      }
      drop.onclick = function () { input.click(); };
      drop.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } };
      drop.ondragover = function (e) { e.preventDefault(); drop.classList.add("over"); };
      drop.ondragleave = function () { drop.classList.remove("over"); };
      drop.ondrop = function (e) { e.preventDefault(); drop.classList.remove("over"); Array.prototype.push.apply(files, e.dataTransfer.files); render(); };
      input.onchange = function () { Array.prototype.push.apply(files, input.files); input.value = ""; render(); };
      q("#send").onclick = function () {
        if (!files.length) return;
        this.disabled = true;
        sendCtl(conn, { t: "offer", files: files.map(function (f, i) { return { i: i, name: f.name, size: f.size }; }) });
      };
      render();
    }
    function startPush(idx) {
      var files = pushState.files;
      var total = totalSize(files), start = Date.now(), lastPaint = 0;
      releaseWake = keepAwake();
      $app.innerHTML = progressHtml("Sending", total);
      sendFiles(conn, files, idx, function (sent, name) {
        var now = Date.now(); if (now - lastPaint < 200) return; lastPaint = now;
        paintProgress(sent, total, start, name);
      }, pushState.flow).then(function () {
        paintProgress(total, total, start, "Waiting for the other device to confirm…");
      }).catch(function () { /* close handler shows the error */ });
    }
    function pushDone(ok) {
      finished = true; releaseWake();
      var files = pushState.files;
      if (ok) addHistory({ dir: "out", peer: pushState.to, files: files.map(function (f) { return f.name; }), bytes: totalSize(files) });
      $app.innerHTML = '<section class="stack"><div class="row spread"><h1>' + (ok ? "Sent" : "Transfer incomplete") + "</h1>" +
        (ok ? '<span class="badge ok">' + ICON.check + "Done</span>" : "") + "</div>" +
        '<p class="lead">' + (ok ? files.length + " file" + (files.length > 1 ? "s" : "") + " arrived on " + esc(pushState.to) + "." : "The other device didn't get everything. Try again.") + "</p>" +
        '<button class="btn block" id="home" type="button">Done</button></section>';
      q("#home").onclick = function () { history.pushState(null, "", BASE); viewHome(); };
      setTimeout(function () { try { conn.close(); } catch (e) {} }, 1500);
    }
  }

  // ======================================================================
  // NETWORK CHECK (#check): shows whether this device can make direct / relayed connections
  // ======================================================================
  function viewCheck() {
    show('<section class="stack"><h1>Network check</h1><p class="lead">Testing this device\'s connection…</p>' +
      '<div class="row" style="justify-content:center"><div class="spinner" role="status" aria-label="Testing"></div></div></section>');
    getPeerOpts().then(function (opts) {
      var servers = [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun.cloudflare.com:3478" }, { urls: "stun:stun1.l.google.com:19302" }];
      var turn = opts.config.iceServers.filter(function (x) { return [].concat(x.urls).some(function (u) { return /^turns?:/.test(u); }); });
      var pc = new RTCPeerConnection({ iceServers: servers.concat(turn) });
      var cands = [];
      pc.createDataChannel("check");
      pc.onicecandidate = function (e) { if (e.candidate && e.candidate.candidate) cands.push(e.candidate.candidate); };
      pc.createOffer().then(function (o) { return pc.setLocalDescription(o); });
      setTimeout(function () {
        pc.close();
        var parse = function (c) { var p = c.split(" "); return { proto: p[2], ip: p[4], port: p[5], type: p[7] }; };
        var list = cands.map(parse);
        var srflx = list.filter(function (c) { return c.type === "srflx"; });
        var relay = list.filter(function (c) { return c.type === "relay"; });
        var udpOk = srflx.length > 0;
        var ports = {}; srflx.forEach(function (c) { ports[c.port] = 1; });
        var strict = Object.keys(ports).length > 1;
        var row = function (ok, label, detail) {
          return '<li><span class="badge ' + (ok ? "ok" : "red") + '">' + (ok ? "OK" : "No") + '</span><div class="what"><div><b>' + label + '</b></div><div class="muted small">' + detail + "</div></div></li>";
        };
        $app.innerHTML = '<section class="stack"><h1>Network check</h1>' +
          '<ul class="history">' +
          row(udpOk, "Direct connections (UDP)", udpOk ? "Public address " + esc(srflx[0].ip) : "This network blocks the UDP traffic that direct transfers need.") +
          row(udpOk && !strict, "Router type", !udpOk ? "Couldn't test" : strict ? "Strict router: direct transfers often fail from here" : "Normal router: direct transfers should work") +
          row(relay.length > 0, "Relay server", relay.length ? "Available (" + esc(relay.map(function (c) { return c.proto; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(", ")) + ")" : turn.length ? "Relay is set up but this network can't reach it" : "Not set up yet") +
          "</ul>" +
          '<p class="muted small">Device: ' + esc(deviceName()) + " · " + cands.length + " routes found</p>" +
          '<div class="row"><button class="btn primary" id="again" type="button">Run again</button><button class="btn" id="home" type="button">Home</button></div></section>';
        q("#again").onclick = viewCheck;
        q("#home").onclick = function () { history.pushState(null, "", BASE); viewHome(); };
      }, 6000);
    });
  }

  // ---------- shared progress UI ----------
  function progressHtml(verb, total) {
    return '<section class="stack"><h1>' + verb + '…</h1><div class="card stack">' +
      '<div class="row spread"><b id="pg-pct">0%</b><span class="muted small" id="pg-bytes">0 B of ' + fmtBytes(total) + "</span></div>" +
      '<div class="bar"><i id="pg-bar"></i></div>' +
      '<div class="row spread small muted"><span id="pg-name"></span><span id="pg-speed"></span></div></div>' +
      '<p class="muted small">Keep this page open until it finishes.</p></section>';
  }
  function paintProgress(done, total, start, name) {
    var pct = total ? Math.min(100, Math.floor(done / total * 100)) : 100;
    var secs = (Date.now() - start) / 1000, speed = secs > 0.5 ? done / secs : 0;
    var a = q("#pg-pct"); if (!a) return;
    a.textContent = pct + "%";
    q("#pg-bar").style.width = pct + "%";
    q("#pg-bytes").textContent = fmtBytes(done) + " of " + fmtBytes(total);
    q("#pg-name").textContent = name || "";
    q("#pg-speed").textContent = speed ? fmtBytes(speed) + "/s · " + fmtTime((total - done) / speed) + " left" : "";
  }

  // ---------- start ----------
  if (typeof Peer === "undefined" || typeof qrcode === "undefined") {
    $app.innerHTML = '<p class="notice">Couldn\'t load what Transferee needs to run. Check your internet connection and refresh the page.</p>';
    return;
  }
  route();
})();
