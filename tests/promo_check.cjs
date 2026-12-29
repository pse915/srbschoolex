// 학교 홍보영상 버튼: 영상 재생, 멈춤·반복·닫기, 막혔을 때 드라이브 재생기, 2분 자동 복귀, ?video
//   python -m http.server 8766 --directory components/explore     (separate terminal)
//   node tests/promo_check.cjs        (H.264 때문에 설치된 Chrome 을 쓴다)
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const URL_=(process.env.EXPLORE_URL||'http://127.0.0.1:8766'),OUT=process.env.OUT||'';
const VID='**/video/promo.mp4';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const open=async(size,path='/',prep)=>{
  const page=await browser.newPage({viewport:{width:size[0],height:size[1]}});page.errs=[];
  page.on('pageerror',e=>page.errs.push(e.message));if(prep)await prep(page);
  await page.goto(URL_+path);await page.waitForFunction(()=>window.__explore);return page;
 };
 const shot=(p,n)=>OUT?p.screenshot({path:`${OUT}/${n}.png`}):null;
 const overlap=p=>p.evaluate(()=>{const r=e=>e.getBoundingClientRect(),a=r(document.getElementById('btnPromo'));
  return [...document.querySelectorAll('#btnTitleMap .go,#btnTitleMap .h1,#btnStart,#btnAdmin,#titleNote')].filter(e=>{const b=r(e);return a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;}).map(e=>e.id||e.className).concat(a.left<0||a.right>innerWidth||a.bottom>innerHeight?['밖']:[]);});
 const real=async()=>{
  const p=await open([1920,1080]);await p.waitForTimeout(800);await shot(p,'1-title-1080');
  await p.click('#btnPromo');
  await p.waitForFunction(()=>{const v=document.querySelector('.pv-video');return v&&v.currentTime>2;},null,{timeout:30000});
  const i=await p.evaluate(()=>{const v=document.querySelector('.pv-video');return{w:v.videoWidth,h:v.videoHeight,d:v.duration,m:v.muted,play:document.getElementById('play').hidden};});
  assert.equal(i.w,1920);assert.equal(i.h,1080);assert.ok(Math.abs(i.d-140.07)<.5);assert.equal(i.m,false);assert.equal(i.play,true,'게임은 시작되지 않음');
  await p.evaluate(()=>{document.querySelector('.pv-video').currentTime=60;});await p.waitForFunction(()=>{const v=document.querySelector('.pv-video');return v.currentTime>61;},null,{timeout:30000});
  await p.click('.promo',{position:{x:900,y:300}});await p.waitForTimeout(400);await shot(p,'2-playing');
  await p.waitForFunction(()=>/quiet/.test(document.getElementById('promo').className),null,{timeout:8000});await shot(p,'3-quiet');
  await p.click('.promo',{position:{x:900,y:300}});await p.click('text=잠깐 멈춤');assert.equal(await p.evaluate(()=>document.querySelector('.pv-video').paused),true);
  await p.click('text=이어 보기');await p.click('text=반복 꺼짐');
  // 재생 중에는 2분 자동 복귀가 끼어들지 않고, 반복이면 끝에서 다시 시작
  await p.evaluate(()=>{__explore.G.idle.ms=300;__explore.G.idle.last=0;document.querySelector('.pv-video').currentTime=138.5;});
  await p.waitForFunction(()=>{const v=document.querySelector('.pv-video');return v&&v.currentTime>.2&&v.currentTime<20&&!v.paused;},null,{timeout:30000});
  // 반복을 끄면 끝나고 처음 화면
  await p.evaluate(()=>{document.getElementById('promo').click();[...document.querySelectorAll('.pv-btn')].find(b=>b.textContent==='반복 켜짐').click();document.querySelector('.pv-video').currentTime=138.5;});
  await p.waitForFunction(()=>document.getElementById('promo').hidden&&!document.querySelector('.pv-video'),null,{timeout:30000});
  assert.equal(await p.evaluate(()=>document.getElementById('title').hidden),false);assert.deepEqual(p.errs,[]);
  return '실제 영상: 재생·건너뛰기·멈춤·반복·끝나면 처음 화면';
 };
 const paused=async()=>{
  const p=await open([1280,800]);await p.click('#btnPromo');await p.waitForFunction(()=>{const v=document.querySelector('.pv-video');return v&&v.currentTime>.5;},null,{timeout:30000});
  await p.evaluate(()=>{document.querySelector('.pv-video').pause();__explore.G.idle.ms=300;__explore.G.idle.last=0;});
  await p.waitForFunction(()=>document.getElementById('promo').hidden,null,{timeout:5000});
  await p.click('#btnPromo');await p.click('.pv-close');assert.equal(await p.evaluate(()=>!!document.querySelector('.pv-video')),false);
  await p.click('#btnTitleMap',{position:{x:200,y:300}});assert.equal(await p.evaluate(()=>document.getElementById('mapview').hidden),false);assert.deepEqual(p.errs,[]);
  return '멈춘 채 두면 자동으로 닫힘, 닫기, 길 안내 그대로';
 };
 const blocked=async()=>{
  const p=await open([1920,1080],'/',q=>q.route(VID,r=>r.abort()));await p.click('#btnPromo');
  await p.waitForSelector('.pv-frame',{timeout:8000});await p.waitForTimeout(5000);await shot(p,'4-fallback');
  assert.match(await p.locator('.pv-frame').getAttribute('src'),/^https:\/\/drive\.google\.com\/file\/d\/[\w-]+\/preview$/);assert.equal(await p.locator('.pv-close').isVisible(),true);await p.click('.pv-close');assert.equal(await p.locator('.pv-frame').count(),0);assert.deepEqual(p.errs,[]);
  return '바로 재생이 막히면 드라이브 재생기로 바뀜';
 };
 const direct=async()=>{
  const p=await open([1920,1080],'/?video');// 브라우저에 따라 바로 나오기도 하고(자동 재생 허용), 한 번 눌러야 하기도 한다
  const how=await (await p.waitForFunction(()=>{const v=document.querySelector('.pv-video');return !document.querySelector('.pv-big').hidden?'tap':v&&v.currentTime>.2?'auto':0;},null,{timeout:15000}).catch(async e=>{throw new Error('시작 안 됨 '+await p.evaluate(()=>{const v=document.querySelector('.pv-video');return JSON.stringify({t:v&&v.currentTime,paused:v&&v.paused,rs:v&&v.readyState,frame:!!document.querySelector('.pv-frame'),msg:document.querySelector('.pv-msg').textContent});}));})).jsonValue();
  await shot(p,'5-video-address');if(how==='tap')await p.click('.pv-big');await p.waitForFunction(()=>{const v=document.querySelector('.pv-video');return v&&v.currentTime>.5;},null,{timeout:30000});
  assert.equal(await p.locator('text=반복 켜짐').count(),1);assert.deepEqual(p.errs,[]);return '?video 주소: 반복 재생 ('+how+')';
 };
 const sizes=async()=>{
  const bad=[];await Promise.all([[3840,2160],[1920,1080],[1366,768],[1280,800],[1024,768],[1080,1920],[820,1180],[375,812]].map(async s=>{
   for(const q of ['/','/?season=summer']){const p=await open(s,q);await p.waitForTimeout(400);const o=await overlap(p);if(o.length)bad.push([s.join('x')+q,o.join()]);if(q==='/')await shot(p,'s-'+s.join('x'));await p.close();}}));
  assert.deepEqual(bad,[]);return '여덟 가지 화면 크기에서 다른 단추와 겹치지 않음';
 };
 const R=await Promise.allSettled([real(),paused(),blocked(),direct(),sizes()]);await browser.close();
 for(const r of R)console.log(r.status==='fulfilled'?'OK  '+r.value:'실패 '+String(r.reason.stack||r.reason).slice(0,900));
 process.exit(R.some(r=>r.status!=='fulfilled')?1:0);
})();
