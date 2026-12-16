// 크리스마스 테마: 2026-12-17~31 자동 적용, 1월 1일에 자동 해제
//   python -m http.server 8766 --directory components/explore ; node tests/xmas_check.cjs
const {chromium}=require('playwright');const assert=require('node:assert/strict');
const OUT='docs/screenshots-explore',URL_='http://localhost:8766/';
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true}),errs=[];
 const open=async(w,h,iso,q='',store)=>{
  const c=await b.newContext({viewport:{width:w,height:h}}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route('**/api.open-meteo.com/**',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({current:{temperature_2m:4.2,weather_code:1,is_day:1},daily:{temperature_2m_max:[9],temperature_2m_min:[-1],precipitation_probability_max:[10]}})}));
  await p.addInitScript(([iso,store])=>{if(store)localStorage.setItem('srb.explore.season',store);const D=Date;window.__shift=new D(iso).getTime()-D.now();
   window.Date=class extends D{constructor(...a){super(...(a.length?a:[D.now()+window.__shift]))}static now(){return D.now()+window.__shift}};},[iso,store]);
  await p.goto(URL_+q);await p.waitForFunction(()=>window.__explore);await p.waitForTimeout(700);return p;};
 const S=p=>p.evaluate(()=>[SRB.U.season,document.documentElement.className]);
 let p=await open(1880,893,'2026-12-18T10:00:00','','winter');
 assert.deepEqual(await S(p),['christmas','xmas'],'saved winter choice gives way during the period');
 await p.screenshot({path:OUT+'/53-xmas-title.png'});
 await p.evaluate(()=>{SRB.ST.id='1115';SRB.ST.info=SRB.ST.parse('1115');SRB.G.start()});
 await p.waitForFunction(()=>SRB.E.map&&!SRB.E.paused);await p.waitForTimeout(900);
 assert.equal(await p.evaluate(()=>SRB.E.walkable(70,56)),false,'tree base blocks');
 assert.ok(await p.evaluate(()=>SRB.E.walkable(69,56)&&SRB.E.walkable(72,56)&&SRB.E.walkable(70,57)),'room to walk round the tree');
 await p.screenshot({path:OUT+'/54-xmas-game.png'});
 await p.evaluate(()=>SRB.E.loadMap('floor2'));await p.waitForTimeout(500);await p.screenshot({path:OUT+'/55-xmas-inside.png'});
 await p.evaluate(()=>SRB.U.modal('학교 소식','창 모양 확인',[{label:'확인',primary:true},{label:'닫기'}]));await p.screenshot({path:process.env.TEMP+'/xm.png'});
 await p.evaluate(()=>{SRB.U.closeModal();SRB.G.toTitle()});await p.click('#btnTitleMap');await p.waitForTimeout(500);await p.screenshot({path:process.env.TEMP+'/xmap.png'});
 await p.evaluate(()=>SRB.MV.setTab(0));await p.waitForTimeout(400);await p.screenshot({path:process.env.TEMP+'/xmap0.png'});
 await p.evaluate(()=>SRB.MV.close());
 // 다른 계절도 고를 수 있지만 기억하지 않고, 2분 뒤 되돌아온다
 await p.click('#seasons [data-season=spring]');await p.waitForFunction(()=>SRB.U.season==='spring');
 assert.deepEqual(await S(p),['spring','']);assert.equal(await p.evaluate(()=>localStorage.getItem('srb.explore.season')),'winter');
 await p.evaluate(()=>{SRB.G.idle.last=0});await p.waitForFunction(()=>SRB.U.season==='christmas');
 // 켜 둔 채 1월 1일이 되면 새로 고침 없이 예전 계절로
 await p.evaluate(()=>{window.__shift+=14*864e5});await p.waitForFunction(()=>SRB.U.season==='winter');await p.waitForTimeout(200);
 assert.deepEqual(await S(p),['winter','']);assert.match(await p.locator('#seasons [data-season=auto]').innerText(),/자동/);
 for(const [d,s] of [['2026-12-16T23:59:00','winter'],['2026-12-31T23:58:00','christmas'],['2027-01-01T00:01:00','winter']]){p=await open(1280,800,d);assert.equal((await S(p))[0],s,d);
  if(s==='christmas')await p.screenshot({path:process.env.TEMP+'/xs.png'});}
 p=await open(1280,800,'2026-07-01T10:00:00','?season=christmas');assert.equal((await S(p))[0],'christmas','preview address');
 assert.deepEqual(errs,[]);console.log('xmas check ok');await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
