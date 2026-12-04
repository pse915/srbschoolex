/* 서라벌 탐방 — 관리자 [학생 진척도]: 학년·반을 고르면 번호별로 장소 몇 곳을 찾았는지 보여 준다.
   자료: 공개 저장소 records/students/<학번>.json (GitHub 목록 → raw 파일), 더해서 이 기기에서 아직 못 올린 기록. */
(function () {
  'use strict';
  var U = SRB.U, PR = {}, root = null, recs = {}, grade = 1, cls = 0;
  var REPO = 'pse915/srbschoolex', DIR = 'records/students';

  function btn(label, fn, cls_) { var b = U.el('button', { type: 'button', 'class': cls_ || '' }, label); b.onclick = fn; return b; }
  function getJSON(url, token) {
    return new Promise(function (ok, fail) {
      var x = new XMLHttpRequest(); x.open('GET', url); x.timeout = 20000;
      if (token) x.setRequestHeader('Authorization', 'Bearer ' + token);
      x.onload = function () { if (x.status === 200) { try { ok(JSON.parse(x.responseText)); } catch (e) { fail(e); } } else { var e = new Error('GitHub ' + x.status); e.status = x.status; fail(e); } };
      x.onerror = x.ontimeout = function () { fail(new Error('인터넷 연결 안 됨')); };
      x.send();
    });
  }
  function token() { try { return SRB.P.config().token || ''; } catch (e) { return ''; } }
  function year(r) { return r['학년도'] || U.schoolYear(); }

  PR.load = function () {
    var t = token();
    return getJSON('https://api.github.com/repos/' + REPO + '/contents/' + DIR + '?ref=main&t=' + Date.now(), t).then(function (list) {
      var files = (list || []).filter(function (f) { return /^\d+\.json$/.test(f.name); });
      return Promise.all(files.map(function (f) {
        return getJSON(f.download_url + (f.download_url.indexOf('?') < 0 ? '?' : '&') + 't=' + f.sha).then(null, function () { return null; });
      }));
    }, function (e) { if (e.status === 404) return []; throw e; }).then(function (arr) {
      var out = {};
      arr.forEach(function (r) { if (r && r['학번'] && year(r) === U.schoolYear()) out[r['학번']] = r; });
      for (var i = 0; i < localStorage.length; i++) {                // 이 기기에서 아직 못 올린 기록(더 새것이면)
        var k = localStorage.key(i); if (!k || k.indexOf('srb.explore.rec.') !== 0) continue;
        try { var r = JSON.parse(localStorage.getItem(k)); if (r && r['학번'] && year(r) === U.schoolYear() && (!out[r['학번']] || String(r['마지막 활동']) > String(out[r['학번']]['마지막 활동']))) { r._local = true; out[r['학번']] = r; } } catch (e) {}
      }
      recs = out; return out;
    });
  };

  function total() { return SRB.G.data.places.filter(function (p) { return p.game; }).length; }
  function bar(n, all) {
    var w = U.el('div', { 'class': 'pr-bar' }), f = U.el('i'); f.style.width = Math.round(100 * n / (all || 1)) + '%';
    if (n >= all) w.className += ' done'; w.appendChild(f); w.appendChild(U.el('span', null, n + ' / ' + all)); return w;
  }
  function render() {
    var body = U.$('prBody'); body.innerHTML = '';
    var all = total(), list = Object.keys(recs).map(function (k) { return recs[k]; });
    // 학년 탭
    var tabs = U.$('prGrades'); tabs.innerHTML = '';
    [1, 2, 3].forEach(function (g) {
      var n = list.filter(function (r) { return r['학년'] === g; }).length;
      var b = btn(g + '학년 (' + n + ')', function () { grade = g; cls = 0; render(); }); if (g === grade) b.className = 'on'; tabs.appendChild(b);
    });
    var mine = list.filter(function (r) { return r['학년'] === grade; });
    // 반 요약 카드
    var classes = {}; mine.forEach(function (r) { (classes[r['반']] = classes[r['반']] || []).push(r); });
    var sum = U.el('div', { 'class': 'pr-classes' });
    var allBtn = U.el('button', { type: 'button', 'class': 'pr-class' + (cls === 0 ? ' on' : '') }); allBtn.appendChild(U.el('b', null, grade + '학년 전체')); allBtn.appendChild(U.el('span', null, mine.length + '명 참여'));
    allBtn.onclick = function () { cls = 0; render(); }; sum.appendChild(allBtn);
    Object.keys(classes).map(Number).sort(function (a, b) { return a - b; }).forEach(function (c) {
      var rs = classes[c], done = rs.filter(function (r) { return r['찾은 장소 수'] >= all; }).length;
      var avg = Math.round(rs.reduce(function (s, r) { return s + r['찾은 장소 수']; }, 0) / rs.length * 100 / all);
      var b = U.el('button', { type: 'button', 'class': 'pr-class' + (cls === c ? ' on' : '') });
      b.appendChild(U.el('b', null, c + '반')); b.appendChild(U.el('span', null, rs.length + '명 · 완료 ' + done + '명 · 평균 ' + avg + '%'));
      b.onclick = function () { cls = c; render(); }; sum.appendChild(b);
    });
    body.appendChild(sum);
    if (!mine.length) { body.appendChild(U.el('p', { 'class': 'pr-empty' }, grade + '학년 기록이 아직 없어요.')); return; }
    // 번호별 표
    var rows = mine.filter(function (r) { return !cls || r['반'] === cls; }).sort(function (a, b) { return a['반'] - b['반'] || a['번호'] - b['번호']; });
    var tb = U.el('table', { 'class': 'pr-table' }), h = U.el('tr');
    ['반', '번호', '학번', '찾은 장소', '입장 퀴즈', '플레이', '마지막 활동'].forEach(function (t) { h.appendChild(U.el('th', null, t)); });
    tb.appendChild(h);
    rows.forEach(function (r) {
      var tr = U.el('tr', { 'class': r['찾은 장소 수'] >= all ? 'done' : '' });
      var q = (r['퀴즈'] || []).slice(-1)[0] || '';
      tr.appendChild(U.el('td', null, r['반'] + '반'));
      tr.appendChild(U.el('td', { 'class': 'pr-num' }, r['번호'] + '번'));
      tr.appendChild(U.el('td', null, r['학번'] + (r._local ? ' *' : '')));
      var td = U.el('td'); td.appendChild(bar(r['찾은 장소 수'], all)); tr.appendChild(td);
      tr.appendChild(U.el('td', null, q ? q.split(' ').slice(-1)[0] + (r['퀴즈'].length > 1 ? ' (' + r['퀴즈'].length + '회)' : '') : '-'));
      tr.appendChild(U.el('td', null, (r['플레이 횟수'] || 0) + '회'));
      tr.appendChild(U.el('td', null, String(r['마지막 활동'] || '').slice(5, 16)));
      tr.onclick = function () { detail(r); };
      tb.appendChild(tr);
    });
    body.appendChild(tb);
    if (rows.some(function (r) { return r._local; })) body.appendChild(U.el('p', { 'class': 'pr-empty' }, '* 이 기기에만 있고 아직 GitHub에 올라가지 않은 기록이에요.'));
  }
  function detail(r) {
    var all = SRB.G.data.places.filter(function (p) { return p.game; }), got = {};
    (r['찾은 장소'] || []).forEach(function (l) { got[l] = 1; });
    var w = U.el('div');
    w.appendChild(bar(r['찾은 장소 수'], all.length));
    w.appendChild(U.el('p', null, '처음 시작 ' + (r['처음 시작'] || '-') + ' · 마지막 활동 ' + (r['마지막 활동'] || '-')));
    w.appendChild(U.el('p', null, '입장 퀴즈: ' + ((r['퀴즈'] || []).join(', ') || '-')));
    var miss = all.filter(function (p) { return !got[p.label]; }).map(function (p) { return (p.floor ? p.floor + '층 ' : '교정 ') + p.label; });
    w.appendChild(U.el('p', null, '아직 못 찾은 곳 (' + miss.length + '): ' + (miss.join(', ') || '없음 — 모두 찾았어요!')));
    U.modal(r['학년'] + '학년 ' + r['반'] + '반 ' + r['번호'] + '번 (' + r['학번'] + ')', w);
  }
  function refresh() {
    U.$('prBody').innerHTML = ''; U.$('prBody').appendChild(U.el('p', { 'class': 'pr-empty' }, '불러오는 중…'));
    PR.load().then(function () { render(); U.$('prStatus').textContent = U.schoolYear() + '학년도 · ' + Object.keys(recs).length + '명 · ' + new Date().toTimeString().slice(0, 5) + ' 기준'; },
      function (e) { U.$('prBody').innerHTML = ''; U.$('prBody').appendChild(U.el('p', { 'class': 'pr-empty' }, '불러오지 못했어요: ' + e.message + (e.status === 403 ? ' (GitHub 조회 한도 초과 — 잠시 뒤 다시, 또는 열쇠가 있는 기기에서)' : ''))); });
  }
  function build() {
    if (root) return;
    root = U.el('section', { id: 'progress', 'class': 'editor pr' });
    var head = U.el('header', { 'class': 'ed-head' });
    head.appendChild(U.el('b', { 'class': 'ed-title' }, '학생 진척도'));
    head.appendChild(U.el('span', { 'class': 'ed-warn', id: 'prStatus' }, ''));
    head.appendChild(btn('닫기', function () { root.hidden = true; PR.open = false; }, 'ed-close'));
    root.appendChild(head);
    var bar_ = U.el('div', { 'class': 'ed-bar' });
    bar_.appendChild(U.el('div', { 'class': 'ed-tabs pr-grades', id: 'prGrades' }));
    bar_.appendChild(btn('새로 고침', refresh));
    root.appendChild(bar_);
    root.appendChild(U.el('div', { 'class': 'pr-body', id: 'prBody' }));
    U.$('app').appendChild(root);
  }
  PR.show = function () { build(); root.hidden = false; PR.open = true; refresh(); };
  PR.state = function () { return { recs: recs, grade: grade, cls: cls }; };
  SRB.PR = PR;
})();
