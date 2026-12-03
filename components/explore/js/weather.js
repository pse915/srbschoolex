/* 서라벌 탐방 — 처음 화면 오른쪽 위: 경주시 오늘 날씨.
   Open-Meteo (무료, 열쇠 필요 없음, 브라우저에서 바로 호출 가능). 30분마다 새로 받고, 인터넷이 없으면 조용히 숨긴다. */
(function () {
  'use strict';
  var U = SRB.U, W = {};
  var URL_ = 'https://api.open-meteo.com/v1/forecast?latitude=35.8562&longitude=129.2247' +
    '&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
    '&timezone=Asia%2FSeoul&forecast_days=1';
  // WMO weather code -> [한국어, 기호, 색]
  function describe(c, day) {
    if (c === 0) return ['맑음', day ? '☀' : '☾', '#f0a020'];
    if (c <= 2) return ['구름 조금', day ? '⛅' : '☁', '#e0a030'];
    if (c === 3) return ['흐림', '☁', '#8a94a0'];
    if (c === 45 || c === 48) return ['안개', '≋', '#9aa4ae'];
    if (c >= 51 && c <= 57) return ['이슬비', '☂', '#4a8ad0'];
    if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return ['비', '☂', '#3a7ac8'];
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return ['눈', '❄', '#6aa6dc'];
    if (c >= 95) return ['천둥번개', '⚡', '#c88a10'];
    return ['', '☁', '#8a94a0'];
  }
  function get(url) {
    return new Promise(function (ok, fail) {
      var x = new XMLHttpRequest();
      x.open('GET', url); x.timeout = 12000;
      x.onload = function () { try { if (x.status === 200) ok(JSON.parse(x.responseText)); else fail(new Error(x.status)); } catch (e) { fail(e); } };
      x.onerror = x.ontimeout = function () { fail(new Error('network')); };
      x.send();
    });
  }
  function show(d) {
    var box = U.$('weather'); if (!box) return;
    var c = d.current, dl = d.daily, ds = describe(c.weather_code, c.is_day);
    var hi = Math.round(dl.temperature_2m_max[0]), lo = Math.round(dl.temperature_2m_min[0]);
    var rain = dl.precipitation_probability_max ? dl.precipitation_probability_max[0] : null;
    box.innerHTML = '';
    var ic = U.el('span', { 'class': 'wx-icon' }, ds[1]); ic.style.color = ds[2];
    box.appendChild(ic);
    var t = U.el('div', { 'class': 'wx-text' });
    t.appendChild(U.el('div', { 'class': 'wx-where' }, '경주 지금'));
    t.appendChild(U.el('div', { 'class': 'wx-now' }, Math.round(c.temperature_2m) + '° ' + ds[0]));
    t.appendChild(U.el('div', { 'class': 'wx-day' }, '최고 ' + hi + '° · 최저 ' + lo + '°' + (rain != null ? ' · 비 ' + rain + '%' : '')));
    box.appendChild(t);
    box.hidden = false;
    W.last = d;
  }
  W.refresh = function () {
    return get(URL_).then(show, function () { if (!W.last && U.$('weather')) U.$('weather').hidden = true; });
  };
  W.init = function () { W.refresh(); setInterval(W.refresh, 30 * 60 * 1000); };
  SRB.W = W;
})();
