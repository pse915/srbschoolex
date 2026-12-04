/* 서라벌 탐방 — 처음 화면 날씨 옆: 오늘 급식.
   data/meal.json 은 GitHub Actions(.github/workflows/meal.yml)가 나이스 열쇠(NEIS_KEY)로 매일 새로 받아 둔다.
   오후 2시가 지나면 다음 급식 날을 보여 준다. 자료가 없으면 숨긴다. */
(function () {
  'use strict';
  var U = SRB.U, M = {};
  function ymd(d) { return d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2); }
  var DAY = ['일', '월', '화', '수', '목', '금', '토'];
  M.pick = function (j, now) {
    now = now || new Date();
    var today = ymd(now), keys = Object.keys((j && j.days) || {}).sort();
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i], m = j.days[k].lunch || j.days[k].dinner || j.days[k].breakfast;
      if (!m || k < today || (k === today && now.getHours() >= 14)) continue;
      var d = new Date(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6));
      return { label: k === today ? '오늘 급식' : (d.getMonth() + 1) + '/' + d.getDate() + '(' + DAY[d.getDay()] + ') 급식', meal: m };
    }
    return null;
  };
  function show(j) {
    var box = U.$('meal'), p = M.pick(j); if (!box) return;
    if (!p) { box.hidden = true; return; }
    box.innerHTML = '';
    box.appendChild(U.el('div', { 'class': 'ml-where' }, '🍚 ' + p.label));
    box.appendChild(U.el('div', { 'class': 'ml-menu' }, p.meal.menu.join(', ')));
    if (p.meal.kcal) box.appendChild(U.el('div', { 'class': 'ml-kcal' }, p.meal.kcal));
    box.hidden = false;
  }
  M.refresh = function () { return U.getJSON('data/meal.json?t=' + Date.now()).then(function (j) { M.last = j; show(j); }, function () { if (M.last) show(M.last); else if (U.$('meal')) U.$('meal').hidden = true; }); };
  M.init = function () { M.refresh(); setInterval(M.refresh, 30 * 60 * 1000); };
  SRB.M = M;
})();
