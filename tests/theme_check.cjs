// 명절·기념일·학교 행사 테마: 날짜마다 맞는 테마, 나이스 학사일정 연동, 화면
//   python -m http.server 8766 --directory components/explore ; node tests/theme_check.cjs
const {chromium}=require('playwright');const assert=require('node:assert/strict');
const OUT='docs/screenshots-explore',URL_='http://localhost:8766/',TMP=process.env.TEMP;
const EV={days:[{d:'20261224',k:'festival',n:'목련제'},{d:'20261230',k:'graduation',n:'졸업식'},{d:'20261231',k:'winter',n:'겨울방학'},{d:'20270303',k:'opening',n:'입학식·개학식'},
 {d:'20270514',n:'체육대회'},{d:'20270720',k:'summer',n:'여름방학식'},{d:'20270811',k:'opening',n:'개학식'},{d:'20271230',k:'graduation',n:'졸업식'},{d:'20271231',k:'winter',n:'겨울방학'}]};
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true}),errs=[];
 const open=async(iso,q='',ev=EV,w=1880,h=893)=>{
  const c=await b.newContext({viewport:{width:w,height:h}}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route('**/api.open-meteo.com/**',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({current:{temperature_2m:14.2,weather_code:1,is_day:1},daily:{temperature_2m_max:[19],temperature_2m_min:[8],precipitation_probability_max:[10]}})}));
  await p.route('**/data/events.json*',r=>ev?r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(ev)}):r.fulfill({status:404,body:''}));
  await p.addInitScript(iso=>{const D=Date;window.__shift=new D(iso).getTime()-D.now();window.Date=class extends D{constructor(...a){super(...(a.length?a:[D.now()+window.__shift]))}static now(){return D.now()+window.__shift}};},iso);
  await p.goto(URL_+q);await p.waitForFunction(()=>window.__explore);await p.waitForTimeout(500);return p;};
 // 1) 2027년 날짜 규칙
 let p=await open('2027-03-01T10:00:00');
 // 값이 배열이면 1시간마다 번갈아(짝수 시, 홀수 시). 3일 안 = 번갈아, 더 멀면 겹치는 기간을 반반
 const want={'2026-12-13':null,'2026-12-14':'festival','2026-12-16':'festival','2026-12-17':['festival','christmas'],'2026-12-24':['festival','christmas'],'2026-12-25':['festival','christmas'],
  '2026-12-26':['graduation','winter'],'2026-12-30':['graduation','winter'],'2026-12-31':['graduation','winter'],'2027-01-09':['graduation','winter'],'2027-01-10':'winter','2027-01-11':null,
  '2027-01-28':'seollal','2027-02-17':'seollal','2027-02-18':null,'2027-02-19':'samil','2027-02-20':'samil','2027-02-21':['samil','opening'],'2027-03-01':['samil','opening'],'2027-03-11':['samil','opening'],
  '2027-03-12':'opening','2027-03-13':'opening','2027-03-14':null,'2027-05-14':null,'2027-07-09':null,'2027-07-10':'summer','2027-07-30':'summer','2027-07-31':null,
  '2027-08-01':'opening','2027-08-12':'opening','2027-08-13':'liberation','2027-08-25':'liberation','2027-08-26':null,'2027-09-05':'chuseok','2027-09-25':'chuseok','2027-09-26':null,'2027-12-16':null,'2027-12-17':'christmas','2027-12-25':'christmas','2027-12-26':['graduation','winter'],'2028-01-27':'seollal','2028-12-25':'christmas','2031-12-31':'christmas'};
 for(const h of [10,11]){const got=await p.evaluate(([ks,h])=>ks.map(k=>{const a=k.split('-').map(Number),r=SRB.TH.pick(new Date(a[0],a[1]-1,a[2],h));return r?r.id:null;}),[Object.keys(want),h]);
  Object.keys(want).forEach((k,i)=>assert.equal(got[i],Array.isArray(want[k])?want[k][h%2]:want[k],k+' '+h+'시'));}
 const dd=await p.evaluate(()=>[[2027,2,1],[2027,2,3],[2027,4,10],[2026,11,17],[2026,11,30],[2027,5,10]].map(a=>SRB.TH.dday(new Date(a[0],a[1],a[2]))));
 assert.deepEqual(dd,['오늘은 삼일절','오늘은 입학식·개학식','체육대회까지 4일','목련제까지 7일','오늘은 졸업식','']);
 assert.equal(await p.evaluate(()=>document.documentElement.className),'themed th-samil');
 assert.match(await p.locator('#seasonLine').innerText(),/만세.*오늘은 삼일절/);assert.equal(await p.locator('#seasons .on').innerText(),'삼일절');
 // 2) 켜 둔 채 1시간이 지나면 새로 고침 없이 다음 테마로 → 기간이 끝나면 평소 계절로
 await p.evaluate(()=>{window.__shift+=36e5});await p.waitForFunction(()=>SRB.TH.id==='opening');assert.match(await p.locator('#seasonLine').innerText(),/오늘은 삼일절/);
 await p.evaluate(()=>{window.__shift+=13*864e5});await p.waitForFunction(()=>SRB.TH.id===null);await p.waitForTimeout(200);
 assert.deepEqual(await p.evaluate(()=>[U=SRB.U.season,document.documentElement.className,document.documentElement.style.length]),['spring','',0]);
 // 3) 학사일정을 못 받아도 명절·기념일은 된다
 p=await open('2027-09-10T09:00:00','',null);assert.equal(await p.evaluate(()=>SRB.TH.id),'chuseok');
 // 4) 화면
 const DAY={samil:'2027-02-20',liberation:'2027-08-14',seollal:'2027-02-05',chuseok:'2027-09-13',summer:'2027-07-19',winter:'2027-01-10',graduation:'2027-12-28',opening:'2027-03-12',festival:'2026-12-18'};let n=58;
 for(const id of Object.keys(DAY)){
  p=await open(DAY[id]+'T10:00:00');assert.equal(await p.evaluate(()=>SRB.TH.id),id);await p.waitForTimeout(900);
  await p.screenshot({path:`${OUT}/${n++}-theme-${id}.png`});
  await p.evaluate(()=>{SRB.ST.id='1115';SRB.ST.info=SRB.ST.parse('1115');SRB.ST.sync=()=>{};SRB.G.start()});await p.waitForFunction(()=>SRB.E.map&&!SRB.E.paused);await p.waitForTimeout(700);
  await p.evaluate(()=>SRB.E.loadMap('school',[64,55]));await p.waitForTimeout(500);await p.screenshot({path:`${TMP}/t-${id}-g.png`});
  await p.evaluate(()=>SRB.E.loadMap('floor2'));await p.waitForTimeout(400);await p.screenshot({path:`${TMP}/t-${id}-f.png`});
  await p.evaluate(()=>SRB.MV.show({route:true,title:true,tab:1}));await p.waitForTimeout(500);await p.screenshot({path:`${TMP}/t-${id}-m.png`});await p.context().close();
 }
 // 5) 미리 보기 주소
 for(const id of Object.keys(DAY)){p=await open('2027-06-10T10:00:00','?theme='+id);assert.equal(await p.evaluate(()=>SRB.TH.id),id);await p.context().close();}
 p=await open('2027-06-10T10:00:00','?season=winter');assert.deepEqual(await p.evaluate(()=>[SRB.U.season,SRB.TH.id]),['winter',null]);
 assert.deepEqual(errs,[]);console.log('theme check ok');await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
