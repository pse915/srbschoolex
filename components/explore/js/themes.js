/* 서라벌 탐방 — 기념일·명절·학교 행사 테마.
   · 날짜: 삼일절·광복절(해마다), 설날·추석(아래 음력 표), 방학식·졸업식·입학식·개학식·목련제(나이스 학사일정 → data/events.json).
   · 그날 앞뒤 10일 동안 저절로 바뀐다. 기간이 겹치면
     - 두 날이 3일(TH.NEAR) 안으로 붙어 있을 때(크리스마스·목련제): 1시간마다 번갈아 나온다.
     - 그보다 떨어져 있을 때(크리스마스·졸업식): 겹치는 기간을 반으로 나눠 앞은 앞 행사, 뒤는 뒤 행사.
   · 그림은 tools/theme_art.py 가 만든 theme-<이름>.png, theme-<이름>-big.png (자리와 크기는 크리스마스 장식과 같다).
   · 미리 보기: 주소 끝에 ?theme=samil (liberation seollal chuseok summer winter graduation opening festival christmas) */
(function () {
  'use strict';
  var U = SRB.U, TH = { cur: null, id: null, events: [], DAYS: 10, NEAR: 3 };
  // left·right: 처음 화면 왼쪽·오른쪽 색, gold: 강조색, on: 강조색 위 글자, cols: 줄 장식 색, line: 줄 장식 모양, hat: 머리 장식
  // air: 처음 화면 오른쪽에 떠 있는 그림 [자리, 배율, [[x비율, y비율]…]], fx: 불꽃·풍선
  var T = {
    christmas: { ko: '크리스마스', hi: '메리 크리스마스!', tail: '반짝이는 교정을 걸어 봐요', map: ['메리 크리스마스!', 'Merry Christmas!'], season: 'christmas',
      left: '#b3222e', right: '#861521', gold: '#f3b93c', on: '#6d1019', cols: ['#ff5a4f', '#ffd25a', '#fff1cf', '#ff9a3c'], line: 'bulb', hat: 'santa', twinkle: true },
    samil: { ko: '삼일절', hi: '그날의 만세 소리를 기억해요', map: ['대한 독립 만세!', 'March 1st Independence Movement Day'], season: 'spring',
      left: '#1d4588', right: '#a3242f', gold: '#f6efe0', on: '#1d3566', cols: ['#cd2e3a', '#fffdf8', '#0f4c9c'], line: 'flag', hat: 'flag',
      fall: { n: 34, c: ['#ffffff', '#fbd9e4', '#f6b3cf'], vy: [26, 52], sway: 34, size: [4, 7] }, air: ['deer', 2, [[.12, .24], [.88, .3]]] },
    liberation: { ko: '광복절', hi: '빛을 되찾은 날을 함께 기뻐해요', map: ['빛을 되찾은 날, 광복절', 'National Liberation Day'], season: 'summer',
      left: '#17609c', right: '#123c74', gold: '#ffd0e0', on: '#7a1440', cols: ['#f6b3cf', '#fffdf8', '#cd2e3a', '#4a9ae0'], line: 'flag', hat: 'flag',
      fall: { n: 30, c: ['#f6b3cf', '#ffffff', '#ffd8e6'], vy: [22, 46], sway: 30, size: [4, 7] }, fx: 'fireworks', air: ['deer', 2, [[.12, .5], [.88, .52]]] },
    seollal: { ko: '설날', hi: '새해 복 많이 받으세요', map: ['새해 복 많이 받으세요!', 'Happy Lunar New Year!'], season: 'winter',
      left: '#b9412f', right: '#27457f', gold: '#ffcf5c', on: '#6d1c14', cols: ['#e24a4a', '#f4c23c', '#3f9a5c', '#3a6cc0', '#fffdf8'], line: 'lantern', hat: 'hanbok',
      air: ['cane', 3, [[.11, .56], [.89, .34]]] },
    chuseok: { ko: '추석', hi: '더도 말고 덜도 말고 한가위만 같아라', map: ['풍성한 한가위 보내세요!', 'Happy Chuseok!'], season: 'autumn',
      left: '#8a3f24', right: '#1f2a58', gold: '#ffd56e', on: '#5a2a14', cols: ['#e8702a', '#f4c23c', '#4c9a4c', '#c8342c'], line: 'lantern', hat: 'hanbok',
      fall: { n: 30, c: ['#e8702a', '#f0b04c', '#c8502c', '#ffe9a0'], vy: [34, 62], sway: 42, size: [5, 8] }, air: ['bells', 4, [[.86, .25]]] },
    summer: { ko: '여름방학', hi: '신나는 여름방학!', tail: '건강하고 즐겁게 보내요', map: ['신나는 여름방학!', 'Happy Summer Vacation!'], season: 'summer',
      left: '#0b7fa6', right: '#0a5d80', gold: '#ffd34d', on: '#0a4a66', cols: ['#ff6a5a', '#ffd34d', '#ffffff', '#5ad0e8'], line: 'bunting', hat: 'straw', air: ['bells', 3, [[.87, .25]]] },
    winter: { ko: '겨울방학', hi: '포근한 겨울방학!', tail: '건강하고 즐겁게 보내요', map: ['포근한 겨울방학!', 'Happy Winter Vacation!'], season: 'winter',
      left: '#2f66a6', right: '#234c82', gold: '#d8f0ff', on: '#1d4478', cols: ['#ffffff', '#bfe6ff', '#6ab4f0', '#ffe9a0'], line: 'bulb', hat: 'beanie', twinkle: true, air: ['bells', 2, [[.1, .24], [.89, .32], [.13, .6]]] },
    graduation: { ko: '졸업식', hi: '졸업을 축하합니다!', tail: '앞날을 응원해요', map: ['졸업을 축하합니다!', 'Happy Graduation!'], season: 'winter',
      left: '#533a8c', right: '#392663', gold: '#ffd35c', on: '#43297c', cols: ['#f06a8a', '#ffd35c', '#b48ae0', '#ffffff'], line: 'bunting', hat: 'cap', fx: 'balloons',
      fall: { n: 46, c: ['#f06a8a', '#ffd35c', '#b48ae0', '#ffffff', '#6ad0c0'], vy: [36, 70], sway: 34, size: [4, 7] }, air: ['bells', 2, [[.14, .4], [.86, .3]]] },
    opening: { ko: '입학·개학', hi: '새 학기를 환영해요!', map: ['새 학기를 환영해요!', 'Welcome Back to School!'], season: 'spring',
      left: '#23795a', right: '#1c5c72', gold: '#ffd24a', on: '#174f3c', cols: ['#f48aa8', '#ffcf3c', '#4ab4dc', '#ffffff'], line: 'bunting', hat: 'school', fx: 'balloons',
      fall: { n: 40, c: ['#f7c4d4', '#fbd9e4', '#ffe28a', '#ffffff'], vy: [32, 62], sway: 36, size: [4, 7] } },
    festival: { ko: '목련제', hi: '모두 함께 즐기는 목련제!', tail: '무대로 놀러 오세요', map: ['목련제에 놀러 오세요!', 'Magnolia Festival!'], season: 'winter',
      left: '#8e2f66', right: '#34336e', gold: '#ffd76a', on: '#6a1f4a', cols: ['#f48ab4', '#ffd76a', '#8ae0f0', '#ffffff'], line: 'bulb', hat: 'magnolia', fx: 'fireworks',
      fall: { n: 36, c: ['#fffaf4', '#fbe4ee', '#f7cadb'], vy: [26, 50], sway: 38, size: [5, 8] }, air: ['bells', 2, [[.12, .5], [.88, .46]]] }
  };
  TH.T = T;

  /* ---------- 날짜 ---------- */
  var LUNAR = {                                          // 해: [설날, 추석] (월일)
    2027: [207, 915], 2028: [127, 1003], 2029: [213, 922], 2030: [203, 912], 2031: [123, 1001], 2032: [211, 919], 2033: [131, 908],
    2034: [219, 927], 2035: [208, 916], 2036: [128, 1004], 2037: [215, 924], 2038: [204, 913], 2039: [124, 1002], 2040: [212, 921]
  };
  function day(y, md) { return Math.round(Date.UTC(y, Math.floor(md / 100) - 1, md % 100) / 864e5); }
  function ymd(n) { return day(Math.floor(n / 10000), n % 10000); }
  function today(d) { d = d || new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
  function list(y) {                                     // 그해 앞뒤의 모든 날 {t: 날 번호, k: 테마(없으면 알림만), n: 이름}
    var out = [];
    for (var i = y - 1; i <= y + 1; i++) {
      out.push({ t: day(i, 301), k: 'samil', n: '삼일절' }, { t: day(i, 815), k: 'liberation', n: '광복절' });
      if (LUNAR[i]) out.push({ t: day(i, LUNAR[i][0]), k: 'seollal', n: '설날' }, { t: day(i, LUNAR[i][1]), k: 'chuseok', n: '추석' });
    }
    if (U.XMAS) out.push({ t: day(Math.floor(U.XMAS.from / 10000), 1225), k: 'christmas', n: '크리스마스', lo: ymd(U.XMAS.from), hi: ymd(U.XMAS.to) });
    TH.events.forEach(function (e) { out.push({ t: day(+e.d.slice(0, 4), +e.d.slice(4)), k: T[e.k] ? e.k : null, n: e.n }); });
    return out;
  }
  function preview() { var q = /[?&](?:theme|season)=(\w+)/.exec(location.search); return q && T[q[1]] ? q[1] : null; }
  // 오늘의 테마 {id, n: 행사 이름} 또는 null
  TH.pick = function (d) {
    d = d || new Date();
    var p = preview(), now = today(d);
    if (p && !(/[?&]season=/.test(location.search) && U.SEASONS.indexOf(p) >= 0)) return { id: p, n: T[p].ko };
    var on = TH.on(now, d.getFullYear());
    return on.length ? on[d.getHours() % on.length] : null;
  };
  // 그날 쓰는 테마들 (둘 이상이면 1시간마다 번갈아). 붙어 있는 날끼리 한 묶음, 묶음과 묶음이 겹치면 겹친 기간의 가운데에서 바뀐다.
  TH.on = function (now, y) {
    var groups = [], out = [];
    list(y).filter(function (e) { return e.k; }).map(function (e, i) {
      return { id: e.k, n: e.n, t: e.t, i: i, lo: e.lo === undefined ? e.t - TH.DAYS : e.lo, hi: e.hi === undefined ? e.t + TH.DAYS : e.hi };
    }).sort(function (a, b) { return a.t - b.t || a.i - b.i; }).forEach(function (e) {
      var g = groups[groups.length - 1];
      if (g && e.t - g.list[0].t <= TH.NEAR) { g.list.push(e); return; }
      var a = g && g.list[g.list.length - 1], both = a ? a.hi - e.lo + 1 : 0;      // 앞 묶음과 겹치는 날수
      groups.push({ list: [e], from: both > 0 ? e.lo + Math.floor(both / 2) : -Infinity });
    });
    groups.forEach(function (g, i) {
      if (now < g.from || (groups[i + 1] && now >= groups[i + 1].from && groups[i + 1].from > -Infinity)) return;
      g.list.forEach(function (e) {
        if (now < e.lo || now > e.hi) return;
        for (var k = 0; k < out.length; k++) if (out[k].id === e.id) { if (Math.abs(e.t - now) <= Math.abs(out[k].t - now)) out[k] = e; return; }
        out.push(e);
      });
    });
    return out;
  };
  // 다가오는 가장 가까운 날 (10일 안): "졸업식까지 3일" / "오늘은 졸업식"
  TH.dday = function (d) {
    d = d || new Date(); var now = today(d), b = null;
    list(d.getFullYear()).forEach(function (e) { var g = e.t - now; if (g >= 0 && g <= TH.DAYS && (!b || g < b.g || (g === b.g && e.k && !b.k))) b = { g: g, n: e.n, k: e.k }; });
    return b ? (b.g ? b.n + '까지 ' + b.g + '일' : '오늘은 ' + b.n) : '';
  };
  TH.titleLine = function (season) {                     // 처음 화면 한 줄
    var dd = TH.dday(), c = TH.cur;
    if (!c) return season + (dd ? ' · ' + dd : '');
    var p = TH.pick() || {}, hi = TH.id === 'opening' && !/입학/.test(p.n || '입학') ? '다시 만나서 반가워요!' : c.hi;
    return hi + (dd ? ' · ' + dd : c.tail ? ' ' + c.tail : '');
  };
  TH.chip = function () {                                // 계절 단추 첫 칸에 쓸 이름
    var p = TH.pick(); if (!p) return null;
    return p.id === 'opening' && !/입학/.test(p.n) ? '개학' : T[p.id].ko;
  };
  // 나이스 학사일정 (GitHub Actions 가 매일 새로 받아 둔다). 못 받으면 전에 받은 것을 쓴다.
  TH.load = function () {
    return U.getJSON('data/events.json?t=' + Date.now()).then(function (j) { if (j && j.days) TH.events = j.days; }, function () {});
  };

  /* ---------- 그림과 색 ---------- */
  TH.sheet = function (id) { return id === 'christmas' ? 'xmas-decor' : 'theme-' + id; };
  TH.big = function (id) { return id === 'christmas' ? 'xmas-tree' : 'theme-' + id + '-big'; };
  TH.images = function (id) {
    var l = [TH.sheet(id), TH.big(id)]; if (id === 'christmas') l.push('interior-tiles-christmas');
    return Promise.all(l.map(function (n) { return U.images[n] || U.loadImage(n); }));
  };
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function mix(a, b, k) { a = rgb(a); b = rgb(b); return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * k); }).join(',') + ')'; }
  var VARS = ['left', 'right', 'gold', 'on', 'dark', 'deep', 'stripe', 'line', 'pale', 'sel', 'goldd', 'veil'].map(function (n) { return '--t-' + n; })
    .concat(['--cream', '--paper', '--brick', '--brick-l', '--brick-d', '--line']);
  TH.apply = function (id) {
    var r = document.documentElement, c = id ? T[id] : null, s = r.style;
    TH.id = id || null; TH.cur = c;
    r.className = c ? 'themed th-' + id : '';
    if (!c) { VARS.forEach(function (v) { s.removeProperty(v); }); return; }
    var k = '#000000', w = '#ffffff', dk = rgb(c.left).map(function (v) { return Math.round(v * .32); }).join(',');
    c.main = c.left; c.dark = mix(c.left, k, .34);
    var v = [c.left, c.right, c.gold, c.on, c.dark, mix(c.left, k, .2), mix(c.left, k, .07), mix(c.gold, w, .2), mix(c.gold, w, .68), mix(c.gold, w, .45), mix(c.gold, k, .38), 'rgba(' + dk + ',.58)',
      mix('#fffaf1', c.gold, .06), '#fffaf1', c.left, mix(c.left, w, .14), c.dark, mix('#f0e2d2', c.left, .12)];
    VARS.forEach(function (n, i) { s.setProperty(n, v[i]); });
    c.strong = c.left; c.weak = c.dark;
  };
  SRB.TH = TH;
})();
