/* 서라벌 탐방 — 오늘의 서라벌 퀴즈 (진입 버튼은 아직 없음: 선생님 확인용으로 주소 ?quiz 로만 열림).
   하루 3문제. 날짜로 문제를 골라서 같은 날에는 누구에게나 같은 문제가 나온다.
   학교 장소 문제(몇 층? 어느 동?)는 places.json에서 자동으로 만들고, 경주·신라 문제는 아래 목록에서 고른다.
   결과는 이 기기에만 저장(srb.explore.quiz). 서버로 보내지 않는다. */
(function () {
  'use strict';
  var U = SRB.U, Q = {}, KEY = 'srb.explore.quiz', PER_DAY = 3;
  // 경주·신라 상식 (정답은 항상 a[0], 보여 줄 때 섞음)
  var BANK = [
    { q: '첨성대는 무엇을 하던 곳으로 알려져 있을까요?', a: ['하늘(별)을 살피던 곳', '왕이 살던 궁궐', '물건을 사고팔던 시장', '군사 훈련장'], why: '첨성대는 신라 선덕여왕 때 만든, 동양에서 가장 오래된 천문대 가운데 하나예요.' },
    { q: '불국사와 석굴암이 함께 있는 산은?', a: ['토함산', '남산', '한라산', '지리산'], why: '불국사와 석굴암은 경주 토함산에 있고, 1995년 유네스코 세계유산이 되었어요.' },
    { q: '신라의 수도는 지금의 어느 도시일까요?', a: ['경주', '부여', '공주', '개성'], why: '신라는 약 천 년 동안 서라벌(지금의 경주)을 수도로 삼았어요.' },
    { q: '"서라벌"은 무엇을 부르던 이름일까요?', a: ['신라의 수도(경주)', '고구려의 산', '백제의 강', '조선의 궁궐'], why: '서라벌은 신라의 수도, 지금의 경주를 부르던 옛 이름이에요. 우리 학교 이름도 여기서 왔어요.' },
    { q: '대릉원에 있는, 금관이 나온 신라 무덤의 이름은?', a: ['천마총', '무령왕릉', '장군총', '태조왕릉'], why: '천마총에서는 하늘을 나는 말 그림(천마도)과 금관이 나왔어요.' },
    { q: '신라 최초의 여왕은 누구일까요?', a: ['선덕여왕', '진덕여왕', '진성여왕', '신사임당'], why: '선덕여왕은 신라 최초의 여왕으로, 첨성대와 분황사를 지었어요.' },
    { q: '밤에 연못에 비친 모습이 아름다운 경주의 궁궐 터 연못은?', a: ['동궁과 월지', '경회루', '향원정', '부용지'], why: '동궁과 월지(옛 이름 안압지)는 신라 왕궁의 별궁 터예요.' },
    { q: '삼국을 하나로 통일한 나라는?', a: ['신라', '고구려', '백제', '가야'], why: '신라는 676년에 삼국을 통일했어요.' },
    { q: '성덕대왕신종의 다른 이름으로 알려진 것은?', a: ['에밀레종', '보신각종', '상원사종', '자유의 종'], why: '성덕대왕신종은 에밀레종이라는 이름으로도 알려져 있고, 국립경주박물관에 있어요.' },
    { q: '석굴암 본존불은 무엇으로 만들었을까요?', a: ['화강암(돌)', '청동', '나무', '흙'], why: '석굴암은 화강암을 다듬어 쌓은 인공 석굴이에요.' },
    { q: '경주 남산에 특히 많이 남아 있는 문화유산은?', a: ['불상과 탑', '성곽', '서원', '도자기 가마'], why: '경주 남산에는 신라의 불상과 탑이 아주 많이 남아 있어 "지붕 없는 박물관"이라고 불려요.' },
    { q: '불국사에 있는 두 탑의 이름은?', a: ['다보탑과 석가탑', '미륵사지 석탑과 정림사지 탑', '분황사 탑과 감은사 탑', '원각사 탑과 경천사 탑'], why: '불국사 대웅전 앞에는 다보탑과 석가탑이 나란히 서 있어요.' }
  ];
  // 문제 목록: 이 기기에 저장한 것(관리자 [퀴즈 편집]) > data/quiz.json > 위 기본 목록
  var LOCAL = 'srb.explore.quizBank', fileBank = null;
  Q.LOCAL = LOCAL;
  Q.local = function () { try { return JSON.parse(localStorage.getItem(LOCAL) || 'null'); } catch (e) { return null; } };
  Q.load = function () {
    return U.getJSON('data/quiz.json?t=' + Date.now()).then(function (j) { fileBank = j; return Q.bank(); }, function () { return Q.bank(); });
  };
  Q.fileBank = function () { return fileBank; };
  Q.bankFile = function () {   // {saved, items}
    var loc = Q.local(), f = fileBank;
    if (loc && loc.items && (!f || String(loc.saved || '') > String(f.saved || ''))) return loc;
    if (f && f.items) return f;
    return { saved: '', items: BANK };
  };
  Q.bank = function () { var b = Q.bankFile().items.filter(function (x) { return x && x.q && x.a && x.a.length >= 2; }); return b.length ? b : BANK; };
  Q.defaultBank = function () { return JSON.parse(JSON.stringify(BANK)); };
  function get() { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch (e) { return {}; } }
  function put(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
  function today(d) { d = d || new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  // small seeded random so the same day gives the same questions
  function rng(seed) { var s = 0; for (var i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function shuffle(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var WING = { main: '본관', west: '서쪽 동' };
  function placeQuestion(p, r) {
    if (r() < 0.6) return { q: p.label + U.josa(p.label, '은', '는') + ' 몇 층에 있을까요?', a: [p.floor + '층'].concat(shuffle([1, 2, 3, 4].filter(function (f) { return f !== p.floor; }), r).map(function (f) { return f + '층'; })),
      why: p.label + U.josa(p.label, '은', '는') + ' ' + p.floor + '층 ' + (WING[p.wing] || '') + '에 있어요. 게임에서 직접 찾아가 보세요!' };
    var other = p.wing === 'main' ? '서쪽 동' : '본관';
    return { q: p.label + U.josa(p.label, '은', '는') + ' 어느 건물 쪽에 있을까요?', a: [WING[p.wing], other, '별관(목련관)', '운동장'],
      why: p.label + U.josa(p.label, '은', '는') + ' ' + p.floor + '층 ' + WING[p.wing] + '에 있어요.' };
  }
  Q.questions = function (d, bankList) {
    var r = rng('srb-quiz-' + today(d)), places = (SRB.G && SRB.G.data ? SRB.G.data.places : []).filter(function (p) {
      return p.game && p.floor >= 1 && (p.wing === 'main' || p.wing === 'west') && !/^\d학년 \d+반$/.test(p.label) && p.label !== '화장실';
    });
    var list = [];
    if (places.length) { var ps = shuffle(places, r); list.push(placeQuestion(ps[0], r)); list.push(placeQuestion(ps[1], r)); }
    var bank = shuffle(bankList || Q.bank(), r), bi = 0;
    while (list.length < PER_DAY && bi < bank.length) list.push(bank[bi++]);
    return shuffle(list, r).map(function (x) { return { q: x.q, right: x.a[0], options: shuffle(x.a, r), why: x.why }; });
  };
  Q.todayResult = function () { var s = get(); return s.date === today() ? s : null; };

  // mode.preview: 관리자 미리 풀어보기 (mode.items 목록에서, 결과 저장 안 함)
  Q.open = function (mode) {
    mode = mode || {};
    var qs = mode.preview ? shuffle(mode.items, rng(String(Date.now()))).slice(0, PER_DAY).map(function (x) { var r = rng(x.q + Date.now()); return { q: x.q, right: x.a[0], options: shuffle(x.a, r), why: x.why || '' }; }) : Q.questions(),
      i = 0, score = 0, done = mode.preview ? null : Q.todayResult(), N = qs.length;
    if (done && done.finished) {
      U.modal('오늘의 서라벌 퀴즈', '오늘은 이미 풀었어요! ' + done.score + ' / ' + PER_DAY + ' 맞혔어요. 내일 새 문제가 나와요.', [{ label: '닫기' }]);
      return;
    }
    function ask() {
      var x = qs[i], w = U.el('div', { 'class': 'quiz' });
      w.appendChild(U.el('p', { 'class': 'quiz-n' }, '문제 ' + (i + 1) + ' / ' + N));
      w.appendChild(U.el('p', { 'class': 'quiz-q' }, x.q));
      var opts = U.el('div', { 'class': 'quiz-opts' }), fb = U.el('p', { 'class': 'quiz-fb' }), answered = false;
      x.options.forEach(function (o) {
        var b = U.el('button', { type: 'button', 'class': 'quiz-opt' }, o);
        b.onclick = function () {
          if (answered) return; answered = true;
          var ok = o === x.right; if (ok) score++;
          var bs = opts.children; for (var k = 0; k < bs.length; k++) { if (bs[k].textContent === x.right) bs[k].className += ' right'; else if (bs[k] === b) bs[k].className += ' wrong'; bs[k].disabled = true; }
          fb.textContent = (ok ? '정답이에요! ' : '아쉬워요. 정답은 "' + x.right + '" ') + x.why;
          fb.className = 'quiz-fb ' + (ok ? 'ok' : 'no');
          next.hidden = false;
        };
        opts.appendChild(b);
      });
      w.appendChild(opts); w.appendChild(fb);
      var next = U.el('button', { type: 'button', 'class': 'primary quiz-next' }, i + 1 < N ? '다음 문제' : '결과 보기');
      next.hidden = true;
      next.onclick = function () { i++; if (i < N) ask(); else finish(); };
      w.appendChild(next);
      U.modal(mode.preview ? '미리 풀어보기' : '오늘의 서라벌 퀴즈', w, [{ label: '그만하기' }]);
    }
    function finish() {
      if (!mode.preview) put({ date: today(), score: score, finished: true, best: Math.max(score, get().best || 0) });
      var w = U.el('div', { 'class': 'quiz' });
      w.appendChild(U.el('p', { 'class': 'quiz-score' }, score + ' / ' + N));
      w.appendChild(U.el('p', null, score === N ? '모두 맞혔어요! 오늘의 서라벌 박사예요.' : score ? '잘했어요! 내일 또 도전해 보세요.' : '내일 다시 도전해 보세요. 게임에서 장소를 찾아보면 도움이 돼요.'));
      U.modal(mode.preview ? '미리 풀어보기 결과' : '퀴즈 결과', w, [{ label: '닫기', primary: true }]);
    }
    ask();
  };
  SRB.Q = Q;
})();
