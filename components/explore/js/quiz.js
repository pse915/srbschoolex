/* 서라벌 탐방 — 오늘의 서라벌 퀴즈 (진입 버튼은 아직 없음: 선생님 확인용으로 주소 ?quiz 로만 열림).
   하루 3문제. 날짜로 문제를 골라서 같은 날에는 누구에게나 같은 문제가 나온다.
   학교 장소 문제(몇 층? 어느 동?)는 places.json에서 자동으로 만들고, 경주·신라 문제는 아래 목록에서 고른다.
   결과는 이 기기에만 저장(srb.explore.quiz). 서버로 보내지 않는다. */
(function () {
  'use strict';
  var U = SRB.U, Q = {}, KEY = 'srb.explore.quiz', PER_DAY = 3;
  // 학칙·소지 불가 물품·용의 복장 (정답은 항상 a[0], 보여 줄 때 섞음)
  var BANK = [
   {
    "q": "학생이 다른 학생에게 지켜야 할 것으로 학칙에 나온 것은?",
    "a": [
     "다른 학생의 인권과 학습권을 존중하고 보호한다",
     "친한 친구만 존중한다",
     "쉬는 시간에는 신경 쓰지 않아도 된다",
     "선생님이 볼 때만 지킨다"
    ],
    "why": "학칙 ②: 학생은 다른 학생의 인권과 학습권을 존중하고 보호해야 해요."
   },
   {
    "q": "학생은 누구를 존중해야 할까요?",
    "a": [
     "다른 학생과 교직원 모두",
     "선생님만",
     "같은 반 친구만",
     "선배만"
    ],
    "why": "학칙 ③: 학생은 다른 학생이나 교직원을 존중해야 해요."
   },
   {
    "q": "수업과 과제에 대한 학생의 태도로 알맞은 것은?",
    "a": [
     "성실히 참여하고 최선을 다한다",
     "재미있는 수업만 듣는다",
     "과제는 친구 것을 베낀다",
     "시험 기간에만 열심히 한다"
    ],
    "why": "학칙 ④: 교육활동에 성실히 참여하고, 수업과 과제에 최선을 다해야 해요."
   },
   {
    "q": "학교폭력에 대해 학생이 해야 할 일은?",
    "a": [
     "예방을 위해 노력하고, 가해 행위에는 책임을 진다",
     "모른 척한다",
     "장난이면 괜찮다",
     "선생님께만 맡긴다"
    ],
    "why": "학칙 ⑤: 학교폭력 예방을 위해 노력하고, 가해 행위 등에 대한 책임을 져야 해요."
   },
   {
    "q": "학교의 장과 교원의 정당한 생활지도에 대해 학생은?",
    "a": [
     "존중하고 따라야 한다",
     "마음에 들 때만 따른다",
     "무시해도 된다",
     "친구와 상의해서 정한다"
    ],
    "why": "학칙 ①: 학칙을 지키고, 학교의 장과 교원의 정당한 학생생활지도를 존중하며 따라야 해요."
   },
   {
    "q": "다음 중 학교에 가져올 수 없는 물건은?",
    "a": [
     "고데기",
     "필통",
     "우산",
     "물병"
    ],
    "why": "드라이기·고데기 같은 미용기구는 화재 위험이 커서 가져올 수 없어요."
   },
   {
    "q": "다음 중 학교에 가져올 수 없는 물건은?",
    "a": [
     "레이저 포인터",
     "색연필",
     "줄넘기",
     "손수건"
    ],
    "why": "레이저 포인터 등 레이저 기구는 소지할 수 없어요."
   },
   {
    "q": "학교에 타고 오면 안 되는 것은?",
    "a": [
     "전동킥보드",
     "걸어서 오기",
     "버스",
     "부모님 차"
    ],
    "why": "차량, 오토바이, 전동킥보드 같은 개인형 이동장치(PM)는 소지 불가 물품이에요."
   },
   {
    "q": "소형 카메라나 도청기를 가져오면 안 되는 까닭은?",
    "a": [
     "다른 사람의 사생활을 침해할 수 있어서",
     "너무 비싸서",
     "무거워서",
     "배터리가 빨리 닳아서"
    ],
    "why": "도청기, 소형 카메라 등 타인의 사생활을 크게 침해할 우려가 있는 물건은 안 돼요."
   },
   {
    "q": "다음 중 소지 불가 물품이 아닌 것은?",
    "a": [
     "교과서",
     "라이터",
     "폭죽",
     "부탄가스"
    ],
    "why": "라이터·폭죽(화재 위험), 부탄가스(향정신성·위험 물질)는 가져올 수 없어요."
   },
   {
    "q": "공구류, 각목, 쇠파이프를 가져올 수 없는 까닭은?",
    "a": [
     "흉기로 쓰일 가능성이 커서",
     "교실이 좁아서",
     "소리가 커서",
     "무게 제한 때문에"
    ],
    "why": "공구류, 각목, 쇠파이프, 도검류 등은 흉기로 사용될 가능성이 큰 물건이에요."
   },
   {
    "q": "도박과 관련된 물품은?",
    "a": [
     "모든 형태가 금지된다",
     "돈을 걸지 않으면 괜찮다",
     "점심시간에는 괜찮다",
     "3학년만 허용된다"
    ],
    "why": "모든 형태의 도박과 관련된 물품은 소지할 수 없어요."
   },
   {
    "q": "동복에서 조끼는 어떻게 할까요?",
    "a": [
     "자율로 선택해 입을 수 있다",
     "반드시 입어야 한다",
     "입으면 안 된다",
     "겨울에만 반드시 입는다"
    ],
    "why": "동복 조끼는 자율로 선택해서 입을 수 있어요."
   },
   {
    "q": "추울 때 입을 수 있는 방한용 덧옷의 형태는?",
    "a": [
     "단추나 지퍼가 달려 쉽게 입고 벗는 것",
     "머리부터 뒤집어쓰는 후드티",
     "긴 롱패딩만",
     "아무 옷이나"
    ],
    "why": "방한용 덧옷은 쉽게 입고 벗을 수 있는 단추·지퍼 형태만 입어요."
   },
   {
    "q": "춘추복은 어떤 복장일까요?",
    "a": [
     "동복에서 재킷을 뺀 복장",
     "하복에 재킷을 더한 복장",
     "체육복",
     "생활복만"
    ],
    "why": "춘추복은 동복에서 재킷을 제외한 복장이에요."
   },
   {
    "q": "하복을 입을 때 치마 대신 입을 수 있는 것은?",
    "a": [
     "동복 바지",
     "청바지",
     "체육복 반바지",
     "트레이닝 바지"
    ],
    "why": "하복은 치마 대신 동복 바지를 입을 수 있어요."
   },
   {
    "q": "동복·춘추복·하복을 입는 시기는 누가 정할까요?",
    "a": [
     "학생이 계절에 맞게 자율로",
     "담임 선생님이 날짜를 정해서",
     "학생회가 투표로",
     "교장 선생님이 매일"
    ],
    "why": "교복 착용 시기는 학생이 계절 특성에 맞추어 자율적으로 조정할 수 있어요."
   },
   {
    "q": "교복의 길이와 폭은?",
    "a": [
     "임의로 줄이면 안 된다",
     "조금은 줄여도 된다",
     "치마만 줄여도 된다",
     "바지만 줄여도 된다"
    ],
    "why": "교복의 길이와 폭을 임의로 줄여서는 안 돼요."
   },
   {
    "q": "실외화로 신을 수 없는 신발은?",
    "a": [
     "뒤쪽이 트인 신발(슬리퍼·샌들 등)",
     "운동화",
     "단화",
     "활동하기 편한 신발"
    ],
    "why": "실외화는 뒤쪽이 개방된 형태를 제외한, 활동하기 편한 신발을 신어요."
   },
   {
    "q": "실내화로 알맞은 것은?",
    "a": [
     "실내용 슬리퍼나 흰색 운동화형 실내화(실외화와 따로)",
     "등교할 때 신은 운동화",
     "아무 색 운동화",
     "맨발"
    ],
    "why": "실내화는 실내용 슬리퍼 또는 흰색 운동화형 실내화를 신고, 실외화와 섞어 신지 않아요."
   },
   {
    "q": "동복 체육복 상의 속에 입을 수 있는 티셔츠 색은?",
    "a": [
     "흰색, 회색, 검정색",
     "빨간색",
     "형광색",
     "무늬가 화려한 색"
    ],
    "why": "동복 체육복 속 티셔츠는 무채색(흰색, 회색, 검정색)으로 입을 수 있어요."
   },
   {
    "q": "명찰은 언제 달아야 할까요?",
    "a": [
     "교내에서 항상",
     "행사 날에만",
     "월요일에만",
     "선생님이 말할 때만"
    ],
    "why": "명찰은 교내에서 항상 착용해요."
   },
   {
    "q": "두발 규정으로 맞는 것은?",
    "a": [
     "길이는 자유, 염색과 파마는 금지",
     "짧게 잘라야 한다",
     "염색은 괜찮다",
     "파마는 괜찮다"
    ],
    "why": "머리 길이는 제한하지 않지만 염색과 파마는 금지예요."
   },
   {
    "q": "화장 규정으로 맞는 것은?",
    "a": [
     "색조화장은 일체 금지",
     "립스틱은 괜찮다",
     "행사 날엔 괜찮다",
     "3학년은 괜찮다"
    ],
    "why": "색조화장은 일체 금지예요."
   },
   {
    "q": "허용되지 않는 장신구는?",
    "a": [
     "귀걸이와 피어싱",
     "활동에 방해되지 않는 반지",
     "활동에 방해되지 않는 목걸이",
     "시계"
    ],
    "why": "귀걸이와 피어싱은 허용하지 않아요. 반지·목걸이는 허용하되 활동에 방해되면 제한해요."
   },
   {
    "q": "렌즈에 대한 규정으로 맞는 것은?",
    "a": [
     "유색렌즈와 서클렌즈는 안 된다",
     "서클렌즈는 괜찮다",
     "유색렌즈는 괜찮다",
     "렌즈는 모두 안 된다"
    ],
    "why": "유색렌즈 혹은 서클렌즈의 착용을 허용하지 않아요."
   },
   {
    "q": "손·발톱의 하얀 부분은 몇 mm를 넘지 않아야 할까요?",
    "a": [
     "2mm",
     "5mm",
     "1cm",
     "제한 없음"
    ],
    "why": "손·발톱의 하얀색 부분이 2mm를 넘지 않도록 하고, 네일아트는 금지예요."
   },
   {
    "q": "가방의 크기 규정은?",
    "a": [
     "교과서가 들어가는 크기 이상",
     "작은 크로스백",
     "지정된 학교 가방만",
     "가방은 들고 오지 않는다"
    ],
    "why": "가방은 편리한 것으로 하되, 교과서가 들어가는 크기 이상이어야 해요."
   },
   {
    "q": "하절기(여름)에 교복과 생활복은?",
    "a": [
     "섞어서 입을 수 있다",
     "생활복만 입어야 한다",
     "교복만 입어야 한다",
     "체육복만 입는다"
    ],
    "why": "하절기에는 교복과 생활복을 혼용해서 입을 수 있어요."
   },
   {
    "q": "분실 위험이 있는 비싼 장신구는?",
    "a": [
     "허용하지 않는다",
     "허용한다",
     "주머니에 넣으면 괜찮다",
     "담임 선생님께 맡기면 늘 괜찮다"
    ],
    "why": "분실 위험이 있는 고가의 장신구는 허용하지 않아요."
   }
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
