/* 서라벌 탐방 — 선생님 관리자 수정 모드 (1~4층 실 이름·위치·크기).
   처음 화면 [관리자] → 비밀번호 '서라벌여자중학교' → 수정 화면.
   저장하면 data/layout-edits.json을 공개 저장소(srbschoolex)에 커밋하고, GitHub Actions가 지도·게임 맵을 다시 만든다.
   Plain ES5 + pointer events (same touch style as the game) for the Flip2 built-in browser. */
(function () {
  'use strict';
  var U = SRB.U, ED = { open: false };
  var ROWS = [
    { wing: 'main', side: 'inner', name: '본관 · 운동장 쪽', hint: '꺾임부 → 동쪽 끝' },
    { wing: 'main', side: 'outer', name: '본관 · 바깥쪽', hint: '꺾임부 → 동쪽 끝' },
    { wing: 'west', side: 'inner', name: '서쪽 동 · 운동장 쪽', hint: '꺾임부 → 남쪽 끝' },
    { wing: 'west', side: 'outer', name: '서쪽 동 · 바깥쪽', hint: '꺾임부 → 남쪽 끝' }
  ];
  var CAT_COLOR = { classroom: '#eed6b2', office: '#c0d2e6', special: '#cce0ba', care: '#f0cec8', service: '#cecac4', restroom: '#b0c4cc', lobby: '#dad8d2' };
  var layout = null, floors = null, floor = 1, sel = null, undo = [], redo = [], changes = 0, root = null, savedStamp = '';

  // short message in the footer (the game toast lives on the hidden game screen)
  var sayT = 0;
  function say(t) { var s = U.$('edStatus'); if (!s) return; s.textContent = t; s.className = 'ed-status bad'; clearTimeout(sayT); sayT = setTimeout(status, 2600); }

  /* ---------- 이 기기에 저장 (열쇠 없이) ----------
     이름·영어 이름·종류·게임 카드 여부는 이 기기의 지도·게임에 바로 보인다.
     위치·크기는 지도 그림을 다시 만들어야 해서, 열쇠가 있을 때 [저장]하면 학생 화면 전체에 반영된다. */
  var LOCAL = 'srb.explore.layoutEdits', reloadOnClose = false;
  ED.local = function () { try { return JSON.parse(localStorage.getItem(LOCAL) || 'null'); } catch (e) { return null; } };
  function roomLabel(it) {
    var m = it.category === 'classroom' && /^(\d)-(\d+)$/.exec(it.name || '');
    return m ? m[1] + '학년 ' + m[2] + '반' : (it.name || '');
  }
  var renamed = {};                                       // id -> new label (for map door signs)
  ED.applyLocal = function (data) {
    var e = ED.local(); renamed = {};
    if (!e || !e.floors) return;
    var byId = {};
    for (var f in e.floors) ['west', 'main'].forEach(function (w) { ['inner', 'outer'].forEach(function (sd) {
      ((e.floors[f][w] || {})[sd] || []).forEach(function (it) { if (it.id) byId[it.id] = it; });
    }); });
    data.places.forEach(function (p) {
      var it = byId[p.id]; if (!it) return;
      var lb = roomLabel(it);
      if (lb && lb !== p.label) {
        if (p.intro) p.intro = p.intro.split(p.label).join(lb);
        renamed[p.id] = lb; p.label = lb; p.name = it.name;
        if (!it.name_en) p.label_en = lb;               // 영어 이름이 없으면 한국어 이름을 그대로
      }
      if (it.name_en) p.label_en = it.name_en;
      if (it.category && p.kind === 'room') p.category = it.category;
      if (it.game === false) p.game = false;
    });
  };
  function patchMap(m) {
    if (m.place && renamed[m.place]) m.name = renamed[m.place];
    (m.portals || []).forEach(function (pt) {
      var lb = pt.type === 'door' && renamed[pt.target]; if (!lb) return;
      (m.objects || []).forEach(function (o) {
        if (o.sign && Math.abs(o.x - (pt.x + 0.5)) < 1.1 && Math.abs(o.y - pt.y) < 1.3) o.sign = lb;
      });
      pt.label = lb;
    });
    return m;
  }
  var getMap = SRB.E.getMap;
  SRB.E.getMap = function (id) { return getMap(id).then(patchMap); };

  /* ---------- GitHub ---------- */
  function api(method, repo, path, token, body) {
    return new Promise(function (ok, fail) {
      var x = new XMLHttpRequest();
      x.open(method, 'https://api.github.com/repos/' + repo + '/contents/' + path + (method === 'GET' ? '?t=' + Date.now() : ''));
      x.setRequestHeader('Accept', 'application/vnd.github+json');
      x.setRequestHeader('Authorization', 'Bearer ' + token);
      if (body) x.setRequestHeader('Content-Type', 'application/json');
      x.timeout = 20000;
      x.onload = function () {
        var j = null; try { j = JSON.parse(x.responseText); } catch (e) {}
        if (x.status >= 200 && x.status < 300) ok(j); else { var er = new Error('GitHub ' + x.status); er.status = x.status; fail(er); }
      };
      x.onerror = function () { fail(new Error('인터넷 연결 안 됨')); };
      x.ontimeout = function () { fail(new Error('시간 초과')); };
      x.send(body ? JSON.stringify(body) : null);
    });
  }
  function b64(s) { return btoa(unescape(encodeURIComponent(s))); }
  function cfg() { return SRB.P.config(); }
  function layoutRepo() { var c = cfg(); return { repo: c.layoutRepo || 'pse915/srbschoolex', branch: c.layoutBranch || 'main' }; }

  /* ---------- 들어가기: 비밀번호 (플립2 안에서 바로 확인, 인터넷·열쇠 필요 없음) ---------- */
  var ADMIN_PASSWORD = '서라벌여자중학교';
  ED.login = function () {
    var w = U.el('div', { 'class': 'prize-form' });
    var pw = U.el('input', { type: 'text', lang: 'ko', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: '관리자 비밀번호 (한글로 입력)', 'aria-label': '관리자 비밀번호' });   // 글자가 보이는 칸: password 칸은 한글 입력이 막히는 기기가 있음
    var msg = U.el('p', { 'class': 'prize-msg' });
    w.appendChild(U.el('p', null, '1~4층 실 이름·위치·크기를 고치는 선생님 화면이에요.'));
    w.appendChild(pw); w.appendChild(msg);
    function go() {
      var v = (pw.value || '').replace(/\s+/g, '');
      if (!v) { msg.textContent = '비밀번호를 넣어 주세요.'; return; }
      if (v !== ADMIN_PASSWORD) { msg.textContent = '비밀번호가 맞지 않아요.'; pw.value = ''; return; }
      U.closeModal(); ED.show();
    }
    pw.onkeydown = function (e) { if (e.key === 'Enter') go(); };
    U.modal('관리자 수정 모드', w, [{ label: '들어가기', primary: true, keep: true, fn: go }, { label: '취소' }]);
    setTimeout(function () { pw.focus(); }, 50);
  };

  /* ---------- 화면 ---------- */
  ED.show = function () {
    return U.getJSON('data/layout.json?t=' + Date.now()).then(function (l) {
      layout = l; floors = {}; savedStamp = l.edits_saved || '';
      l.floors.forEach(function (f) { floors[f.floor] = { west: f.west, main: f.main }; });
      var loc = ED.local();                              // 이 기기에 저장한 것이 더 새것이면 그걸 보여 준다
      if (loc && loc.floors && String(loc.saved || '') > savedStamp) for (var k in loc.floors) if (floors[k]) floors[k] = loc.floors[k];
      undo = []; redo = []; changes = 0; sel = null; floor = 1;
      build(); ED.open = true; root.hidden = false; render();
    });
  };
  ED.close = function (force) {
    if (changes && !force) {
      U.modal('나가기', '저장하지 않은 변경 ' + changes + '개가 있어요. 그래도 나갈까요?', [{ label: '나가기', fn: function () { ED.close(true); } }, { label: '계속 고치기' }]);
      return;
    }
    ED.open = false; if (root) root.hidden = true;
    if (reloadOnClose) location.reload();               // 이 기기에 저장한 이름을 지도·게임에 깨끗이 다시 적용
  };
  function btn(label, fn, cls) { var b = U.el('button', { type: 'button', 'class': cls || '' }, label); b.onclick = fn; return b; }
  function build() {
    if (root) return;
    root = U.el('section', { id: 'editor', 'class': 'editor' });
    var head = U.el('header', { 'class': 'ed-head' });
    head.appendChild(U.el('b', { 'class': 'ed-title' }, '관리자 수정 모드'));
    head.appendChild(U.el('span', { 'class': 'ed-warn' }, '학생 화면에는 [저장] 후 1~2분 뒤에 반영돼요'));
    head.appendChild(btn('학생 진척도', function () { SRB.PR.show(); }, 'ed-quiz ed-prog'));
    head.appendChild(btn('퀴즈 편집', function () { SRB.QE.show(); }, 'ed-quiz'));
    head.appendChild(btn('닫기', function () { ED.close(); }, 'ed-close'));
    root.appendChild(head);
    var bar = U.el('div', { 'class': 'ed-bar' });
    var tabs = U.el('div', { 'class': 'ed-tabs', id: 'edTabs' });
    [1, 2, 3, 4].forEach(function (f) { var b = btn(f + '층', function () { floor = f; sel = null; render(); }); b.setAttribute('data-floor', f); tabs.appendChild(b); });
    bar.appendChild(tabs);
    bar.appendChild(btn('+ 실 추가', addRoom, 'ed-add'));
    bar.appendChild(btn('+ 빈 칸', addGap));
    bar.appendChild(btn('되돌리기', doUndo)); bar.appendChild(btn('다시하기', doRedo));
    root.appendChild(bar);
    var body = U.el('div', { 'class': 'ed-body' });
    body.appendChild(U.el('div', { 'class': 'ed-rows', id: 'edRows' }));
    body.appendChild(U.el('aside', { 'class': 'ed-side', id: 'edSide' }));
    root.appendChild(body);
    var foot = U.el('footer', { 'class': 'ed-foot' });
    foot.appendChild(U.el('span', { id: 'edStatus', 'class': 'ed-status' }));
    foot.appendChild(btn('저장', save, 'primary ed-save'));
    foot.appendChild(btn('반영 확인', checkLive));
    foot.appendChild(btn('파일로 내보내기', exportFile));
    foot.appendChild(btn('파일 불러오기', importFile));
    foot.appendChild(btn('처음 배치로', resetAll));
    root.appendChild(foot);
    U.$('app').appendChild(root);
  }

  function rowItems(r, f) { var w = floors[f || floor][r.wing]; return w[r.side]; }
  function isLocked(it) { return !!it.anchor; }
  function label(it) {
    if (it.gap != null) return '빈 칸';
    if (it.id) {
      var m = it.category === 'classroom' && /^(\d)-(\d+)$/.exec(it.name || '');
      return m ? m[1] + '학년 ' + m[2] + '반' : (it.name || '(이름 없음)');
    }
    var a = layout.anchors[it.anchor]; return a ? a.name : it.anchor;
  }
  function weight(it) { return it.gap != null ? it.gap : (it.span || 1); }
  /* ---------- 평면도 계산 (tools/school_art.py plan_floor 와 같은 규칙) ----------
     계단·EV는 정해진 자리에, 그 사이 실들은 '크기' 비율대로 나눠 갖는다. */
  function distribute(seq, wing, side, lo, hi, errs, where) {
    var G = layout.geometry, out = [], run = [], cursor = lo;
    function flush(end) {
      var total = 0; run.forEach(function (it) { total += weight(it); });
      if (run.length && end - cursor < total * 0.5 - 1e-6) errs.push(where + ': 칸이 너무 좁아요. 실 크기를 줄이거나 실을 다른 곳으로 옮기세요.');
      var pos = cursor;
      run.forEach(function (it) { var ln = Math.max(0.3, (end - cursor) * weight(it) / (total || 1)); out.push({ it: it, a: pos, b: pos + ln }); pos += ln; });
      run = [];
    }
    seq.forEach(function (it) {
      var anc = it.anchor && G.anchors[it.anchor];
      if (anc) {
        if (anc[0] !== wing || anc[1] !== side) { errs.push(where + ': "' + label(it) + '"은(는) 이 줄에 둘 수 없어요.'); return; }
        if (anc[2] < cursor - 1e-6) errs.push(where + ': "' + label(it) + '" 앞에 실이 너무 많아요.');
        flush(anc[2]); out.push({ it: it, a: anc[2], b: anc[3] }); cursor = anc[3];
      } else run.push(it);
    });
    flush(hi);
    return out;
  }
  var SIDE_KO = { inner: '운동장 쪽', outer: '바깥쪽' }, WING_KO = { main: '본관', west: '서쪽 동' };
  function band(wing, side, a, b) {
    var G = layout.geometry, lo = side === 'outer' ? 0 : G.OUTER_W + G.CORR_W, hi = side === 'outer' ? G.OUTER_W : G.D;
    return wing === 'main' ? [a, lo, b, hi] : [lo, a, hi, b];
  }
  function planOf(f) {
    var G = layout.geometry, fl = floors[f], errs = [], placed = [], westEnd = G.D + G.L2;
    ['inner', 'outer'].forEach(function (side) {
      var lo = G.wingRange.west[0], hi = G.wingRange.west[1];
      if (side === 'inner') lo = G.OUTER_W + G.CORR_W;
      if (side === 'outer') hi = westEnd;
      distribute(fl.west[side], 'west', side, lo, hi, errs, f + '층 서쪽 동 ' + SIDE_KO[side]).forEach(function (p) {
        if (p.it.kind === 'void') westEnd = p.a;
        p.wing = 'west'; p.side = side; p.rect = band('west', side, p.a, p.b); placed.push(p);
      });
    });
    ['inner', 'outer'].forEach(function (side) {
      distribute(fl.main[side], 'main', side, G.wingRange.main[0], G.wingRange.main[1], errs, f + '층 본관 ' + SIDE_KO[side]).forEach(function (p) {
        p.wing = 'main'; p.side = side; p.rect = band('main', side, p.a, p.b); placed.push(p);
      });
    });
    return { placed: placed, errs: errs, westEnd: westEnd };
  }

  /* ---------- 그리기: 실제 ┌자 평면도 ---------- */
  var view = { k: 10, ox: 10, oy: 10 };
  function px(x) { return view.ox + x * view.k; }
  function py(y) { return view.oy + y * view.k; }
  function render() {
    var tb = U.$('edTabs').children;
    for (var i = 0; i < tb.length; i++) tb[i].className = +tb[i].getAttribute('data-floor') === floor ? 'on' : '';
    var box = U.$('edRows'), G = layout.geometry; box.innerHTML = '';
    var P = planOf(floor);
    var W = (box.clientWidth || 900) - 24, H = (box.clientHeight || 600) - 24;
    view.k = Math.max(6, (W - 30) / (G.L1 - G.WEST_X0 + 1));      // 가로를 꽉 채우고, 서쪽 동은 아래로 스크롤
    view.ox = 12 - G.WEST_X0 * view.k + (W - (G.L1 - G.WEST_X0) * view.k) / 2; view.oy = 12;
    var stage = U.el('div', { 'class': 'ed-plan', id: 'edPlan' });
    stage.style.height = Math.ceil(py(P.westEnd) + 12) + 'px';
    function rect(r, cls, text) {
      var d = U.el('div', { 'class': cls }, text == null ? null : text);
      d.style.left = px(r[0]) + 'px'; d.style.top = py(r[1]) + 'px';
      d.style.width = Math.max(4, (r[2] - r[0]) * view.k) + 'px'; d.style.height = Math.max(4, (r[3] - r[1]) * view.k) + 'px';
      stage.appendChild(d); return d;
    }
    rect([G.WEST_X0, 0, G.L1, G.D], 'ed-bldg'); rect([G.WEST_X0, G.D, G.D, P.westEnd], 'ed-bldg');
    rect([G.OUTER_W, G.OUTER_W, G.L1, G.OUTER_W + G.CORR_W], 'ed-corr', '복도');
    rect([G.OUTER_W, G.OUTER_W, G.OUTER_W + G.CORR_W, P.westEnd], 'ed-corr');
    rect([G.WEST_X0, 0, G.D, G.OUTER_W], 'ed-cornergap');
    var win = rect([G.WEST_X0 - 0.5, G.OUTER_W, G.WEST_X0, P.westEnd], 'ed-window');
    win.title = '바깥이 보이는 창문';
    // drop zones for empty rows (west outer etc.)
    P.placed.forEach(function (p) {
      var it = p.it, cls = 'ed-item ' + p.wing + (it.gap != null ? ' gap' : '') + (isLocked(it) ? ' locked' : '') + (sel && sel.it === it ? ' sel' : '');
      var d = rect(p.rect, cls); d.setAttribute('data-key', it.id || it.anchor || 'gap');
      if (it.id && CAT_COLOR[it.category]) d.style.background = CAT_COLOR[it.category];
      d.appendChild(U.el('span', { 'class': 'ed-name' }, it.gap != null ? '' : label(it)));
      if (isLocked(it)) d.appendChild(U.el('span', { 'class': 'ed-lock' }, '고정'));
      else if (it.gap == null) d.appendChild(U.el('span', { 'class': 'ed-size' }, '×' + (+weight(it).toFixed(1))));
      bindItem(d, p);
      if (sel && sel.it === it && !isLocked(it)) {
        var h = U.el('div', { 'class': 'ed-handle ' + p.wing, 'aria-label': '크기 바꾸기' }, p.wing === 'main' ? '↔' : '↕');
        bindHandle(h, p); d.appendChild(h);
      }
    });
    box.appendChild(stage);
    var er = U.el('div', { 'class': 'ed-errs', id: 'edErrs' });
    P.errs.forEach(function (t) { er.appendChild(U.el('p', null, '⚠ ' + t)); });
    box.appendChild(er);
    view.errs = P.errs; view.placed = P.placed; view.westEnd = P.westEnd;
    side(); status();
  }
  function status() {
    var empty = 0;
    [1, 2, 3, 4].forEach(function (f) { ROWS.forEach(function (r) { rowItems(r, f).forEach(function (it) { if (it.id && !String(it.name || '').replace(/\s/g, '')) empty++; }); }); });
    var bad = (view.errs && view.errs.length) || empty;
    U.$('edStatus').textContent = (changes ? '저장 안 된 변경 ' + changes + '개' : '저장된 상태예요') + (empty ? ' · 이름이 빈 실 ' + empty + '개' : '') + (view.errs && view.errs.length ? ' · 고칠 곳 ' + view.errs.length + '개(빨간 글씨)' : '');
    U.$('edStatus').className = 'ed-status' + (changes ? ' dirty' : '') + (bad ? ' bad' : '');
  }
  ED.planErrors = function () { return view.errs || []; };

  /* ---------- 끌기 (옮기기): 놓은 곳의 동·줄·위치로 ---------- */
  function toMeters(cx, cy) {
    var r = U.$('edPlan').getBoundingClientRect();
    return [(cx - r.left - view.ox) / view.k, (cy - r.top - view.oy) / view.k];
  }
  function dropAt(cx, cy, it) {
    var G = layout.geometry, m = toMeters(cx, cy), x = m[0], y = m[1], mid = G.OUTER_W + G.CORR_W / 2, wing, side, t;
    if (x < G.WEST_X0 - 4 || x > G.L1 + 4 || y < -4 || y > view.westEnd + 4) return null;
    if (y <= G.D && x >= G.D - 0.5) { wing = 'main'; side = y < mid ? 'outer' : 'inner'; t = x; }
    else if (x < G.D + 0.5) { wing = 'west'; side = x < mid ? 'outer' : 'inner'; t = y; }
    else return null;
    var row = floors[floor][wing][side], index = 0, at = null;
    view.placed.forEach(function (p) {
      if (p.wing !== wing || p.side !== side || p.it === it) return;
      if ((p.a + p.b) / 2 < t) { index = row.indexOf(p.it) + 1; at = p.b; }
    });
    if (at == null) { var first = null; view.placed.forEach(function (p) { if (p.wing === wing && p.side === side && p.it !== it && (first == null || p.a < first)) first = p.a; }); at = first != null ? first : t; }
    var ri = 0; for (var i = 0; i < ROWS.length; i++) if (ROWS[i].wing === wing && ROWS[i].side === side) ri = i;
    var b = band(wing, side, at, at);
    return { ri: ri, index: index, line: b, wing: wing };
  }
  function bindItem(b, p) {
    var it = p.it, id = null, sx = 0, sy = 0, drag = false, mark = null, target = null;
    b.addEventListener('pointerdown', function (e) {
      if (id !== null || /ed-handle/.test(e.target.className)) return;
      id = e.pointerId; sx = e.clientX; sy = e.clientY; drag = false;
      try { b.setPointerCapture(id); } catch (x) {}
      e.preventDefault();
    });
    b.addEventListener('pointermove', function (e) {
      if (e.pointerId !== id) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (!drag && Math.abs(dx) + Math.abs(dy) > 8) {
        if (isLocked(it)) { say('계단·엘리베이터처럼 다른 층과 이어진 칸은 옮길 수 없어요.'); id = null; return; }
        drag = true; b.className += ' dragging';
      }
      if (!drag) return;
      b.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      target = dropAt(e.clientX, e.clientY, it);
      if (mark && mark.parentNode) mark.parentNode.removeChild(mark);
      if (target) {
        var l = target.line; mark = U.el('div', { 'class': 'ed-mark' });
        if (target.wing === 'main') { mark.style.left = (px(l[0]) - 3) + 'px'; mark.style.top = py(l[1]) + 'px'; mark.style.width = '6px'; mark.style.height = ((l[3] - l[1]) * view.k) + 'px'; }
        else { mark.style.left = px(l[0]) + 'px'; mark.style.top = (py(l[1]) - 3) + 'px'; mark.style.height = '6px'; mark.style.width = ((l[2] - l[0]) * view.k) + 'px'; }
        U.$('edPlan').appendChild(mark);
      }
    });
    function up(e) {
      if (e.pointerId !== id) return; id = null;
      if (mark && mark.parentNode) mark.parentNode.removeChild(mark);
      if (!drag) { sel = { it: it }; render(); return; }
      if (target) move(it, ROWS[target.ri], target.index); else render();
    }
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', function (e) { if (e.pointerId === id) { id = null; render(); } });
    b.addEventListener('dblclick', function () { sel = { it: it }; render(); var n = U.$('edName'); if (n) { n.focus(); n.select(); } });
  }
  function snapshot() { undo.push(JSON.stringify(floors)); if (undo.length > 20) undo.shift(); redo = []; changes++; }
  function move(it, r, index) {
    var from = null, fi = -1;
    ROWS.forEach(function (q) { var a = rowItems(q), k = a.indexOf(it); if (k >= 0) { from = a; fi = k; } });
    var to = rowItems(r);
    if (from === to && (index === fi || index === fi + 1)) { render(); return; }
    snapshot();
    from.splice(fi, 1);
    if (from === to && index > fi) index--;
    to.splice(index, 0, it);
    sel = { it: it }; render();
  }

  /* ---------- 크기 손잡이: 본관은 좌우(↔), 서쪽 동은 위아래(↕) ---------- */
  function bindHandle(h, p) {
    var it = p.it, id = null, s0 = 0, start = 1, len = 1, moved = false, horiz = p.wing === 'main';
    h.addEventListener('pointerdown', function (e) {
      e.stopPropagation(); e.preventDefault();
      id = e.pointerId; s0 = horiz ? e.clientX : e.clientY; start = weight(it); len = p.b - p.a; moved = false;
      try { h.setPointerCapture(id); } catch (x) {}
    });
    h.addEventListener('pointermove', function (e) {
      if (e.pointerId !== id) return;
      var dm = ((horiz ? e.clientX : e.clientY) - s0) / view.k;
      var v = Math.round(Math.max(0.3, Math.min(4, start * (len + dm) / len)) * 10) / 10;
      if (v === weight(it)) return;
      if (!moved) { snapshot(); moved = true; }
      setWeight(it, v);
      var b = h.parentNode, sz = b.querySelector('.ed-size');
      if (horiz) b.style.width = Math.max(8, (len + dm) * view.k) + 'px'; else b.style.height = Math.max(8, (len + dm) * view.k) + 'px';
      if (sz) sz.textContent = '×' + v;
    });
    function up(e) { if (e.pointerId === id) { id = null; render(); } }
    h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
  }
  function setWeight(it, v) { if (it.gap != null) it.gap = v; else if (v === 1) delete it.span; else it.span = v; }

  /* ---------- 오른쪽 패널 ---------- */
  function side() {
    var s = U.$('edSide'); s.innerHTML = '';
    if (!sel) {
      s.appendChild(U.el('h3', null, '사용 방법'));
      ['칸을 누르면 고를 수 있어요.', '평면도에서 실을 끌어 원하는 자리에 놓아요(파란 선이 놓일 자리). 복도 건너편이나 서쪽 동으로도 옮길 수 있어요.', '고른 칸의 파란 손잡이(본관 ↔, 서쪽 동 ↕)를 끌면 크기가 바뀌어요.', '두 번 누르면 이름을 고칠 수 있어요.', '"고정" 칸(계단·엘리베이터)은 다른 층과 이어져 있어서 옮길 수 없어요.', '다 고치면 아래 [저장]을 누르세요.']
        .forEach(function (t) { s.appendChild(U.el('p', null, '· ' + t)); });
      return;
    }
    var it = sel.it;
    s.appendChild(U.el('h3', null, label(it)));
    if (isLocked(it) && !it.id) { s.appendChild(U.el('p', null, '다른 층과 이어진 칸이라 옮기거나 이름을 바꿀 수 없어요.')); return; }
    function field(lbl, el) { s.appendChild(U.el('label', null, lbl)); s.appendChild(el); return el; }
    var typed = false;
    if (it.id) {
      var nm = field('이름', U.el('input', { id: 'edName', type: 'text', maxlength: '30' })); nm.value = it.name || '';
      nm.oninput = function () { if (!typed) { snapshot(); typed = true; } it.name = nm.value; var n = document.querySelector('.ed-item.sel .ed-name'); if (n) n.textContent = label(it); status(); };
      if (it.category === 'classroom') s.appendChild(U.el('p', { 'class': 'muted' }, '교실은 "1-3"처럼 쓰면 "1학년 3반"으로 보여요.'));
      var en = field('영어 이름 (지도 English, 비우면 자동)', U.el('input', { type: 'text', maxlength: '40' })); en.value = it.name_en || '';
      var typedEn = false;
      en.oninput = function () { if (!typedEn) { snapshot(); typedEn = true; } if (en.value) it.name_en = en.value; else delete it.name_en; status(); };
      var cat = field('종류', U.el('select'));
      for (var c in layout.categories) { var o = U.el('option', { value: c }, layout.categories[c]); if (c === it.category) o.selected = true; cat.appendChild(o); }
      cat.onchange = function () { snapshot(); it.category = cat.value; render(); };
      var gm = U.el('input', { type: 'checkbox' }); gm.checked = it.game !== false;
      var gl = U.el('label', { 'class': 'ed-check' }); gl.appendChild(gm); gl.appendChild(document.createTextNode(' 게임 장소 카드에 넣기'));
      gm.onchange = function () { snapshot(); if (gm.checked) delete it.game; else it.game = false; status(); };
      s.appendChild(gl);
    }
    if (!isLocked(it)) {
      var sz = field(it.gap != null ? '빈 칸 크기 (배)' : '크기 (배) — 계단 사이를 나눠 갖는 비율', U.el('input', { type: 'number', min: '0.3', max: '4', step: '0.1' }));
      sz.value = weight(it);
      sz.onchange = function () { var v = Math.max(0.3, Math.min(4, parseFloat(sz.value) || 1)); snapshot(); setWeight(it, Math.round(v * 10) / 10); render(); };
      s.appendChild(btn(it.gap != null ? '빈 칸 지우기' : '이 실 지우기', function () {
        U.modal('지우기', '"' + label(it) + '"을(를) 지울까요? (저장 전에는 [되돌리기]로 살릴 수 있어요)', [{ label: '지우기', fn: function () {
          snapshot(); ROWS.forEach(function (q) { var a = rowItems(q), k = a.indexOf(it); if (k >= 0) a.splice(k, 1); }); sel = null; render();
        } }, { label: '취소' }]);
      }, 'ed-del'));
    } else s.appendChild(U.el('p', { 'class': 'muted' }, '자리가 고정된 칸이에요. 이름만 바꿀 수 있어요.'));
  }

  /* ---------- 추가 · 되돌리기 ---------- */
  function newId() {
    var used = {}, n = 0;
    [1, 2, 3, 4].forEach(function (f) { ROWS.forEach(function (r) { rowItems(r, f).forEach(function (it) { if (it.id) used[it.id] = 1; }); }); });
    for (var rid in (layout.retired || {})) used[rid] = 1;    // ids that were used before stay unused
    while (used['room-' + floor + '-' + n]) n++;
    return 'room-' + floor + '-' + n;
  }
  function selRow() {
    if (sel) for (var i = 0; i < ROWS.length; i++) if (rowItems(ROWS[i]).indexOf(sel.it) >= 0) return [ROWS[i], rowItems(ROWS[i]).indexOf(sel.it) + 1];
    return [ROWS[0], rowItems(ROWS[0]).length];
  }
  function addRoom() {
    var p = selRow(), it = { id: newId(), name: '새 실', category: 'special' };
    snapshot(); rowItems(p[0]).splice(p[1], 0, it); sel = { it: it }; render();
    var n = U.$('edName'); if (n) { n.focus(); n.select(); }
  }
  function addGap() { var p = selRow(), it = { gap: 1 }; snapshot(); rowItems(p[0]).splice(p[1], 0, it); sel = { it: it }; render(); }
  function doUndo() { if (!undo.length) return say('되돌릴 것이 없어요.'); redo.push(JSON.stringify(floors)); floors = JSON.parse(undo.pop()); changes = Math.max(0, changes - 1); sel = null; render(); }
  function doRedo() { if (!redo.length) return say('다시 할 것이 없어요.'); undo.push(JSON.stringify(floors)); floors = JSON.parse(redo.pop()); changes++; sel = null; render(); }

  /* ---------- 저장 · 반영 ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function stamp() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }
  function editsFile() {
    var out = { saved: stamp(), note: '선생님 관리자 수정 모드가 저장한 1~4층 배치입니다. 지우면 data/school_layout.json 원래 배치로 돌아가요.', floors: {} };
    [1, 2, 3, 4].forEach(function (f) { out.floors[f] = floors[f]; });
    return out;
  }
  function put(content, message, path) {
    var c = cfg(), L = layoutRepo(); path = path || 'data/layout-edits.json';
    return api('GET', L.repo, path, c.token).then(function (f) { return f.sha; }, function (e) { if (e.status === 404) return null; throw e; })
      .then(function (sha) {
        var body = { message: message, content: b64(JSON.stringify(content, null, 1) + '\n'), branch: L.branch };
        if (sha) body.sha = sha;
        return api('PUT', L.repo, path, c.token, body);
      });
  }
  function save() {
    var bad = [];
    [1, 2, 3, 4].forEach(function (f) { bad = bad.concat(planOf(f).errs); });
    if (bad.length) { U.modal('아직 저장할 수 없어요', bad.join('\n') + '\n빨간 글씨가 없어지도록 고친 뒤 다시 저장하세요.'); return; }
    var c = cfg(), e = editsFile();
    try { localStorage.setItem(LOCAL, JSON.stringify(e)); } catch (x) {}
    changes = 0; reloadOnClose = true; status();
    if (!c.token) {
      U.modal('이 기기에 저장했어요', '이름·종류 바꾼 것은 [닫기]를 누르면 이 기기의 지도·게임에 바로 보여요. 실의 위치·크기를 바꾼 것은 지도 그림을 새로 만들어야 해서 이 기기에는 아직 안 보이고, GitHub 열쇠가 있는 기기에서 [저장]하면 모든 화면에 반영돼요(파일로 내보내기로 옮길 수 있어요).');
      return;
    }
    U.$('edStatus').textContent = '저장하는 중…';
    put(e, '관리자 수정 모드: 1~4층 배치 저장 (' + e.saved + ')').then(function () {
      changes = 0; savedStamp = e.saved; status();
      U.modal('저장했어요', '1~2분 뒤 학생 화면(지도·게임)에 반영돼요. [반영 확인]으로 확인할 수 있어요.');
    }, function (er) {
      status();
      U.modal('저장하지 못했어요', er.message + (er.status === 403 || er.status === 404 ? ' — 열쇠에 ' + layoutRepo().repo + ' 저장소 Contents 쓰기 권한이 있는지 확인하세요(docs/EDITOR-GUIDE.md).' : '') + ' 지금 내용은 [파일로 내보내기]로 보관할 수 있어요.');
    });
  }
  function checkLive() {
    U.getJSON('data/layout.json?t=' + Date.now()).then(function (l) {
      if (!savedStamp) U.modal('반영 확인', '아직 이 화면에서 저장한 적이 없어요.');
      else if (l.edits_saved === savedStamp) U.modal('반영 확인', '반영됐어요! (' + savedStamp + ' 저장본) 학생 화면을 새로 고치면 보여요.');
      else U.modal('반영 확인', '아직 만드는 중이에요. 1분쯤 뒤에 다시 눌러 보세요. 5분이 지나도 그대로면 저장소의 Actions 탭에서 빨간 표시(오류)를 확인하세요.');
    }, function (e) { U.modal('반영 확인', '확인 실패: ' + e.message); });
  }
  function exportFile() {
    var blob = new Blob([JSON.stringify(editsFile(), null, 1)], { type: 'application/json' });
    var a = U.el('a', { href: URL.createObjectURL(blob), download: 'layout-edits.json' });
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  }
  function importFile() {
    var inp = U.el('input', { type: 'file', accept: '.json,application/json' });
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        try {
          var j = JSON.parse(r.result); if (!j.floors) throw new Error('floors 없음');
          snapshot();
          [1, 2, 3, 4].forEach(function (k) { var e = j.floors[k]; if (e) floors[k] = { west: e.west || floors[k].west, main: e.main || floors[k].main }; });
          sel = null; render(); say('불러왔어요. 확인 후 [저장]을 누르세요.');
        } catch (x) { U.modal('불러오기', '이 파일은 읽을 수 없어요: ' + x.message); }
      };
      r.readAsText(f);
    };
    inp.click();
  }
  function resetAll() {
    U.modal('처음 배치로', '선생님이 고친 내용을 모두 지우고 원래 배치(data/school_layout.json)로 되돌릴까요? 저장소에 바로 적용돼요.', [{ label: '되돌리기', fn: function () {
      var e = { saved: stamp(), floors: {} };
      try { localStorage.removeItem(LOCAL); } catch (x) {}
      reloadOnClose = true;
      if (!cfg().token) { U.modal('되돌렸어요', '이 기기에 저장한 수정을 지웠어요. [닫기]를 누르면 원래 이름으로 돌아가요.'); return; }
      put(e, '관리자 수정 모드: 처음 배치로 되돌리기').then(function () {
        savedStamp = e.saved; changes = 0;
        U.modal('되돌렸어요', '1~2분 뒤 원래 배치로 돌아가요. 이 화면은 닫았다가 다시 열면 원래 배치를 보여 줘요.');
      }, function (er) { U.modal('실패', er.message); });
    } }, { label: '취소' }]);
  }
  window.addEventListener('resize', function () { if (ED.open) render(); });
  ED.putFile = function (path, content, message) { return put(content, message, path); };
  ED.hasKey = function () { return !!cfg().token; };
  ED.say = say;
  ED.state = function () { return { floors: floors, changes: changes, sel: sel && sel.it }; };
  SRB.ED = ED;
})();
