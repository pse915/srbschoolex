/* 서라벌 탐방 — 학생 입장: 학칙 퀴즈 3문제 → 학번(예: 1학년 1반 15번 = 1115) → 그 학번의 기록으로 플레이.
   - 장소 카드는 학번마다 따로 저장된다(이 기기 localStorage: srb.explore.v1.s<학번>).
   - 활동 기록은 공개 저장소 records/students/<학번>.json 에 올린다(이름은 올리지 않음).
     올리려면 이 기기에 GitHub 열쇠(?setup)가 있어야 한다. 없으면 이 기기에만 남고, 열쇠가 생기면 다음 저장 때 올라간다.
   - 다른 기기에서 같은 학번을 넣으면 Pages의 records/students/<학번>.json 에서 찾은 장소를 이어받는다. */
(function () {
  'use strict';
  var U = SRB.U, ST = { id: null, quiz: null }, timer = 0;
  var PATH = 'records/students/';

  ST.parse = function (s) {
    s = String(s || '').replace(/\D/g, '');
    if (!/^[1-3]\d{3,4}$/.test(s)) return null;
    var g = +s[0], n = +s.slice(-2), c = +s.slice(1, -2);
    if (c < 1 || c > 15 || n < 1 || n > 45) return null;
    return { id: s, grade: g, cls: c, num: n, text: g + '학년 ' + c + '반 ' + n + '번' };
  };

  /* ---------- 1) 퀴즈 3문제 ---------- */
  function gateQuiz(done) {
    var bank = SRB.Q.bank(), qs = [], used = {};
    while (qs.length < Math.min(3, bank.length)) { var k = Math.floor(Math.random() * bank.length); if (!used[k]) { used[k] = 1; qs.push(bank[k]); } }
    var i = 0, score = 0, log = [];
    function shuffle(a) { a = a.slice(); for (var j = a.length - 1; j > 0; j--) { var r = Math.floor(Math.random() * (j + 1)), t = a[j]; a[j] = a[r]; a[r] = t; } return a; }
    function ask() {
      var x = qs[i], right = x.a[0], w = U.el('div', { 'class': 'quiz' }), answered = false;
      w.appendChild(U.el('p', { 'class': 'quiz-n' }, '입장 퀴즈 ' + (i + 1) + ' / ' + qs.length + ' · 우리 학교 생활 규칙'));
      w.appendChild(U.el('p', { 'class': 'quiz-q' }, x.q));
      var box = U.el('div', { 'class': 'quiz-opts' }), fb = U.el('p', { 'class': 'quiz-fb' });
      var next = U.el('button', { type: 'button', 'class': 'primary quiz-next' }, i + 1 < qs.length ? '다음 문제' : '학번 넣기');
      next.hidden = true;
      shuffle(x.a).forEach(function (o) {
        var b = U.el('button', { type: 'button', 'class': 'quiz-opt' }, o);
        b.onclick = function () {
          if (answered) return; answered = true;
          var ok = o === right; if (ok) score++;
          log.push({ q: x.q, ok: ok });
          var bs = box.children; for (var k = 0; k < bs.length; k++) { if (bs[k].textContent === right) bs[k].className += ' right'; else if (bs[k] === b) bs[k].className += ' wrong'; bs[k].disabled = true; }
          fb.textContent = (ok ? '정답이에요! ' : '아쉬워요. 정답은 "' + right + '" ') + (x.why || '');
          fb.className = 'quiz-fb ' + (ok ? 'ok' : 'no');
          next.hidden = false;
        };
        box.appendChild(b);
      });
      next.onclick = function () { i++; if (i < qs.length) ask(); else { U.closeModal(); done({ score: score, total: qs.length, log: log }); } };
      w.appendChild(box); w.appendChild(fb); w.appendChild(next);
      U.modal('서라벌 탐방 입장 퀴즈', w, [{ label: '처음 화면' }]);
    }
    ask();
  }

  /* ---------- 2) 학번 ---------- */
  function askNumber(quiz, done) {
    var w = U.el('div', { 'class': 'prize-form' });
    w.appendChild(U.el('p', { 'class': 'prize-big' }, '입장 퀴즈 ' + quiz.score + ' / ' + quiz.total + ' 맞혔어요' + (quiz.score === quiz.total ? '! 훌륭해요.' : '. 틀린 규칙은 꼭 기억해 두세요.')));
    w.appendChild(U.el('p', null, '학번 4자리를 넣어 주세요. (예: 1학년 1반 15번 → 1115) 내 장소 카드는 이 학번으로 저장돼요.'));
    var num = U.el('input', { type: 'text', inputmode: 'numeric', maxlength: '5', autocomplete: 'off', placeholder: '학번 (예: 1115)', 'aria-label': '학번' });
    var msg = U.el('p', { 'class': 'prize-msg' });
    w.appendChild(num); w.appendChild(msg);
    num.oninput = function () { var p = ST.parse(num.value); msg.textContent = p ? p.text + ' 맞나요?' : ''; msg.className = 'prize-msg' + (p ? ' ok' : ''); };
    function go() {
      var p = ST.parse(num.value);
      if (!p) { msg.textContent = '학번을 다시 확인해 주세요. (학년 1자리 + 반 + 번호 2자리, 예: 1115)'; msg.className = 'prize-msg'; num.focus(); return; }
      U.closeModal(); done(p);
    }
    num.onkeydown = function (e) { if (e.key === 'Enter') go(); };
    U.modal('학번 넣기', w, [{ label: '시작하기', primary: true, keep: true, fn: go }, { label: '처음 화면' }]);
    setTimeout(function () { num.focus(); }, 50);
  }

  /* ---------- 3) 그 학번의 기록 불러오기 ---------- */
  function remote(id) {
    return new Promise(function (ok) {
      var x = new XMLHttpRequest();
      x.open('GET', '../../' + PATH + id + '.json?t=' + Date.now()); x.timeout = 6000;
      x.onload = function () { try { ok(x.status === 200 ? JSON.parse(x.responseText) : null); } catch (e) { ok(null); } };
      x.onerror = x.ontimeout = function () { ok(null); };
      x.send();
    });
  }
  function login(p, quiz) {
    ST.id = p.id; ST.info = p; ST.quiz = quiz;
    U.setStudent(p.id);
    var s = U.load();
    return remote(p.id).then(function (r) {
      if (r && r['학년도'] && r['학년도'] !== U.schoolYear()) r = null;   // 지난 학년도 기록은 이어받지 않음
      if (r && r.cardIds) r.cardIds.forEach(function (id) { if (!s.cards[id]) s.cards[id] = Date.parse(r['마지막 활동']) || 1; });
      if (r && r.prized) s.prized = true;
      s.quizzes = (s.quizzes || (r && r.quizzes) || []).concat([{ at: stamp(), score: quiz.score, total: quiz.total }]).slice(-30);
      if (!s.first) s.first = (r && r['처음 시작']) || stamp();
      U.save(s);
      return s;
    });
  }
  ST.begin = function (done) {
    gateQuiz(function (quiz) {
      askNumber(quiz, function (p) {
        login(p, quiz).then(function (s) { done(s, p); ST.sync(true); });
      });
    });
  };
  ST.logout = function () { if (ST.id) ST.sync(true); ST.id = null; ST.info = null; U.setStudent(null); };

  /* ---------- 4) 공개 저장소에 활동 기록 ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function stamp() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }
  ST.record = function () {
    var G = SRB.G, s = G.save, p = ST.info, ids = Object.keys(s.cards);
    var all = G.data.places.filter(function (x) { return x.game; });
    return {
      '학번': p.id, '학년도': U.schoolYear(), '학년': p.grade, '반': p.cls, '번호': p.num,
      '찾은 장소 수': ids.length, '전체 장소 수': all.length, '모두 찾음': ids.length >= all.length,
      '찾은 장소': all.filter(function (x) { return s.cards[x.id]; }).map(function (x) { return x.label; }),
      '처음 시작': s.first || '', '마지막 활동': stamp(), '플레이 횟수': s.plays || 0,
      '퀴즈': (s.quizzes || []).map(function (q) { return q.at + ' ' + q.score + '/' + q.total; }),
      cardIds: ids, quizzes: s.quizzes || [], prized: !!s.prized
    };
  };
  ST.sync = function (now) {
    if (!ST.id) return;
    clearTimeout(timer);
    var id = ST.id, rec = ST.record();
    try { localStorage.setItem('srb.explore.rec.' + id, JSON.stringify(rec)); } catch (e) {}
    function send() {
      if (!SRB.ED.hasKey()) return;
      var msg = '서라벌 탐방 활동 ' + id + ' (장소 ' + rec['찾은 장소 수'] + '/' + rec['전체 장소 수'] + ')';
      SRB.ED.putFile(PATH + id + '.json', rec, msg).then(function () {
        try { localStorage.removeItem('srb.explore.rec.' + id); } catch (e) {}
      }, function (e) {
        if (e.status === 409) SRB.ED.putFile(PATH + id + '.json', rec, msg).then(function () { try { localStorage.removeItem('srb.explore.rec.' + id); } catch (er) {} }, function () {});
      });
    }
    if (now) send(); else timer = setTimeout(send, 4000);
  };
  // 열쇠가 없어서 못 올린 기록: 나중에(열쇠가 생기면) 올린다
  ST.flush = function () {
    if (!SRB.ED.hasKey()) return;
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i); if (!k || k.indexOf('srb.explore.rec.') !== 0) continue;
      (function (k) {
        var rec; try { rec = JSON.parse(localStorage.getItem(k)); } catch (e) { return; }
        if (!rec || !rec['학번'] || (ST.id && rec['학번'] === ST.id)) return;
        SRB.ED.putFile(PATH + rec['학번'] + '.json', rec, '서라벌 탐방 활동 ' + rec['학번'] + ' (보관분)').then(function () { localStorage.removeItem(k); }, function () {});
      })(k);
    }
  };
  setTimeout(function () { ST.flush(); }, 8000);
  SRB.ST = ST;
})();
