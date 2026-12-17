/* 서라벌 탐방 — small tile engine (rendering, collision, tap-to-move, portals, minimap).
   Written for this game; it does not import the old life-design game code. */
(function () {
  'use strict';
  var U = SRB.U, T = 32;
  var E = {
    map: null, player: { x: 0, y: 0, dir: 0, anim: 0, moving: false }, avatar: 0,
    paused: true, keys: {}, pad: null, path: [], tapMark: null, zoom: 1,
    onDoor: null, onStairs: null, onTile: null, onMap: null, onNearChange: null
  };
  var cv, ctx, mini, mctx, miniBase = null, camera = { x: 0, y: 0 }, cache = {}, lastTile = '', ignoreTile = '', near = null, last = 0;

  E.init = function (canvas, miniCanvas) {
    cv = canvas; ctx = cv.getContext('2d'); mini = miniCanvas; mctx = mini.getContext('2d');
    window.addEventListener('resize', resize); resize();
    bindInput();
    requestAnimationFrame(frame);
  };
  function resize() {
    if (!cv) return;
    var w = cv.clientWidth || window.innerWidth, h = cv.clientHeight || window.innerHeight;
    // close-up: at least 2x on normal screens (characters were too small at 1x); 3x on tall (1080p+) screens
    E.zoom = h < 480 ? 1 : Math.max(2, Math.floor(h / 400));
    cv.width = Math.ceil(w / E.zoom); cv.height = Math.ceil(h / E.zoom);
    ctx.imageSmoothingEnabled = false;
  }
  E.resize = resize;

  E.getMap = function (id) {
    if (cache[id]) return Promise.resolve(cache[id]);
    return U.getJSON('data/maps/' + id + '.json').then(function (m) { cache[id] = m; return m; });
  };
  function walkable(m, tx, ty) {
    if (SRB.TH.cur && E.decorOf(m).block[tx + ',' + ty]) return false;
    return baseWalk(m, tx, ty);
  }
  function baseWalk(m, tx, ty) {
    return tx >= 1 && ty >= 1 && tx < m.width - 1 && ty < m.height - 1 && !m.solid[ty * m.width + tx];
  }
  E.walkable = function (tx, ty) { return E.map ? walkable(E.map, tx, ty) : false; };
  function nearestWalkable(m, tx, ty) {
    if (walkable(m, tx, ty)) return [tx, ty];
    for (var r = 1; r < 14; r++) for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
      if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
      if (walkable(m, tx + dx, ty + dy)) return [tx + dx, ty + dy];
    }
    return [m.spawn[0], m.spawn[1]];
  }
  E.loadMap = function (id, arrival) {
    return E.getMap(id).then(function (m) {
      E.map = m; miniBase = null; E.path = [];
      var a = nearestWalkable(m, (arrival || m.spawn)[0], (arrival || m.spawn)[1]);
      E.player.x = a[0] * T + 16; E.player.y = a[1] * T + 24;
      ignoreTile = a[0] + ',' + a[1]; lastTile = ignoreTile;
      if (E.onMap) E.onMap(m);
      return m;
    });
  };
  E.tileOf = function () { return [Math.floor(E.player.x / T), Math.floor(E.player.y / T)]; };

  /* ---------- input ---------- */
  function bindInput() {
    window.addEventListener('keydown', function (e) {
      if (E.paused || U.modalOpen()) return;
      var k = e.key;
      if (k === 'Enter' || k === ' ') { if (E.onAct) E.onAct(); e.preventDefault(); return; }
      E.keys[k.toLowerCase()] = true;
      if (/^arrow/i.test(k)) e.preventDefault();
    });
    window.addEventListener('keyup', function (e) { E.keys[e.key.toLowerCase()] = false; });
    window.addEventListener('blur', function () { E.keys = {}; E.pad = null; });
    var pad = U.$('pad'), padId = null;
    pad.addEventListener('pointerdown', function (e) {
      var b = e.target.closest ? e.target.closest('button') : e.target;
      if (!b || padId !== null) return;                  // first finger only
      padId = e.pointerId; E.pad = b.getAttribute('data-dir'); E.path = [];
      try { pad.setPointerCapture(e.pointerId); } catch (x) {}
      e.preventDefault();
    });
    function padUp(e) { if (e.pointerId === padId) { padId = null; E.pad = null; } }
    pad.addEventListener('pointerup', padUp); pad.addEventListener('pointercancel', padUp);
    pad.addEventListener('pointermove', function (e) {
      if (e.pointerId !== padId) return;
      var el = document.elementFromPoint(e.clientX, e.clientY);
      var d = el && el.getAttribute && el.getAttribute('data-dir'); if (d) E.pad = d;
    });
    var tapId = null;
    cv.addEventListener('pointerdown', function (e) { if (tapId === null) tapId = e.pointerId; });
    cv.addEventListener('pointerup', function (e) {
      if (e.pointerId !== tapId) return; tapId = null;
      if (E.paused || U.modalOpen() || !E.map) return;
      var r = cv.getBoundingClientRect();
      var wx = (e.clientX - r.left) / E.zoom + camera.x, wy = (e.clientY - r.top) / E.zoom + camera.y;
      E.walkTo(Math.floor(wx / T), Math.floor(wy / T));
    });
    cv.addEventListener('pointercancel', function () { tapId = null; });
  }

  /* ---------- tap-to-move (movement only; no guidance is drawn) ---------- */
  E.walkTo = function (tx, ty) {
    var m = E.map, goal = nearestWalkable(m, tx, ty), start = E.tileOf();
    var w = m.width, prev = new Int32Array(w * m.height).fill(-1), q = [start[1] * w + start[0]], head = 0;
    prev[q[0]] = q[0];
    var end = goal[1] * w + goal[0];
    while (head < q.length) {
      var cur = q[head++]; if (cur === end) break;
      var cx = cur % w, cy = (cur / w) | 0;
      var nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var i = 0; i < 4; i++) {
        var nx = cx + nb[i][0], ny = cy + nb[i][1], j = ny * w + nx;
        if (walkable(m, nx, ny) && prev[j] < 0) { prev[j] = cur; q.push(j); }
      }
    }
    if (prev[end] < 0) { U.toast('그곳으로는 갈 수 없어요.'); return; }
    var path = [];
    for (var n = end; n !== prev[n]; n = prev[n]) path.push([n % w, (n / w) | 0]);
    E.path = path.reverse();
    E.tapMark = { x: goal[0], y: goal[1], t: 0.45 };
  };

  /* ---------- update ---------- */
  function step(dt) {
    var m = E.map, p = E.player; if (!m) return;
    var dx = 0, dy = 0, k = E.keys;
    if (k.arrowleft || k.a || E.pad === 'left') dx -= 1;
    if (k.arrowright || k.d || E.pad === 'right') dx += 1;
    if (k.arrowup || k.w || E.pad === 'up') dy -= 1;
    if (k.arrowdown || k.s || E.pad === 'down') dy += 1;
    if (dx || dy) E.path = [];
    else if (E.path.length) {
      var t = E.path[0], tx = t[0] * T + 16, ty = t[1] * T + 24;
      var ddx = tx - p.x, ddy = ty - p.y;
      if (Math.abs(ddx) < 3 && Math.abs(ddy) < 3) { p.x = tx; p.y = ty; E.path.shift(); }
      else { dx = Math.abs(ddx) > 2 ? Math.sign(ddx) : 0; dy = Math.abs(ddy) > 2 ? Math.sign(ddy) : 0; }
    }
    p.moving = !!(dx || dy);
    if (p.moving) {
      var sp = 118 * dt;
      if (dx && dy && !E.path.length) { sp *= 0.7071; }
      var nx = p.x + dx * sp, ny = p.y + dy * sp;
      if (free(nx, p.y)) p.x = nx; else if (E.path.length) p.x = nx;
      if (free(p.x, ny)) p.y = ny; else if (E.path.length) p.y = ny;
      p.dir = dy > 0 ? 0 : dy < 0 ? 3 : dx < 0 ? 1 : 2;
      p.anim += dt * 8;
    } else p.anim = 0;
    var tile = Math.floor(p.x / T) + ',' + Math.floor(p.y / T);
    if (tile !== lastTile) {
      lastTile = tile;
      if (tile !== ignoreTile) { ignoreTile = ''; checkTile(); }
    }
    var n = nearest();
    if ((n && n.person) !== (near && near.person)) { near = n; if (E.onNearChange) E.onNearChange(n); }
    if (E.tapMark) { E.tapMark.t -= dt; if (E.tapMark.t <= 0) E.tapMark = null; }
  }
  function free(x, y) {
    var m = E.map;
    return walkable(m, Math.floor((x - 7) / T), Math.floor(y / T)) && walkable(m, Math.floor((x + 7) / T), Math.floor(y / T)) &&
      walkable(m, Math.floor(x / T), Math.floor((y - 6) / T));
  }
  function checkTile() {
    var m = E.map, t = E.tileOf();
    for (var i = 0; i < m.portals.length; i++) {
      var pt = m.portals[i];
      if (pt.type === 'door' && pt.x === t[0] && pt.y === t[1]) { E.path = []; E.keys = {}; E.pad = null; if (E.onDoor) E.onDoor(pt); return; }
      if (pt.type === 'stairs') for (var j = 0; j < pt.tiles.length; j++) if (pt.tiles[j][0] === t[0] && pt.tiles[j][1] === t[1]) {
        E.path = []; E.keys = {}; E.pad = null; if (E.onStairs) E.onStairs(pt); return;
      }
    }
    if (E.onTile) E.onTile(t[0], t[1]);
  }
  function nearest() {
    var m = E.map, p = E.player, best = null, bd = 1e9;
    (m.people || []).forEach(function (n) {
      var d = Math.hypot(n.x * T + 16 - p.x, n.y * T + 24 - p.y);
      if (d < 56 && d < bd) { bd = d; best = { person: n }; }
    });
    return best;
  }
  E.near = function () { return near; };
  E.leaveTile = function () { ignoreTile = lastTile; };

  /* ---------- draw ---------- */
  function atlas(index) {
    var I = U.images;
    if (index >= 65) return [I.details, index - 65];
    if (index >= 49) return [I.facilities, index - 49];
    if (index >= 33) return [I.furniture, index - 33];
    return [I.environment, index];
  }
  function drawObject(o) {
    var x = Math.round(o.x * T - camera.x), y = Math.round(o.y * T - camera.y);
    if (o.image) {
      var im = U.img(o.image); if (!im) return;
      if (o.src) ctx.drawImage(im, o.src[0], o.src[1], o.src[2], o.src[3], x, y, o.w, o.h);
      else ctx.drawImage(im, x, y, o.w, o.h);
      return;
    }
    if (o.asset === 0 || o.asset === 1) {            // trees: this season's leaves / blossoms / snow
      var tr = U.images['trees-' + U.season];
      if (tr) { var tw = tr.width / 2; ctx.drawImage(tr, o.asset * tw, 0, tw, tr.height, x, y, o.w, o.h); return; }
    }
    var a = atlas(o.asset); if (!a[0]) return;
    var cw = a[0].width / 4, ch = a[0].height / 4, j = a[1];
    ctx.drawImage(a[0], (j % 4) * cw, Math.floor(j / 4) * ch, cw, ch, x, y, o.w, o.h);
  }
  function drawActor(img, sx, sy, fx, fy) {
    if (!img) return;
    var x = Math.round(fx - camera.x - 16), y = Math.round(fy - camera.y - 44);
    ctx.drawImage(img, sx, sy, 32, 48, x, y, 32, 48);
    if (SRB.TH.cur) E.hat(ctx, img, sx, sy, x, y, img === U.images.avatars ? Math.floor(sy / 48) % 4 : 0);
  }
  /* ---------- 크리스마스: 산타 모자, 큰 트리, 전구 줄 ---------- */
  // r 빨강 d 그늘 l 밝은 빨강 w 흰 털 g 털 그늘
  var HAT = ['.......rr.....', '.....rllrr....', '....rllrrrr...', '...rllrrrrdd..', '...rlrrrrrddww', '..rllrrrrrrdwg', '.wwwwwwwwwwww.', '.gwwwwwwwwwwg.'];
  var HATC = { r: '#d3202f', d: '#96141f', l: '#f0584f', w: '#fffaf2', g: '#e4cfc6' }, heads = {};
  function headOf(img, sx, sy) {                         // 머리 꼭대기 줄과 가운데 (그림마다 한 번만 계산)
    var key = img.src + sx + ',' + sy; if (heads[key]) return heads[key];
    var c = document.createElement('canvas'); c.width = 32; c.height = 48;
    var x = c.getContext('2d'); x.drawImage(img, sx, sy, 32, 48, 0, 0, 32, 48);
    var d = x.getImageData(0, 0, 32, 48).data, top = -1, lo = 32, hi = 0;
    for (var j = 0; j < 48 && (top < 0 || j < top + 6); j++) {
      var n = 0; for (var i = 0; i < 32; i++) if (d[(j * 32 + i) * 4 + 3] > 120) { n++; if (top >= 0 || n > 3) { lo = Math.min(lo, i); hi = Math.max(hi, i); } }
      if (top < 0 && n > 5) top = j;
    }
    return (heads[key] = { top: Math.max(0, top), mid: Math.round((lo + hi) / 2) });
  }
  // 테마마다 머리 장식: 산타 모자, 갓·배씨댕기, 밀짚모자, 털모자, 학사모, 노란 모자. 국경일에는 손에 태극기.
  var N_ = '..............', HATS = {
    santa: HAT,
    gat: [N_, '.....kkkk.....', '.....kKkk.....', '....kkKkkk....', '....kkkkkk....', '.kkkkkkkkkkkk.', 'kkkkkkkkkkkkkk', N_],
    daenggi: [N_, N_, N_, '......yy......', '....rryyrr....', '...rrryyrrr...', '..rr......rr..', N_],
    straw: [N_, N_, '.....ssss.....', '....sSssss....', '....ssssss....', '....rrrrrr....', '.ssssssssssss.', 'sSsSsSsSsSsSsS'],
    beanie: ['......ww......', '.....wwww.....', '....rrrrrr....', '...rrlrrrdr...', '..rrlrrrrrdd..', '..rrrrrrrrdd..', '.wwwwwwwwwwww.', '.gwwwwwwwwwwg.'],
    cap: [N_, '......KK......', '...KKKKKKKK...', 'KKKKKKyyyyyyKK', '...kkkkkkkk.y.', '....kkkkkk..y.', '....kkkkkk..y.', N_],
    magnolia: [N_, '........ww.w..', '.......wWWww..', '........ppw...', '.........G....', N_, N_, N_],
    school: [N_, N_, '....yyyyyy....', '...yYyyyyyy...', '...yYyyyyyy...', '...bbbbbbbb...', '..yyyyyyyyyyyy', N_]
  };
  HATC.W = '#fffaf4'; HATC.p = '#f0a4c4'; HATC.G = '#2d6b3a'; HATC.k = '#2c2630'; HATC.K = '#4c4454'; HATC.y = '#ffcf3c'; HATC.Y = '#ffe58a'; HATC.s = '#e8c878'; HATC.S = '#cfa856'; HATC.b = '#2c5aa0';
  E.hat = function (c, img, sx, sy, x, y, dir) {
    var h = headOf(img, sx, sy), flip = dir === 2, kind = SRB.TH.cur.hat;       // 오른쪽을 볼 때는 방울이 뒤(왼쪽)로
    if (kind === 'flag') {                               // 손에 든 태극기
      var fl = U.images['theme-samil'] || U.images['theme-liberation'], fx = flip ? x + 1 : x + 24;
      c.fillStyle = '#7a4e30'; c.fillRect(flip ? fx + 8 : fx, y + h.top + 6, 1, 22);
      if (fl) { c.imageSmoothingEnabled = true; c.drawImage(fl, 131, 4, 21, 14, flip ? fx - 3 : fx + 1, y + h.top + 6, 11, 8); c.imageSmoothingEnabled = false; }
      return;
    }
    var P = HATS[kind === 'hanbok' ? (img === U.images.avatars ? 'daenggi' : 'gat') : kind];
    for (var j = 0; j < P.length; j++) for (var i = 0; i < 14; i++) {
      var k = HATC[P[j].charAt(flip ? 13 - i : i)]; if (!k) continue;
      c.fillStyle = k; c.fillRect(x + h.mid - 7 + i, y + Math.max(0, h.top - 4) + j, 1, 1);
    }
  };
  // xmas-decor.png 안의 자리 [x, y, 너비, 높이] (tools/xmas_art.py DECOR와 같게)
  var SPR = { snowman: [0, 0, 40, 48], santa: [40, 0, 40, 48], gifts: [80, 0, 48, 32], cane: [128, 0, 24, 40], lamp: [152, 0, 24, 80],
    deer: [176, 0, 48, 52], sleigh: [0, 80, 80, 48], tree: [80, 48, 44, 64], bells: [128, 80, 40, 36] };
  // 장식 하나: (x, y)는 바닥 가운데, s는 배율, t를 주면 전구가 반짝임
  E.decor = function (c, n, x, y, s, t) {
    var big = n === 'big', r = big ? [0, 0, 144, 200] : SPR[n], im = U.images[big ? SRB.TH.big(SRB.TH.id) : SRB.TH.sheet(SRB.TH.id)]; if (!im) return;
    var th = SRB.TH.cur;
    var lx = Math.round(x - r[2] * s / 2), ly = Math.round(y - r[3] * s);
    c.drawImage(im, r[0], r[1], r[2], r[3], lx, ly, Math.round(r[2] * s), Math.round(r[3] * s));
    if (t == null) return;
    if (big && s === 1 && SRB.TH.id === 'christmas') { treeGlow(c, lx, ly, t); return; }
    if (n === 'lamp') {
      if (th.line !== 'bulb' && th.line !== 'lantern') return;
      c.fillStyle = '#ffd98a'; c.globalAlpha = 0.2 + 0.05 * Math.sin(t * 2 + x);
      c.beginPath(); c.arc(x, ly + (th.line === 'lantern' ? 22 : 13) * s, 18 * s, 0, 7); c.fill(); c.globalAlpha = 1;
    } else if (th.twinkle && (n === 'tree' || big)) {
      var H = r[3] * s, n2 = big ? 22 : 9;
      for (var i = 0; i < n2; i++) {
        var u = 0.18 + (i * 0.37) % 0.56;
        c.globalAlpha = Math.max(0, Math.sin(t * 2.6 + i * 1.7 + x)); c.fillStyle = BULB[i % 4];
        c.fillRect(Math.round(x + Math.sin(i * 2.4) * u * H * 0.3), Math.round(ly + u * H), 2 * Math.ceil(s / 2), 2 * Math.ceil(s / 2));
      }
      c.globalAlpha = 1;
    }
  };
  E.wire = function (c, x0, y0, x1, y1, sag, t) {        // 두 점 사이에 늘어진 전구 줄
    var n = Math.abs(x1 - x0), k = 0;
    for (var i = 0; i <= n; i++) {
      var u = i / n, x = Math.round(x0 + (x1 - x0) * u), y = Math.round(y0 + (y1 - y0) * u + sag * 4 * u * (1 - u));
      if (SRB.TH.id !== 'christmas') { c.fillStyle = '#5a4c44'; c.fillRect(x, y, 1, 1); if (i % 14 === 7) pendant(c, x, y, 1, k++, t); continue; }
      c.fillStyle = '#1e4d31'; c.fillRect(x, y, 1, 2);
      if (i % 11 !== 5) continue;
      var on = Math.sin(t * 2.2 + k * 1.9 + y0) > -0.35; c.fillStyle = BULB[k++ % 4];
      if (on) { c.globalAlpha = 0.25; c.beginPath(); c.arc(x + 1, y + 4, 5, 0, 7); c.fill(); }
      c.globalAlpha = on ? 1 : 0.5; c.fillRect(x, y + 2, 2, 3); c.globalAlpha = 1;
    }
  };
  // 교정 장식 자리 [이름, 칸 x, 칸 y, 막는 칸 수]
  var YARD = [['big', 70, 56, 2], ['big', 50, 66, 2], ['big', 84, 57, 2],
    ['lamp', 60, 58, 1], ['lamp', 68, 58, 1], ['lamp', 60, 62, 1], ['lamp', 68, 62, 1], ['lamp', 60, 66, 1], ['lamp', 68, 66, 1], ['lamp', 60, 70, 1], ['lamp', 68, 70, 1],
    ['tree', 60, 60, 1], ['tree', 68, 60, 1], ['tree', 60, 64, 1], ['tree', 68, 64, 1], ['tree', 60, 68, 1], ['tree', 68, 68, 1],
    ['cane', 61, 53, 1], ['cane', 67, 53, 1], ['cane', 58, 56, 1], ['cane', 75, 56, 1],
    ['santa', 68, 55, 1], ['gifts', 58, 54, 1], ['snowman', 54, 56, 1], ['snowman', 52, 58, 1], ['tree', 49, 56, 1], ['gifts', 73, 58, 1],
    ['sleigh', 74, 62, 2], ['deer', 77, 62, 1], ['deer', 79, 62, 1], ['snowman', 72, 66, 1], ['tree', 74, 68, 1], ['gifts', 53, 68, 1], ['snowman', 47, 67, 1],
    ['tree', 46, 61, 1], ['tree', 44, 66, 1], ['cane', 55, 63, 1], ['cane', 57, 71, 1], ['gifts', 64, 73, 1], ['santa', 62, 73, 1], ['snowman', 66, 73, 1],
    ['lamp', 80, 53, 1], ['tree', 83, 53, 1], ['lamp', 87, 53, 1], ['snowman', 90, 53, 1], ['lamp', 94, 53, 1], ['tree', 97, 53, 1], ['lamp', 101, 53, 1], ['gifts', 104, 54, 1],
    ['tree', 88, 47, 1], ['cane', 89, 43, 1], ['tree', 88, 40, 1], ['tree', 94, 48, 1], ['cane', 94, 44, 1], ['tree', 94, 40, 1]];
  // 전구 줄을 거는 가로등 짝
  var STRING = [[60, 58, 68, 58], [60, 62, 68, 62], [60, 66, 68, 66], [60, 70, 68, 70], [80, 53, 87, 53], [87, 53, 94, 53], [94, 53, 101, 53]];
  E.YARD = YARD; E.STRING = STRING;
  // 지도마다 장식 자리 정하기: 문·계단·사람 옆은 비우고, 걸을 수 있는 칸에만 놓는다
  E.decorOf = function (m) {
    if (m.xmas) return m.xmas;
    var out = { list: [], block: {} }, busy = {}; m.xmas = out;
    function keep(x, y, r) { for (var a = -r; a <= r; a++) for (var b = -r; b <= r; b++) busy[(x + a) + ',' + (y + b)] = 1; }
    (m.portals || []).forEach(function (p) { (p.tiles || [[p.x, p.y]]).forEach(function (t) { keep(t[0], t[1], p.signed ? 1 : 2); }); });
    (m.people || []).forEach(function (p) { keep(p.x, p.y, 1); });
    keep(m.spawn[0], m.spawn[1], 1);
    function put(n, x, y, w) {
      for (var i = 0; i < w; i++) if (busy[(x + i) + ',' + y] || out.block[(x + i) + ',' + y] || !baseWalk(m, x + i, y)) return false;
      for (i = 0; i < w; i++) out.block[(x + i) + ',' + y] = 1;
      out.list.push({ n: n, x: (x + w / 2) * T, y: y * T + 30 }); return true;
    }
    var i, x, y, k = 0, SEQ = ['tree', 'gifts', 'snowman', 'tree', 'cane', 'santa'];
    if (m.kind === 'outside') YARD.forEach(function (d) { put(d[0], d[1], d[2], d[3]); });
    else if (m.kind === 'floor') {
      var wall = { 105: 1, 106: 1, 113: 1, 114: 1 }, next = 0;
      for (x = 0; x < m.width; x++) {                    // 본관 복도: 위쪽 벽 앞
        if (x < next || !wall[m.tiles[10 * m.width + x]] || !baseWalk(m, x, 12) || !baseWalk(m, x, 13)) continue;
        if (put(SEQ[k % 6], x, 11, 1)) { k++; next = x + 3; }
      }
      for (y = 16, next = 0; y < m.height - 8; y++) {     // 서쪽 동 복도: 창가
        if (y < next || m.tiles[y * m.width + 10] !== 128 || !baseWalk(m, 12, y) || !baseWalk(m, 13, y)) continue;
        if (put(SEQ[k % 6], 11, y, 1)) { k++; next = y + 4; }
      }
    } else {                                             // 교실: 구석마다 트리·선물
      var at = [[23, 22], [8, 22], [23, 12], [8, 12], [23, 18], [8, 18]], kind = ['tree', 'snowman', 'tree', 'gifts'];
      for (i = 0; i < at.length && k < 4; i++) if (put(kind[k], at[i][0], at[i][1], 1)) k++;
    }
    return out;
  };
  E.unstick = function () {                              // 계절이 바뀌어 장식과 겹치면 옆 칸으로
    if (!E.map) return; var t = E.tileOf();
    if (walkable(E.map, t[0], t[1])) return;
    var a = nearestWalkable(E.map, t[0], t[1]); E.player.x = a[0] * T + 16; E.player.y = a[1] * T + 24; E.path = [];
  };
  // 학교 벽·복도 벽의 줄 장식: 움직이지 않으므로 테마마다 한 번만 그려 둔다 (크리스마스는 그림에 이미 있음)
  var facade = null, wallStrip = null, stripFor = '';
  function strips() {
    if (stripFor === SRB.TH.id) return; stripFor = SRB.TH.id;
    facade = document.createElement('canvas'); facade.width = 980; facade.height = 120; var c = facade.getContext('2d');
    [[0, 620, 2], [684, 962, 2], [0, 252, 86], [380, 620, 86], [740, 962, 86]].forEach(function (r) {
      var n = Math.round((r[1] - r[0]) / 70), w = (r[1] - r[0]) / n; for (var i = 0; i < n; i++) E.wire(c, Math.round(r[0] + i * w), r[2], Math.round(r[0] + (i + 1) * w), r[2], 7, 1);
    });
    wallStrip = document.createElement('canvas'); wallStrip.width = 160; wallStrip.height = 18; c = wallStrip.getContext('2d');
    for (var j = 0; j < 5; j++) { E.wire(c, j * 32, 0, j * 32 + 32, 0, 2, 1); }
  }
  function strings(m, t) {                               // 가로등 사이·교실 벽의 전구 줄
    if (m.kind === 'outside') STRING.forEach(function (s) {
      var ya = s[1] * T - 40 - camera.y; if (ya < -40 || ya > cv.height + 20) return;
      var xa = s[0] * T + 16 - camera.x, xb = s[2] * T + 16 - camera.x; if (xb < 0 || xa > cv.width) return;
      E.wire(ctx, xa, ya, xb, ya, 9, t);
    });
    else if (m.kind === 'room') for (var i = 0; i < 4; i++) E.wire(ctx, (8 + i * 4) * T - camera.x, 8 * T + 3 - camera.y, (12 + i * 4) * T - camera.x, 8 * T + 3 - camera.y, 5, t);
  }
  var BULB = ['#ff5a4f', '#ffd25a', '#fff1cf', '#ff9a3c'];
  E.lights = function (c, W, y, span, sag, size, t) {    // 화면 위쪽 전구 줄 (반짝임)
    var n = Math.ceil(W / span), k = 0;
    for (var i = 0; i < n; i++) for (var x = 0; x < span; x += size) {
      var u = x / span, yy = Math.round((y + sag * 4 * u * (1 - u)) / size) * size, px = i * span + x;
      if (SRB.TH.id !== 'christmas') {
        c.fillStyle = '#6a5a50'; c.fillRect(px, yy, size, Math.max(1, size / 2));
        if ((x / size) % 12 === 5) pendant(c, px, yy, size, k++, t);
        continue;
      }
      c.fillStyle = (x / size) % 2 ? '#1e4d31' : '#2f6b45'; c.fillRect(px, yy, size, size); c.fillRect(px, yy + size, size, size);
      if ((x / size) % 9 === 4) {
        var on = Math.sin(t * 2.2 + k * 1.9) > -0.35; c.fillStyle = BULB[k++ % 4];
        if (on) { c.globalAlpha = 0.22; c.beginPath(); c.arc(px + size, yy + size * 3.5, size * 4, 0, 7); c.fill(); }
        c.globalAlpha = on ? 1 : 0.55; c.fillRect(px, yy + size * 2, size * 2, size * 3); c.globalAlpha = 1;
      }
    }
  };
  // 줄에 다는 것: 전구 · 삼각 깃발 · 태극기 · 청사초롱
  function pendant(c, x, y, z, k, t) {
    var th = SRB.TH.cur, col = th.cols[k % th.cols.length], i;
    if (th.line === 'flag') {
      var im = U.images[SRB.TH.sheet(SRB.TH.id)];
      if (k % 2 === 0 && im) { c.imageSmoothingEnabled = z < 2; c.drawImage(im, 132, 4, 20, 14, x - 4 * z, y + z, 10 * z, 7 * z); c.imageSmoothingEnabled = false; return; }
      c.fillStyle = col; for (i = 0; i < 5; i++) c.fillRect(x - (4 - i) * z, y + (1 + i) * z, (9 - i * 2) * z, z);
    } else if (th.line === 'lantern') {
      c.globalAlpha = 0.2; c.fillStyle = '#ffd98a'; c.beginPath(); c.arc(x + z, y + 5 * z, 6 * z, 0, 7); c.fill(); c.globalAlpha = 1;
      c.fillStyle = '#b5761c'; c.fillRect(x - z, y + z, 4 * z, z); c.fillRect(x - z, y + 8 * z, 4 * z, z);
      c.fillStyle = '#d8323c'; c.fillRect(x - 2 * z, y + 2 * z, 6 * z, 3 * z); c.fillStyle = '#2a5cae'; c.fillRect(x - 2 * z, y + 5 * z, 6 * z, 3 * z);
      c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(x - z, y + 2 * z, z, 6 * z); c.fillStyle = '#f3b93c'; c.fillRect(x, y + 9 * z, z, 2 * z);
    } else if (th.line === 'bulb') {
      var on = Math.sin(t * 2.2 + k * 1.9) > -0.35; c.fillStyle = col;
      if (on) { c.globalAlpha = 0.25; c.beginPath(); c.arc(x + z, y + 4 * z, 5 * z, 0, 7); c.fill(); }
      c.globalAlpha = on ? 1 : 0.6; c.fillRect(x, y + z, 2 * z, 4 * z); c.globalAlpha = 1;
    } else {
      c.fillStyle = col; for (i = 0; i < 7; i++) c.fillRect(x - (4 - Math.ceil(i / 2)) * z, y + (1 + i) * z, (9 - Math.ceil(i / 2) * 2) * z, z);
    }
  }
  // 하늘에 떠 있는 것: 달·해·연·비둘기(그림), 불꽃, 풍선. (x, y, w, h)는 그릴 자리
  E.sky = function (c, x, y, w, h, t, s) {
    var th = SRB.TH.cur; if (!th) return;
    var i, j;
    if (th.fx === 'fireworks') for (i = 0; i < 4; i++) {
      var u = ((t * 0.45 + i * 0.27) % 1), n = Math.floor(t * 0.45 + i * 0.27), bx = x + w * (i % 2 ? 0.84 + (n * 7 % 5) * 0.02 : 0.08 + (n * 3 % 5) * 0.02), by = y + h * (0.2 + (n * 5 + i * 3) % 4 * 0.07), R = Math.min(w, h) * 0.12 * Math.sqrt(u);
      c.globalAlpha = Math.max(0, 1 - u * u); c.fillStyle = th.cols[(n + i) % th.cols.length];
      for (j = 0; j < 18; j++) { var a = j * Math.PI / 9, r = R * (j % 2 ? 1 : 0.6); c.fillRect(Math.round(bx + Math.cos(a) * r), Math.round(by + Math.sin(a) * r + u * u * 14), 2 * s, 2 * s); }
      c.globalAlpha = 1;
    }
    if (th.fx === 'balloons') for (i = 0; i < 7; i++) {
      var v = (t * 0.035 + i / 7) % 1, px = x + w * (i % 2 ? 0.07 : 0.9) + Math.sin(t * 0.8 + i * 2) * 12 + (i % 3 - 1) * w * 0.03, py = y + h * (1 - v), q = 9 * s;
      c.globalAlpha = Math.min(1, v * 6, (1 - v) * 6); c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(px, py + q); c.lineTo(px + Math.sin(t + i) * 4, py + q * 3); c.stroke();
      c.fillStyle = th.cols[i % th.cols.length]; c.beginPath(); c.arc(px, py, q, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(Math.round(px - q * 0.5), Math.round(py - q * 0.5), 3 * s, 3 * s); c.globalAlpha = 1;
    }
    if (th.air) th.air[2].forEach(function (p, k) {
      var z = Math.max(1, Math.round(th.air[1] * s / 2)), bob = Math.sin(t * 1.1 + k * 2) * 5 * s, moon = SRB.TH.id === 'chuseok';
      var ax = x + w * p[0] + (moon ? 0 : Math.sin(t * 0.7 + k) * 5), ay = y + h * p[1] + (moon ? 0 : bob);
      if (moon) { c.globalAlpha = 0.16; c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(ax, ay - 18 * z, 24 * z, 0, 7); c.fill(); c.globalAlpha = 1; }
      E.decor(c, th.air[0], ax, ay, z);
    });
  };
  function treeGlow(c, x, y, t) {                        // 큰 트리의 반짝이는 전구와 별빛
    c.globalAlpha = 0.16 + 0.07 * Math.sin(t * 2); c.fillStyle = '#ffd98a';
    c.beginPath(); c.arc(x + 72, y + 8, 20, 0, 7); c.fill();
    for (var i = 0; i < 22; i++) {
      var h = 30 + (i * 37) % 140, w = (h - 8) * 0.34, px = x + 72 + Math.sin(i * 2.4) * w;
      c.globalAlpha = Math.max(0, Math.sin(t * 2.6 + i * 1.7)); c.fillStyle = BULB[i % 4]; c.fillRect(Math.round(px), y + h, 2, 2);
    }
    c.globalAlpha = 1;
  }
  E.treeGlow = treeGlow;
  function label(text, x, y, strong) {
    ctx.font = (strong ? 'bold ' : '') + '12px "Malgun Gothic","Apple SD Gothic Neo",sans-serif';
    var w = ctx.measureText(text).width + 10, lx = Math.round(x - camera.x - w / 2), ly = Math.round(y - camera.y);
    ctx.fillStyle = SRB.TH.cur ? (strong ? SRB.TH.cur.strong : SRB.TH.cur.weak) : strong ? 'rgba(150,72,58,0.93)' : 'rgba(70,60,82,0.85)'; ctx.fillRect(lx, ly - 13, w, 17);
    ctx.fillStyle = '#fff'; ctx.fillText(text, lx + 5, ly);
  }
  // teal room plate above a door (like the real signs in the corridor)
  function sign(text, x, y) {
    ctx.font = 'bold 9px "Malgun Gothic","Apple SD Gothic Neo",sans-serif';
    var w = Math.ceil(ctx.measureText(text).width) + 8, lx = Math.round(x - camera.x - w / 2), ly = Math.round(y - camera.y);
    var red = SRB.TH.cur;
    ctx.fillStyle = red ? red.weak : '#0f5f5c'; ctx.fillRect(lx - 1, ly - 1, w + 2, 15);
    ctx.fillStyle = red ? red.strong : '#17837f'; ctx.fillRect(lx, ly, w, 13);
    ctx.fillStyle = red ? red.gold : '#5fb8b2'; ctx.fillRect(lx, ly, w, 1);
    ctx.fillStyle = '#fff'; ctx.fillText(text, lx + 4, ly + 10);
  }
  function draw() {
    var m = E.map; if (!m) return;
    var p = E.player, W = cv.width, H = cv.height;
    camera.x = m.width * T <= W ? (m.width * T - W) / 2 : Math.max(0, Math.min(m.width * T - W, p.x - W / 2));
    camera.y = m.height * T <= H ? (m.height * T - H) / 2 : Math.max(0, Math.min(m.height * T - H, p.y - H * 0.55));
    camera.x = Math.round(camera.x); camera.y = Math.round(camera.y);
    ctx.fillStyle = '#263b3c'; ctx.fillRect(0, 0, W, H);
    var terr = U.img('terrain'), inter = U.img('interior-tiles');
    var x0 = Math.max(0, Math.floor(camera.x / T)), y0 = Math.max(0, Math.floor(camera.y / T));
    var x1 = Math.min(m.width, Math.ceil((camera.x + W) / T) + 1), y1 = Math.min(m.height, Math.ceil((camera.y + H) / T) + 1);
    for (var ty = y0; ty < y1; ty++) for (var tx = x0; tx < x1; tx++) {
      if (tx < 0 || ty < 0) continue;
      var t = m.tiles[ty * m.width + tx];
      if (t >= 100) ctx.drawImage(inter, (t - 100) * T, 0, T, T, tx * T - camera.x, ty * T - camera.y, T, T);
      else ctx.drawImage(terr, t * T, 0, T, T, tx * T - camera.x, ty * T - camera.y, T, T);
    }
    var list = [], signs = [];
    m.objects.forEach(function (o) {
      if (o.sign) { signs.push(o); return; }
      if (o.x * T > camera.x + W || o.y * T > camera.y + H || o.x * T + o.w < camera.x || o.y * T + o.h < camera.y) return;
      list.push({ y: o.ground ? -1e9 : (o.sortY != null ? o.sortY * T : o.y * T + o.h - 8), o: o });
    });
    (m.people || []).forEach(function (n) {
      var v = n.variant % 35;
      list.push({ y: n.y * T + 24, fn: function () { drawActor(U.images.npcs, (v % 7) * 32, Math.floor(v / 7) * 48, n.x * T + 16, n.y * T + 24); } });
    });
    var now = performance.now() / 1000, xm = !!SRB.TH.cur;
    if (xm && SRB.TH.id !== 'christmas') {
      strips();
      if (m.kind === 'outside') list.push({ y: 49.97 * T, fn: function () { ctx.drawImage(facade, 1612 - camera.x, 1420 - camera.y); } });
    }
    if (xm) E.decorOf(m).list.forEach(function (d) {
      if (d.x < camera.x - 80 || d.x > camera.x + W + 80 || d.y < camera.y || d.y > camera.y + H + 200) return;
      list.push({ y: d.y - 4, fn: function () { E.decor(ctx, d.n, d.x - camera.x, d.y - camera.y, 1, now); } });
    });
    list.push({ y: p.y, fn: function () {
      ctx.fillStyle = 'rgba(36,55,47,0.27)'; ctx.beginPath(); ctx.ellipse(p.x - camera.x, p.y - camera.y, 11, 4, 0, 0, 7); ctx.fill();
      drawActor(U.images.avatars, (p.moving ? Math.floor(p.anim) % 4 : 0) * 32, (E.avatar * 4 + p.dir) * 48, p.x, p.y);
    } });
    list.sort(function (a, b) { return a.y - b.y; });
    list.forEach(function (it) { if (it.o) drawObject(it.o); else it.fn(); });
    if (xm && SRB.TH.id !== 'christmas' && m.kind === 'floor') {
      for (ty = y0; ty < y1; ty++) for (tx = x0; tx < x1; tx++) {
        var wt = m.tiles[ty * m.width + tx];
        if (wt === 105 || wt === 106 || wt === 113 || wt === 114) ctx.drawImage(wallStrip, (tx % 5) * T, 0, T, 18, tx * T - camera.x, ty * T + 1 - camera.y, T, 18);
      }
    }
    if (xm) strings(m, now);
    signs.forEach(function (o) {
      if (o.x * T > camera.x - 80 && o.x * T < camera.x + W + 80 && o.y * T > camera.y - 20 && o.y * T < camera.y + H) sign(o.sign, o.x * T, o.y * T);
    });
    if (E.tapMark) {
      ctx.strokeStyle = 'rgba(255,255,255,' + Math.min(1, E.tapMark.t * 3) + ')'; ctx.lineWidth = 2;
      ctx.strokeRect(E.tapMark.x * T + 6 - camera.x, E.tapMark.y * T + 6 - camera.y, 20, 20);
    }
    // door / stair / person name tags near the player
    m.portals.forEach(function (pt) {
      if (pt.signed) return;                       // the teal sign already names this door
      var px = (pt.type === 'door' ? pt.x : pt.tiles[0][0]) * T + 16, py = (pt.type === 'door' ? pt.y : pt.tiles[0][1]) * T + 4;
      if (Math.abs(px - p.x) > 260 || Math.abs(py - p.y) > 200) return;
      label(pt.type === 'door' ? pt.label : pt.name, px, py, pt.type !== 'door');
    });
    (m.people || []).forEach(function (n) {
      if (Math.abs(n.x * T - p.x) < 220 && Math.abs(n.y * T - p.y) < 180) label(n.name, n.x * T + 16, n.y * T - 26);
    });
    if (m.kind === 'outside') weather(W, H);
    if (xm) {
      if (SRB.TH.id === 'christmas') { ctx.fillStyle = m.kind === 'outside' ? 'rgba(255,140,90,0.03)' : 'rgba(255,110,60,0.06)'; ctx.fillRect(0, 0, W, H); }
      E.lights(ctx, W, 0, 90, 5, 1, performance.now() / 1000);
    }
    if (E.extraDraw) E.extraDraw(ctx, camera);
    drawMini();
  }
  function drawMini() {
    var m = E.map, w = mini.width, h = mini.height;
    if (!miniBase) {
      miniBase = document.createElement('canvas'); miniBase.width = w; miniBase.height = h;
      var o = miniBase.getContext('2d'), colors = m.minimapColors || {}, sc = m.kind === 'outside' && MINI[U.season];
      if (sc) { var c2 = {}; for (var ck in colors) c2[ck] = colors[ck]; for (ck in sc) c2[ck] = sc[ck]; colors = c2; }
      o.fillStyle = '#536254'; o.fillRect(0, 0, w, h);
      var s = Math.min(w / m.width, h / m.height), ox = (w - m.width * s) / 2, oy = (h - m.height * s) / 2;
      for (var y = 0; y < m.height; y++) for (var x = 0; x < m.width; x++) {
        var j = y * m.width + x, key = (m.solid[j] ? 's' : 'w') + m.tiles[j];
        var c = colors[key] || (m.solid[j] ? null : '#e8dfc8');
        if (!c) continue;
        o.fillStyle = c; o.fillRect(ox + x * s, oy + y * s, Math.ceil(s), Math.ceil(s));
      }
      if (SRB.TH.cur) E.decorOf(m).list.forEach(function (d) {    // 작은 지도에도 트리 점
        if (d.n !== 'tree' && d.n !== 'big') return;
        var r = d.n === 'big' ? 5 : 3; o.fillStyle = '#1f6b3d'; o.fillRect(ox + d.x / T * s - r / 2, oy + d.y / T * s - r, r, r);
        o.fillStyle = '#f3b93c'; o.fillRect(ox + d.x / T * s - 0.5, oy + d.y / T * s - r - 1, 1.5, 1.5);
      });
      miniBase.s = s; miniBase.ox = ox; miniBase.oy = oy;
    }
    mctx.drawImage(miniBase, 0, 0);
    mctx.fillStyle = '#fff8e0'; mctx.strokeStyle = '#96483a'; mctx.lineWidth = 2;
    mctx.beginPath(); mctx.arc(miniBase.ox + E.player.x / T * miniBase.s, miniBase.oy + E.player.y / T * miniBase.s, 3.5, 0, 7);
    mctx.fill(); mctx.stroke();
  }
  /* ---------- 계절 날씨: 봄 꽃잎, 여름 햇살, 가을 낙엽, 겨울 눈 (outdoors only) ---------- */
  var MINI = {
    spring: { w0: '#93b97c', s0: '#5d7a55' }, summer: { w0: '#6c9a5c', s0: '#3f5f3e' },
    autumn: { w0: '#aca56c', s0: '#8a5a3a', w48: '#e2d3b0' }, winter: { w0: '#e6edf3', s0: '#b9c6cf', w48: '#eef2f6', w49: '#dfe5ea' },
    christmas: { w0: '#f5ece5', s0: '#2f6b45', w48: '#f7eee6', w49: '#ecdfd6' }
  };
  var FALL = {
    spring: { n: 34, c: ['#f7c4d4', '#fbd9e4', '#f3a9c0', '#fff'], vy: [14, 26], sway: 22, size: [2, 3] },
    summer: { n: 14, c: ['rgba(255,250,200,0.9)', 'rgba(255,255,255,0.8)'], vy: [-5, 5], sway: 8, size: [1, 2], glint: true },
    autumn: { n: 26, c: ['#c8502c', '#e08a2c', '#e6b83a', '#9b3f24'], vy: [18, 32], sway: 26, size: [2, 3] },
    winter: { n: 70, c: ['#fff', '#f2f7ff', '#e6eefa'], vy: [16, 34], sway: 12, size: [1, 3] },
    christmas: { n: 70, c: ['#fff', '#fff6ea', '#ffe9c4'], vy: [14, 30], sway: 14, size: [1, 3] }
  };
  var flakes = [], flakeSeason = '', lastW = 0;
  function fallNow() {                                   // 테마에 정해 둔 꽃잎·색종이가 있으면 그것을 (게임 화면은 배율이 있어 크기 절반)
    var f = SRB.TH.cur && SRB.TH.cur.fall; if (!f) return FALL[U.season];
    if (!f.game) f.game = { n: f.n, c: f.c, vy: [f.vy[0] / 2, f.vy[1] / 2], sway: f.sway / 2, size: [2, 3], petal: true };
    return f.game;
  }
  function seed(f, W, H, top) {
    var sp = fallNow();
    f.x = Math.random() * W; f.y = top ? -4 : Math.random() * H;
    f.vy = sp.vy[0] + Math.random() * (sp.vy[1] - sp.vy[0]); f.ph = Math.random() * 6.3;
    f.s = sp.size[0] + Math.floor(Math.random() * (sp.size[1] - sp.size[0] + 1));
    f.c = sp.c[Math.floor(Math.random() * sp.c.length)]; f.life = 2 + Math.random() * 3;
    return f;
  }
  function weather(W, H) {
    var sp = fallNow(); if (!sp) return;
    var n = Math.min(90, Math.round(sp.n * W * H / 160000));
    if (flakeSeason !== U.season || lastW !== W) { flakes = []; flakeSeason = U.season; lastW = W; }
    while (flakes.length < n) flakes.push(seed({}, W, H, false));
    flakes.length = n;
    var dt = E.weatherDt || 0.016, t = performance.now() / 1000;
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      if (sp.glint) {                                  // summer: slow twinkling sunlight specks
        f.life -= dt; f.y += f.vy * dt;
        if (f.life <= 0) seed(f, W, H, false);
        ctx.globalAlpha = Math.max(0, Math.sin(f.life * 1.6)) * 0.8;
        ctx.fillStyle = f.c; ctx.fillRect(Math.round(f.x), Math.round(f.y), f.s, f.s);
        if (f.s > 1) { ctx.fillRect(Math.round(f.x) - 1, Math.round(f.y) + 0.5, f.s + 2, 1); }
        continue;
      }
      f.y += f.vy * dt; f.x += Math.sin(t * 1.3 + f.ph) * sp.sway * dt;
      if (f.y > H + 4 || f.x < -6 || f.x > W + 6) seed(f, W, H, true);
      ctx.fillStyle = f.c;
      if (!sp.petal && (U.season === 'winter' || U.season === 'christmas')) ctx.fillRect(Math.round(f.x), Math.round(f.y), f.s, f.s);
      else {                                           // petal / leaf: flips as it falls
        var flip = Math.abs(Math.sin(t * 2.2 + f.ph));
        ctx.fillRect(Math.round(f.x), Math.round(f.y), Math.max(1, Math.round(f.s * 1.5 * flip)), f.s);
      }
    }
    ctx.globalAlpha = 1;
    if (U.season === 'summer') { ctx.fillStyle = 'rgba(255,214,120,0.06)'; ctx.fillRect(0, 0, W, H); }
    else if (U.season === 'winter') { ctx.fillStyle = 'rgba(200,220,255,0.07)'; ctx.fillRect(0, 0, W, H); }
  }
  E.seasonChanged = function () { miniBase = null; flakes = []; stripFor = ''; };

  function frame(t) {
    var dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; E.weatherDt = dt;
    if (!E.paused && !U.modalOpen()) step(dt);
    if (E.map && !E.hidden) draw();
    requestAnimationFrame(frame);
  }
  SRB.E = E;
})();
