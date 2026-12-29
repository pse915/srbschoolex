/* 학교 홍보영상 — 처음 화면의 [학교 홍보영상] 버튼.
   LOCAL: 이 홈페이지에 함께 올린 영상 파일. 비워 두면('') 바로 드라이브 재생기를 연다.
   DRIVE: 구글 드라이브에 '링크가 있는 사람 누구나 보기'로 공유한 파일(공유 링크의 /d/ 와 /view 사이 글자). LOCAL 을 틀 수 없을 때도 이것을 쓴다.
          드라이브 원본 파일 주소를 <video>에 바로 넣으면 구글이 막으므로 드라이브 재생기를 쓴다.
   주소 끝에 ?video 를 붙이면 바로 영상이 열리고 계속 반복한다(반복은 LOCAL 만).
   Plain ES5 for the Flip2 built-in browser. */
(function () {
  'use strict';
  var U = SRB.U, PV = { open: false };
  var LOCAL = 'video/promo.mp4', DRIVE = '1e6UwH497Ck5OgkQB7HtS2FEfY3Wm4Jd_';
  var WAIT = 20000;                         // 이 시간(밀리초) 안에 시작하지 못하면 드라이브 재생기로 바꾼다
  var box, v, frame, msg, big, bLoop, bPause, timer = 0, hideTimer = 0, loop = false, full = false;
  PV.page = 'https://drive.google.com/file/d/' + DRIVE + '/preview';

  function button(cls, text, fn) {
    var b = U.el('button', { type: 'button', 'class': cls }, text);
    b.onclick = function (e) { e.stopPropagation(); fn(); };
    return b;
  }
  function build() {
    box = U.el('section', { id: 'promo', 'class': 'promo', 'aria-label': '학교 홍보영상' });
    msg = U.el('p', { 'class': 'pv-msg', role: 'status' });
    big = button('pv-big', '▶ 눌러서 재생', play);
    var bar = U.el('div', { 'class': 'pv-bar' });
    bPause = button('pv-btn', '잠깐 멈춤', toggle);
    bLoop = button('pv-btn', '', function () { loop = !loop; label(); });
    bar.appendChild(bPause); bar.appendChild(button('pv-btn', '처음부터', restart)); bar.appendChild(bLoop);
    bar.appendChild(button('pv-btn pv-close', '닫기', PV.close));
    box.appendChild(msg); box.appendChild(big); box.appendChild(bar);
    box.onclick = function () { if (v) bars(); };
    U.$('app').appendChild(box);
  }
  function label() { bLoop.textContent = loop ? '반복 켜짐' : '반복 꺼짐'; bLoop.className = 'pv-btn' + (loop ? ' on' : ''); }
  function say(t) { msg.textContent = t; msg.hidden = !t; }
  function bars() {                          // 누르면 단추가 나오고, 재생 중에는 4초 뒤 숨는다
    box.className = box.className.replace(' quiet', '');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () { if (PV.open && v && !v.paused && !v.ended) box.className += ' quiet'; }, 4000);
  }
  function play() {
    if (!v) return;
    big.hidden = true;
    var p = v.play();                        // 오래된 브라우저는 아무것도 돌려주지 않는다
    if (p && p.then) p.then(null, function (e) {
      if (!v || !PV.open) return;
      if (e && e.name === 'NotAllowedError') { clearTimeout(timer); say(''); big.hidden = false; }      // 누른 적이 없으면 소리 있는 영상은 막힌다
    });
  }
  function toggle() { if (!v) return; if (v.paused) play(); else v.pause(); bars(); }
  function restart() { if (!v) return; v.currentTime = 0; play(); bars(); }
  function drop() {                          // 내려받기를 멈추고 메모리를 비운다
    clearTimeout(timer); clearTimeout(hideTimer);
    if (v) { var o = v; v = null; o.pause(); o.removeAttribute('src'); try { o.load(); } catch (e) {} if (o.parentNode) o.parentNode.removeChild(o); }
    if (frame) { if (frame.parentNode) frame.parentNode.removeChild(frame); frame = null; }
  }
  function useFrame() {                      // 바로 틀지 못할 때: 구글 드라이브 재생기
    if (!PV.open || frame) return;
    drop(); say(''); big.hidden = true;
    frame = U.el('iframe', { 'class': 'pv-frame', src: PV.page, title: '학교 홍보영상', allowfullscreen: '' });
    box.insertBefore(frame, box.firstChild); box.className = 'promo framed';
  }
  function goFull() {
    var d = document, e = d.documentElement, f = e.requestFullscreen || e.webkitRequestFullscreen || e.webkitRequestFullScreen;
    if (!f || d.fullscreenElement || d.webkitFullscreenElement) return;
    try { var p = f.call(e); full = true; if (p && p.then) p.then(null, function () { full = false; }); } catch (x) { full = false; }
  }
  function offFull() {
    var d = document, f = d.exitFullscreen || d.webkitExitFullscreen || d.webkitCancelFullScreen;
    if (full && f && (d.fullscreenElement || d.webkitFullscreenElement)) { try { var p = f.call(d); if (p && p.then) p.then(null, function () {}); } catch (x) {} }
    full = false;
  }
  PV.show = function (opts) {
    if (PV.open) return;
    if (!box) build();
    PV.open = true; loop = !!(opts && opts.loop); label();
    box.className = 'promo'; box.hidden = false; big.hidden = true; say('영상을 불러오고 있어요…');
    if (!(opts && opts.auto)) goFull();
    if (!LOCAL) { useFrame(); return; }
    v = U.el('video', { 'class': 'pv-video', playsinline: '', 'webkit-playsinline': '', preload: 'auto' });
    var me = v;
    v.onerror = function () { if (v === me) useFrame(); };
    v.onplaying = function () { if (v !== me) return; clearTimeout(timer); say(''); big.hidden = true; bPause.textContent = '잠깐 멈춤'; bars(); };
    v.onwaiting = function () { if (v === me) say('잠시만 기다려 주세요…'); };
    v.onpause = function () { if (v === me) { bPause.textContent = '이어 보기'; bars(); } };
    v.onended = function () { if (v !== me) return; if (loop) restart(); else PV.close(); };
    v.src = LOCAL;
    box.insertBefore(v, box.firstChild);
    clearTimeout(timer); timer = setTimeout(useFrame, WAIT);
    play(); bars();
  };
  PV.close = function () {
    if (!PV.open) return;
    PV.open = false; drop(); offFull(); box.hidden = true;
    SRB.G.idle.last = Date.now(); SRB.TF.start();
  };
  // 재생 중이면 '2분 동안 조작 없음'으로 처음 화면에 돌아가지 않게 한다. 드라이브 재생기는 끝난 때를 알 수 없어 5분까지 둔다.
  PV.busy = function () { return PV.open && (v ? !v.paused : !!frame && Date.now() - SRB.G.idle.last < 300000); };
  PV.init = function () {
    U.$('btnPromo').onclick = function (e) { if (e) e.stopPropagation(); PV.show(); };
    window.addEventListener('keydown', function (e) { if (PV.open && e.key === 'Escape') PV.close(); });
  };
  SRB.PV = PV;
})();
