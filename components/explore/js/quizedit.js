/* 서라벌 탐방 — 관리자 수정 모드 안의 [퀴즈 편집].
   경주·신라 문제를 칸에 써서 고친다. [저장]하면 이 기기에 바로 반영되고, GitHub 열쇠가 있으면
   components/explore/data/quiz.json 에도 올라가 1~2분 뒤 모든 기기에 반영된다.
   (학교 장소 문제 "○○실은 몇 층?"은 지도 이름으로 자동으로 만들어지므로 여기서 고치지 않는다.) */
(function () {
  'use strict';
  var U = SRB.U, QE = {}, root = null, items = [], changes = 0;
  var PATH = 'components/explore/data/quiz.json', MIN = 3;

  function btn(label, fn, cls) { var b = U.el('button', { type: 'button', 'class': cls || '' }, label); b.onclick = fn; return b; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function stamp() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }
  function clean(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function norm(x) { var a = (x.a || []).slice(); while (a.length < 4) a.push(''); return { q: x.q || '', a: a.slice(0, 4), why: x.why || '' }; }
  function say(t, bad) { var s = U.$('qeStatus'); if (s) { s.textContent = t; s.className = 'ed-status' + (bad ? ' bad' : ''); } }
  function status() { say(changes ? '저장 안 된 변경이 있어요 · 문제 ' + items.length + '개' : '저장된 상태예요 · 문제 ' + items.length + '개', !!changes); }
  function touch() { changes++; status(); }

  // 저장할 수 있는 문제 목록 + 문제점
  function check() {
    var out = [], errs = [];
    items.forEach(function (x, i) {
      var n = (i + 1) + '번 문제', q = clean(x.q), a = x.a.map(clean), why = clean(x.why);
      if (!q && !a.join('')) return;                      // 완전히 빈 칸은 그냥 무시
      if (!q) errs.push(n + ': 문제를 써 주세요.');
      if (!a[0]) errs.push(n + ': 정답을 써 주세요.');
      var wrong = a.slice(1).filter(Boolean);
      if (wrong.length < 1) errs.push(n + ': 틀린 보기를 1개 이상 써 주세요.');
      var all = [a[0]].concat(wrong), seen = {};
      all.forEach(function (o) { if (o && seen[o]) errs.push(n + ': 같은 보기 "' + o + '"가 두 번 있어요.'); seen[o] = 1; });
      out.push({ q: q, a: all, why: why });
    });
    if (out.length < MIN) errs.push('문제가 적어도 ' + MIN + '개는 있어야 해요.');
    return { items: out, errs: errs };
  }

  function card(x, i) {
    var c = U.el('div', { 'class': 'qe-card' });
    var top = U.el('div', { 'class': 'qe-top' });
    top.appendChild(U.el('b', null, (i + 1) + '번'));
    top.appendChild(btn('▲', function () { if (i > 0) { items.splice(i - 1, 0, items.splice(i, 1)[0]); touch(); render(); } }, 'qe-mini'));
    top.appendChild(btn('▼', function () { if (i < items.length - 1) { items.splice(i + 1, 0, items.splice(i, 1)[0]); touch(); render(); } }, 'qe-mini'));
    top.appendChild(btn('지우기', function () {
      U.modal('문제 지우기', (i + 1) + '번 문제를 지울까요?', [{ label: '지우기', fn: function () { items.splice(i, 1); touch(); render(); } }, { label: '취소' }]);
    }, 'qe-del'));
    c.appendChild(top);
    function field(lbl, cls, get, set, area) {
      var w = U.el('label', { 'class': 'qe-f ' + cls }); w.appendChild(U.el('span', null, lbl));
      var inp = U.el(area ? 'textarea' : 'input', area ? { rows: 2, lang: 'ko' } : { type: 'text', lang: 'ko', autocomplete: 'off' });
      inp.value = get(); inp.oninput = function () { set(inp.value); touch(); };
      w.appendChild(inp); c.appendChild(w); return inp;
    }
    field('문제', 'qe-q', function () { return x.q; }, function (v) { x.q = v; });
    field('정답 ✔', 'qe-right', function () { return x.a[0]; }, function (v) { x.a[0] = v; });
    [1, 2, 3].forEach(function (k) { field('틀린 보기 ' + k, 'qe-wrong', function () { return x.a[k]; }, function (v) { x.a[k] = v; }); });
    field('풀이 (정답 뒤에 보여 줘요)', 'qe-why', function () { return x.why; }, function (v) { x.why = v; }, true);
    return c;
  }
  function render() {
    var list = U.$('qeList'); list.innerHTML = '';
    items.forEach(function (x, i) { list.appendChild(card(x, i)); });
    status();
  }

  function build() {
    if (root) return;
    root = U.el('section', { id: 'quizEditor', 'class': 'editor qe' });
    var head = U.el('header', { 'class': 'ed-head' });
    head.appendChild(U.el('b', { 'class': 'ed-title' }, '퀴즈 편집'));
    head.appendChild(U.el('span', { 'class': 'ed-warn' }, '하루 3문제: 학교 장소 문제 2개(자동) + 아래 목록에서 1개'));
    head.appendChild(btn('닫기', function () { QE.close(); }, 'ed-close'));
    root.appendChild(head);
    var bar = U.el('div', { 'class': 'ed-bar' });
    bar.appendChild(btn('+ 문제 추가', function () { items.push(norm({})); touch(); render(); var l = U.$('qeList'); l.scrollTop = l.scrollHeight; var q = l.lastChild && l.lastChild.querySelector('input'); if (q) q.focus(); }, 'ed-add'));
    bar.appendChild(btn('미리 풀어보기', preview));
    bar.appendChild(btn('처음 문제로', resetAll));
    root.appendChild(bar);
    root.appendChild(U.el('div', { 'class': 'qe-list', id: 'qeList' }));
    var foot = U.el('footer', { 'class': 'ed-foot' });
    foot.appendChild(U.el('span', { id: 'qeStatus', 'class': 'ed-status' }));
    foot.appendChild(btn('저장', save, 'primary ed-save'));
    root.appendChild(foot);
    U.$('app').appendChild(root);
  }

  QE.show = function () {
    items = SRB.Q.bankFile().items.map(norm); changes = 0;
    build(); root.hidden = false; QE.open = true; render();
  };
  QE.close = function (force) {
    if (changes && !force) {
      U.modal('나가기', '저장하지 않은 퀴즈 변경이 있어요. 그래도 나갈까요?', [{ label: '나가기', fn: function () { QE.close(true); } }, { label: '계속 고치기' }]);
      return;
    }
    QE.open = false; if (root) root.hidden = true;
  };
  function showErrs(errs) {
    var w = U.el('div'); errs.slice(0, 8).forEach(function (t) { w.appendChild(U.el('p', null, '⚠ ' + t)); });
    U.modal('고칠 곳이 있어요', w);
  }
  function preview() {
    var r = check(); if (r.errs.length) return showErrs(r.errs);
    SRB.Q.open({ preview: true, items: r.items });
  }
  function save() {
    var r = check(); if (r.errs.length) return showErrs(r.errs);
    var file = { saved: stamp(), note: '오늘의 서라벌 퀴즈 문제. 관리자 수정 모드 [퀴즈 편집]에서 고쳐요. a의 첫 번째가 정답.', items: r.items };
    try { localStorage.setItem(SRB.Q.LOCAL, JSON.stringify(file)); } catch (e) { U.modal('실패', '이 기기에 저장하지 못했어요.'); return; }
    items = r.items.map(norm); changes = 0; render();
    if (!SRB.ED.hasKey()) { U.modal('저장했어요', '이 기기의 퀴즈에 바로 반영돼요. (GitHub 열쇠가 있는 기기에서 저장하면 모든 기기에 반영돼요.)'); return; }
    say('GitHub에 올리는 중…');
    SRB.ED.putFile(PATH, file, '관리자 퀴즈 편집: 문제 ' + r.items.length + '개 저장 (' + file.saved + ')').then(function () {
      status(); U.modal('저장했어요', '이 기기에는 바로, 다른 기기에는 1~2분 뒤 반영돼요.');
    }, function (er) { status(); U.modal('GitHub 저장 실패', '이 기기에는 저장됐어요. GitHub에는 올리지 못했어요: ' + er.message); });
  }
  function resetAll() {
    U.modal('처음 문제로', '기본 문제(학칙·소지품·용의 복장)로 되돌릴까요? ([저장]을 눌러야 확정돼요)', [{ label: '되돌리기', fn: function () {
      items = SRB.Q.defaultBank().map(norm); touch(); render();
    } }, { label: '취소' }]);
  }
  QE.state = function () { return { items: items, changes: changes, check: check() }; };
  SRB.QE = QE;
})();
