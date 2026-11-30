// Capra Labs: the theme switch, the workflow's project switch, and the tree library's season, filters and search.
(function () {
  var root = document.documentElement;
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  // theme: follows the device until you press the switch
  var saved = store('labs-theme'); if (saved === 'light' || saved === 'dark') root.setAttribute('data-theme', saved);
  var tb = document.querySelector('.themebtn');
  function dark() { var t = root.getAttribute('data-theme'); return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; }
  function paint() { if (tb) { tb.textContent = dark() ? '☀' : '☾'; tb.setAttribute('aria-label', dark() ? 'Switch to light' : 'Switch to dark'); } }
  if (tb) tb.addEventListener('click', function () { var t = dark() ? 'light' : 'dark'; root.setAttribute('data-theme', t); store('labs-theme', t); paint(); });
  paint();

  // workflow: pick the kind of project; the steps that apply stay lit
  var modes = document.querySelectorAll('[data-mode]');
  function setMode(m) {
    modes.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.mode === m ? 'true' : 'false'); });
    document.querySelectorAll('li[data-modes]').forEach(function (li) {
      li.classList.toggle('dim', m !== 'all' && li.dataset.modes.split(' ').indexOf(m) < 0);
    });
  }
  modes.forEach(function (b) { b.addEventListener('click', function () { setMode(b.dataset.mode); }); });

  // trees: one season for every tree on the page
  var seasons = document.querySelectorAll('[data-season]');
  function setSeason(s) {
    seasons.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.season === s ? 'true' : 'false'); });
    document.querySelectorAll('img[data-' + s + ']').forEach(function (img) { img.src = img.getAttribute('data-' + s); img.alt = img.dataset.name + ', ' + s; });
    store('labs-season', s);
  }
  seasons.forEach(function (b) { b.addEventListener('click', function () { setSeason(b.dataset.season); }); });
  if (seasons.length) setSeason(store('labs-season') || 'summer');

  // trees and assets: filter chips (one choice per row) and search
  var state = {};
  function apply() {
    var q = (document.querySelector('.search') || {}).value || ''; q = q.trim().toLowerCase();
    var shown = 0;
    document.querySelectorAll('.card[data-tags]').forEach(function (c) {
      var tags = c.dataset.tags.split(' ');
      var ok = Object.keys(state).every(function (k) { return state[k] === 'all' || tags.indexOf(state[k]) >= 0; });
      if (q && c.textContent.toLowerCase().indexOf(q) < 0) ok = false;
      c.hidden = !ok; if (ok) shown++;
    });
    var n = document.querySelector('.shown'); if (n) n.textContent = shown;
  }
  document.querySelectorAll('[data-filter]').forEach(function (b) {
    var row = b.dataset.filter; if (!(row in state)) state[row] = 'all';
    b.addEventListener('click', function () {
      state[row] = b.dataset.value;
      document.querySelectorAll('[data-filter="' + row + '"]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      apply();
    });
  });
  var s = document.querySelector('.search'); if (s) s.addEventListener('input', apply);
  apply();

  // before / after sliders
  // drag anywhere on the picture (mouse or touch); the hidden range keeps it usable from the keyboard
  document.querySelectorAll('.compare').forEach(function (c) {
    var r = c.querySelector('input'), down = false;
    function set(p) { p = Math.max(0, Math.min(100, p)); c.style.setProperty('--pos', p + '%'); if (r) r.value = Math.round(p); }
    function at(e) { var b = c.getBoundingClientRect(); set((e.clientX - b.left) / b.width * 100); }
    c.addEventListener('pointerdown', function (e) { down = true; try { c.setPointerCapture(e.pointerId); } catch (x) {} at(e); });
    c.addEventListener('pointermove', function (e) { if (down) at(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { c.addEventListener(t, function () { down = false; }); });
    if (r) r.addEventListener('input', function () { set(+r.value); });
  });

  // the season picker: the species on a property (up to eight), each its own render on the keyframe days either side of
  // the chosen day, blended; the mix and the day ride in the link (#mix=a.b.c&day=258) so a view can be sent.
  // The chosen trees are the control: a forest mix sets all of them, × on a tree removes it, the add cell (or "All
  // trees") opens a dialog that lists every species, most common first.
  var day = document.getElementById('day');
  var md = document.getElementById('mixdata');
  if (md && day) {
    var D = JSON.parse(md.textContent), view = document.querySelector('.mixview'), cells = [], MAX = 8;
    var counts = [].slice.call(document.querySelectorAll('.pickcount')), presets = [].slice.call(document.querySelectorAll('[data-preset]'));
    var dlg = document.querySelector('.treedlg'), allBtn = document.querySelector('.pickall'), KEYS = Object.keys(D.sp);
    var sel = D.first.slice();
    var h = (location.hash || '').replace(/^#/, ''), q = {};
    h.split('&').forEach(function (p) { var kv = p.split('='); if (kv.length === 2) q[kv[0]] = decodeURIComponent(kv[1]); });
    if (q.mix) { var want = q.mix.split('.').filter(function (k, i, a) { return D.sp[k] && a.indexOf(k) === i; }).slice(0, MAX); if (want.length) sel = want; }
    if (q.day && +q.day >= 1 && +q.day <= 365) day.value = +q.day;
    if (q.mix || q.day) { var sec = document.getElementById('season'); if (sec) setTimeout(function () { sec.scrollIntoView(); }, 0); }
    function bracket(d) {
      var ds = D.days, n = ds.length;
      for (var i = 0; i < n; i++) {
        var p = ds[i], nx = ds[(i + 1) % n], qd = nx <= p ? nx + 365 : nx, dd = d < p ? d + 365 : d;
        if (dd >= p && dd <= qd) return [p, nx, (dd - p) / Math.max(1, qd - p)];
      }
      return [ds[0], ds[0], 0];
    }
    function el(tag, cls, text) { var x = document.createElement(tag); if (cls) x.className = cls; if (text != null) x.textContent = text; if (tag === 'button') x.type = 'button'; return x; }
    // each species is one strip of its keyframe days, left to right: two layers of it, each shifted to a day
    function pos(d) { var i = D.days.indexOf(d), n = D.days.length; return (n > 1 ? i / (n - 1) * 100 : 0) + '% 0'; }
    function cell(k) {
      var f = el('figure', 'mcell'), box = el('div', 'mbox'), cap = el('figcaption', '', D.sp[k].n);
      box.setAttribute('role', 'img'); box.setAttribute('aria-label', D.sp[k].n);
      var a = el('div', 'mframe'), b = el('div', 'mframe');
      [a, b].forEach(function (x) { x.style.backgroundImage = 'url(' + D.sp[k].src + ')'; x.style.backgroundSize = (D.days.length * 100) + '% 100%'; });
      box.appendChild(a); box.appendChild(b); f.appendChild(box); f.appendChild(cap);
      if (sel.length > 1) {
        var x = el('button', 'mx', '×'); x.setAttribute('aria-label', 'Remove ' + D.sp[k].n); x.title = 'Remove';
        x.addEventListener('click', function () {
          var i = sel.indexOf(k); if (i < 0 || sel.length < 2) return;
          sel.splice(i, 1); sync();
          var nx = view.querySelectorAll('.mx'); (nx[Math.min(i, nx.length - 1)] || view.querySelector('.madd') || allBtn).focus();
        });
        f.appendChild(x);
      }
      f._a = a; f._b = b; f._k = k; return f;
    }
    function addCell() {
      var b = el('button', 'mcell madd'), box = el('span', 'mbox'), plus = el('span', 'mplus', '+');
      plus.setAttribute('aria-hidden', 'true'); box.appendChild(plus); b.appendChild(box); b.appendChild(el('span', 'mcap', 'Add a tree'));
      b.setAttribute('aria-haspopup', 'dialog'); b.addEventListener('click', function () { openList('add'); });
      return b;
    }
    window.__mix = function (d) {
      var br = bracket(d);
      cells.forEach(function (c) { c._a.style.backgroundPosition = pos(br[0]); c._b.style.backgroundPosition = pos(br[1]); c._b.style.opacity = br[2]; });
      try { history.replaceState(null, '', '#mix=' + sel.join('.') + '&day=' + d); } catch (e) {}
    };
    function same(ks) { return ks.length === sel.length && ks.every(function (k) { return sel.indexOf(k) >= 0; }); }
    function sync() {
      view.innerHTML = ''; cells = sel.map(cell); cells.forEach(function (c) { view.appendChild(c); });
      if (sel.length < MAX && dlg) view.appendChild(addCell());
      counts.forEach(function (c) { c.textContent = sel.length + ' of ' + MAX; c.classList.toggle('full', sel.length >= MAX); });
      presets.forEach(function (b) { var m = mixOf(b.dataset.preset); b.setAttribute('aria-pressed', m && same(m.k) ? 'true' : 'false'); });
      if (rows) paint();
      window.__mix(+day.value);
    }
    function mixOf(id) { return (D.mixes || []).filter(function (m) { return m.id === id; })[0]; }
    presets.forEach(function (b) {
      b.addEventListener('click', function () { var m = mixOf(b.dataset.preset); if (m) { sel = m.k.filter(function (k) { return D.sp[k]; }).slice(0, MAX); sync(); } });
    });

    // the list of every species: built on first opening, filtered by name and kind, sorted by share of the forest
    var rows = null, list = dlg && dlg.querySelector('.td-list'), find = dlg && dlg.querySelector('.picksearch'), msg = dlg && dlg.querySelector('.td-msg');
    var region = 'ga', kind = '', opener = 'all', msg0 = msg ? msg.textContent : '';
    function pct(v) { return v >= 0.05 ? v.toFixed(1) + '%' : v > 0 ? '<0.1%' : '–'; }
    function build() {
      rows = KEYS.map(function (k, i) {
        var s = D.sp[k], li = el('li'), b = el('button', 'td-row'), th = el('span', 'td-thumb'), nm = el('span', 'td-name', s.n), sh = el('span', 'td-share mono'), mk = el('span', 'td-mark');
        th.style.backgroundImage = 'url(' + D.thumbs + ')'; th.style.backgroundSize = (KEYS.length * 100) + '% 100%';
        th.style.backgroundPosition = (KEYS.length > 1 ? i / (KEYS.length - 1) * 100 : 0) + '% 0';
        if (s.l) nm.appendChild(el('small', '', s.l));
        mk.setAttribute('aria-hidden', 'true'); [th, nm, sh, mk].forEach(function (x) { b.appendChild(x); }); li.appendChild(b);
        b.addEventListener('click', function () {
          var j = sel.indexOf(k);
          if (j >= 0) { if (sel.length < 2) { say('One tree has to stay.'); return; } sel.splice(j, 1); }
          else if (sel.length < MAX) sel.push(k);
          else { say('Eight is the most. Remove one to add another.'); counts.forEach(function (c) { c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); }); return; }
          say(''); sync();
        });
        return { k: k, li: li, b: b, sh: sh, text: (s.n + ' ' + (s.l || '')).toLowerCase() };
      });
    }
    function say(t) { if (msg) msg.textContent = t || msg0; }
    function paint() {                                              // chosen or not, and whether more can be added
      rows.forEach(function (r) { r.b.setAttribute('aria-pressed', sel.indexOf(r.k) >= 0 ? 'true' : 'false'); });
      list.classList.toggle('full', sel.length >= MAX);
    }
    function arrange() {
      var t = find.value.trim().toLowerCase(), n = 0;
      rows.slice().sort(function (a, b) { return D.sp[b.k][region] - D.sp[a.k][region] || (D.sp[a.k].n < D.sp[b.k].n ? -1 : 1); }).forEach(function (r) {
        var ok = (!t || r.text.indexOf(t) >= 0) && (kind === '' || String(D.sp[r.k].g) === kind);
        r.li.hidden = !ok; if (ok) n++; r.sh.textContent = pct(D.sp[r.k][region]); list.appendChild(r.li);
      });
      dlg.querySelector('.td-empty').hidden = n > 0;
    }
    function openList(from) {
      if (!dlg) return;
      opener = from; if (!rows) build();
      say(''); paint(); arrange();
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
      list.scrollTop = 0;
      if (window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches) find.focus(); else dlg.querySelector('.td-close').focus();
    }
    function closeList() { if (dlg.close) dlg.close(); else { dlg.removeAttribute('open'); back(); } }
    function back() { (opener === 'add' && view.querySelector('.madd') || allBtn).focus(); }
    if (dlg) {
      allBtn.addEventListener('click', function () { openList('all'); });
      dlg.addEventListener('close', back);
      dlg.addEventListener('click', function (e) { if (e.target === dlg) closeList(); });   // a click on the backdrop
      dlg.querySelector('.td-close').addEventListener('click', closeList);
      dlg.querySelector('.td-done').addEventListener('click', closeList);
      find.addEventListener('input', arrange);
      [].forEach.call(dlg.querySelectorAll('[data-g]'), function (b) {
        b.addEventListener('click', function () {
          kind = b.dataset.g; [].forEach.call(dlg.querySelectorAll('[data-g]'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          arrange(); list.scrollTop = 0;
        });
      });
      [].forEach.call(dlg.querySelectorAll('[data-r]'), function (b) {
        b.addEventListener('click', function () {
          region = b.dataset.r; [].forEach.call(dlg.querySelectorAll('[data-r]'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          arrange(); list.scrollTop = 0;
        });
      });
    }
    sync();
  }

  // the season engine: a day of the year blends the two nearest renders and moves the line on the calendar
  if (day) {
    var imgs = [].slice.call(document.querySelectorAll('.dayview img')).map(function (i) { return { el: i, d: +i.dataset.day }; }).sort(function (a, b) { return a.d - b.d; });
    var out = document.querySelector('.dayctl output'), line = document.querySelector('.calchart .dayline');
    var M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    function label(d) { var dt = new Date(Date.UTC(2026, 0, d)); return 'day ' + d + ' · ' + M[dt.getUTCMonth()] + ' ' + dt.getUTCDate(); }
    function setDay(d) {
      out.textContent = label(d);
      if (window.__mix) window.__mix(d);
      if (imgs.length) {
        var n = imgs.length, a = null, b = null;
        for (var i = 0; i < n; i++) { var p = imgs[i], q = imgs[(i + 1) % n]; var pd = p.d, qd = q.d <= pd ? q.d + 365 : q.d; var dd = d < pd ? d + 365 : d; if (dd >= pd && dd <= qd) { a = p; b = q; var t = (dd - pd) / Math.max(1, qd - pd); break; } }
        imgs.forEach(function (x) { x.el.style.opacity = 0; x.el.style.zIndex = 0; });
        if (a) { a.el.style.opacity = 1; a.el.style.zIndex = 1; b.el.style.opacity = t; b.el.style.zIndex = 2; }   // the next one always on top, also across the new year
      }
      if (line) {
        var row = document.querySelector('.calchart .calrow:not(.axisrow) svg') || document.querySelector('.calchart svg');
        if (row) { var r0 = row.getBoundingClientRect(), c0 = line.parentElement.getBoundingClientRect(); line.style.left = (r0.left - c0.left + r0.width * (d - 0.5) / 365) + 'px'; }
      }
    }
    day.addEventListener('input', function () { setDay(+day.value); });
    window.addEventListener('resize', function () { setDay(+day.value); });
    setDay(+day.value);
  }

  // the ground engine: the same aerial photo on three days
  document.querySelectorAll('[data-field]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-field]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      document.querySelectorAll('.fieldview img').forEach(function (i) { i.hidden = i.dataset.k !== b.dataset.field; });
    });
  });

  // before and after with several stops (the four seasons): each stop fades in over the one before it
  document.querySelectorAll('.stopctl').forEach(function (ctl) {
    var fig = ctl.parentNode.querySelector('.stops'), imgs = [].slice.call(fig.querySelectorAll('img')), r = ctl.querySelector('input');
    function set() { var v = +r.value / 100; imgs.forEach(function (im, i) { if (i) im.style.opacity = Math.max(0, Math.min(1, v - (i - 1))); }); }
    r.addEventListener('input', set); set();
  });

  // layer by layer: every state S_i of the stack is a full render (S_0 the bare land, S_n the finished frame). The GPU
  // draws S_0 plus, for each layer that is on, its own change S_i - S_(i-1); layers switched on from the bottom up give
  // exactly a render, other mixes are recombined. Without WebGL the nearest exact state is shown.
  var ld = document.getElementById('layerdata');
  if (ld) (function () {
    var L = JSON.parse(ld.textContent), n = L.names.length, cv = document.querySelector('.lv-canvas'), fb = document.querySelector('.lv-fallback');
    var note = document.querySelector('.lv-note'), boxes = [].slice.call(document.querySelectorAll('[data-layer]'));
    var scene = 0, imgs = {}, gl = null, prog = null, tex = [], wLoc = null, timer = null;
    try { gl = cv.getContext('webgl', { antialias: false }); } catch (e) { gl = null; }
    if (gl && gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) < n) gl = null;
    if (gl) {
      var vs = 'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
      var fs = 'precision mediump float;varying vec2 uv;uniform float w[' + n + '];';
      for (var i = 0; i < n; i++) fs += 'uniform sampler2D t' + i + ';';
      fs += 'void main(){vec3 p=texture2D(t0,uv).rgb;vec3 c=p;vec3 s;';
      for (i = 1; i < n; i++) fs += 's=texture2D(t' + i + ',uv).rgb;c+=w[' + i + ']*(s-p);p=s;';
      fs += 'gl_FragColor=vec4(clamp(c,0.,1.),1.);}';
      function sh(t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
      var a = sh(gl.VERTEX_SHADER, vs), b = sh(gl.FRAGMENT_SHADER, fs);
      if (a && b) { prog = gl.createProgram(); gl.attachShader(prog, a); gl.attachShader(prog, b); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) prog = null; }
      if (prog) {
        gl.useProgram(prog);
        var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        var pl = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(pl); gl.vertexAttribPointer(pl, 2, gl.FLOAT, false, 0, 0);
        for (i = 0; i < n; i++) {
          gl.uniform1i(gl.getUniformLocation(prog, 't' + i), i);
          var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
          [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); });
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          tex.push(t);
        }
        wLoc = gl.getUniformLocation(prog, 'w');
      } else gl = null;
    }
    if (!gl) { cv.hidden = true; fb.hidden = false; }
    function state() { return boxes.map(function (b) { return b.checked; }); }
    function prefix(o) { var k = 0; while (k + 1 < n && o[k + 1]) k++; for (var j = k + 1; j < n; j++) if (o[j]) return -1; return k; }
    function load(s, cb) {
      if (imgs[s]) return cb(imgs[s]);
      var left = n, list = L.scenes[s].imgs.map(function (src) {
        var im = new Image(); im.onload = im.onerror = function () { if (--left === 0) { imgs[s] = list; cb(list); } }; im.src = src; return im;
      });
      note.textContent = 'Loading ' + n + ' renders…';
    }
    var shown = -1;
    function draw() {
      var o = state(), k = prefix(o);
      if (gl) {
        if (shown !== scene) {
          if (!imgs[scene]) return load(scene, draw);
          imgs[scene].forEach(function (im, i) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); });
          shown = scene;
        }
        gl.viewport(0, 0, cv.width, cv.height);
        gl.uniform1fv(wLoc, new Float32Array(o.map(function (x) { return x ? 1 : 0; })));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        note.textContent = k >= 0 ? (k === n - 1 ? 'The finished frame' : 'Exact render, up to ' + L.names[k].toLowerCase()) : 'Recombined in your browser';
      } else {
        if (k < 0) { k = 0; while (k + 1 < n && o[k + 1]) k++; }
        fb.src = L.scenes[scene].imgs[k];
        note.textContent = (prefix(o) >= 0 ? 'Render, up to ' : 'This mix needs WebGL; showing up to ') + L.names[k].toLowerCase();
      }
    }
    boxes.forEach(function (b) { b.addEventListener('change', function () { clearInterval(timer); draw(); }); });
    document.querySelectorAll('[data-scene]').forEach(function (b) {
      b.addEventListener('click', function () {
        document.querySelectorAll('[data-scene]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        scene = +b.dataset.scene; draw();
      });
    });
    document.querySelectorAll('[data-all]').forEach(function (b) {
      b.addEventListener('click', function () { clearInterval(timer); boxes.forEach(function (x, i) { if (i) x.checked = b.dataset.all === 'on'; }); draw(); });
    });
    var build = document.querySelector('[data-build]');
    if (build) build.addEventListener('click', function () {
      clearInterval(timer); boxes.forEach(function (x, i) { if (i) x.checked = false; }); draw(); var k = 1;
      timer = setInterval(function () { if (k >= n) return clearInterval(timer); boxes[k].checked = true; k++; draw(); }, 1100);
    });
    draw();
  })();

  // 3D models: a still until asked, then Google's model-viewer (loaded on the models page only)
  document.querySelectorAll('.mv').forEach(function (box) {
    var b = box.querySelector('.mvbtn'); if (!b) return;
    b.addEventListener('click', function () {
      var mv = document.createElement('model-viewer');
      mv.setAttribute('src', box.dataset.src); mv.setAttribute('alt', box.dataset.name + ', 3D model');
      ['camera-controls', 'auto-rotate'].forEach(function (k) { mv.setAttribute(k, ''); });
      mv.setAttribute('shadow-intensity', '1'); mv.setAttribute('exposure', '1.05'); mv.setAttribute('touch-action', 'pan-y');
      mv.setAttribute('interaction-prompt', 'none'); mv.setAttribute('camera-orbit', '35deg 70deg auto');
      box.innerHTML = ''; box.appendChild(mv); box.classList.add('live');
    });
  });
})();
