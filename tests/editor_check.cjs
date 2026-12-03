// 관리자 수정 모드 확인 (GitHub는 가짜 응답)
//   python -m http.server 8766 --directory components/explore     (separate terminal)
//   node tests/editor_check.cjs        -> docs/screenshots-explore/43~45-*.png
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const OUT='docs/screenshots-explore', URL_=(process.env.EXPLORE_URL||'http://127.0.0.1:8766');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const ctx=await browser.newContext({viewport:{width:1280,height:800},hasTouch:true});
 const page=await ctx.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/404|Failed to load resource/.test(m.text()))errors.push(m.text());});
 const puts=[];
 await page.route('https://api.github.com/**',async r=>{
  const u=r.request().url(), m=r.request().method();
  if(u.includes('/srbschoolex/contents/data/layout-edits.json')&&m==='GET') return r.fulfill({status:404,body:'{}'});
  if(m==='PUT'){puts.push({url:u,body:JSON.parse(r.request().postData())});return r.fulfill({status:201,contentType:'application/json',body:'{}'});}
  return r.fulfill({status:200,contentType:'application/json',body:'{}'});
 });
 await page.goto(URL_+'/');await page.waitForFunction(()=>window.__explore);
 await page.evaluate(()=>{localStorage.clear();localStorage.setItem('srb.explore.github',JSON.stringify({repo:'pse915/srbschoolex-records',token:'test-token',branch:'',pin:''}));});
 await page.reload();await page.waitForFunction(()=>window.__explore);
 // admin button -> wrong password -> right password
 await page.locator('#btnAdmin').click();
 await page.locator('#modalBody input[aria-label="관리자 비밀번호"]').fill('틀림');
 await page.locator('#modalActions button',{hasText:'들어가기'}).click();
 await page.waitForFunction(()=>/맞지 않아요/.test(document.querySelector('.prize-msg').textContent));
 await page.locator('#modalBody input[aria-label="관리자 비밀번호"]').fill('서라벌여자중학교');
 await page.locator('#modalActions button',{hasText:'들어가기'}).click();
 await page.waitForFunction(()=>SRB.ED.open&&document.querySelectorAll('.ed-item').length>5);
 await page.screenshot({path:`${OUT}/43-editor.png`});
 // 2층 plan: drag 1학년 1반 (main inner) to the main outer row, just after the restroom at the west end
 await page.locator('#edTabs button[data-floor="2"]').click();
 const K=k=>page.locator(`#edPlan .ed-item[data-key="${k}"]`);
 assert.match(await K('room-2-0').innerText(),/1학년 1반/);
 const a=await K('room-2-0').boundingBox(), wc=await K('room-2-14').boundingBox();
 await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();
 await page.mouse.move(a.x+20,a.y-20,{steps:5});await page.mouse.move(wc.x+wc.width+3,wc.y+wc.height/2,{steps:10});
 await page.mouse.up();
 let st=await page.evaluate(()=>SRB.ED.state());
 assert.equal(st.floors[2].main.outer[1].id,'room-2-0','moved into the outer row after the restroom');
 assert.ok(!st.floors[2].main.inner.some(x=>x.id==='room-2-0'));
 // west wing: drag a room down past the west stair (vertical move)
 const w0=await K('room-2-7').boundingBox(), ws=await K('westMidStair').boundingBox();
 await page.mouse.move(w0.x+w0.width/2,w0.y+w0.height/2);await page.mouse.down();
 await page.mouse.move(w0.x+w0.width/2,ws.y+ws.height+6,{steps:12});await page.mouse.up();
 st=await page.evaluate(()=>SRB.ED.state());
 const wi=st.floors[2].west.inner.map(x=>x.id||x.anchor);
 assert.ok(wi.indexOf('room-2-7')>wi.indexOf('westMidStair'),'west move: '+wi.join(','));
 // locked stair does not move
 const lb=await K('cornerStair').boundingBox();
 await page.mouse.move(lb.x+10,lb.y+20);await page.mouse.down();await page.mouse.move(lb.x+200,lb.y+20,{steps:8});await page.mouse.up();
 st=await page.evaluate(()=>SRB.ED.state());
 assert.equal(st.floors[2].main.inner[0].anchor,'cornerStair','locked stays');
 // select + rename + resize with the handle
 await K('room-2-0').click();
 await page.locator('#edName').fill('과학 탐구실');
 const h=await page.locator('.ed-handle').boundingBox();
 await page.mouse.move(h.x+h.width/2,h.y+h.height/2);await page.mouse.down();await page.mouse.move(h.x+h.width/2+90,h.y+h.height/2,{steps:6});await page.mouse.up();
 st=await page.evaluate(()=>SRB.ED.state());
 const r0=st.floors[2].main.outer.find(x=>x.id==='room-2-0');
 assert.equal(r0.name,'과학 탐구실');
 assert.ok(r0.span>1.2,'bigger: '+r0.span);
 await page.screenshot({path:`${OUT}/44-editor-edit.png`});
 // add a room, undo it
 const n0=st.floors[2].main.outer.length;
 await page.locator('.ed-bar button',{hasText:'+ 실 추가'}).click();
  assert.equal((await page.evaluate(()=>SRB.ED.state())).floors[2].main.outer.length,n0+1);
 await page.locator('.ed-bar button',{hasText:'되돌리기'}).click();
 assert.equal((await page.evaluate(()=>SRB.ED.state())).floors[2].main.outer.length,n0);
 assert.match(await page.locator('#edStatus').innerText(),/저장 안 된 변경/);
 // touch drag on the tablet: move 1학년 2반 east past the 1학년 교무실
 const t1=await K('room-2-1').boundingBox(), t2=await K('room-2-5').boundingBox();
 const cdp=await ctx.newCDPSession(page);
 const tp=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 await tp('touchStart',t1.x+t1.width/2,t1.y+t1.height/2);
 for(let k=1;k<=10;k++) await tp('touchMove',t1.x+t1.width/2+k*((t2.x+t2.width*0.8)-(t1.x+t1.width/2))/10,t1.y+t1.height/2);
 await tp('touchEnd');
 st=await page.evaluate(()=>SRB.ED.state());
 const mi=st.floors[2].main.inner.map(x=>x.id||x.anchor);
 assert.ok(mi.indexOf('room-2-1')>mi.indexOf('room-2-5'),'touch drag reorders: '+mi.join(','));
 assert.deepEqual(await page.evaluate(()=>SRB.ED.planErrors()),[]);
 // save -> PUT data/layout-edits.json to the layout repo
 await page.locator('.ed-foot button',{hasText:'저장'}).click();
 await page.waitForFunction(()=>/저장했어요/.test(document.getElementById('modalTitle').textContent));
 assert.equal(puts.length,1);
 assert.match(puts[0].url,/repos\/pse915\/srbschoolex\/contents\/data\/layout-edits\.json/);
 const saved=JSON.parse(Buffer.from(puts[0].body.content,'base64').toString('utf8'));
 assert.ok(saved.floors['2'].main.outer.some(x=>x.name==='과학 탐구실'));
 assert.equal(puts[0].body.branch,'main');
 await page.screenshot({path:`${OUT}/45-editor-saved.png`});
 await page.locator('#modalActions button').first().click();
 assert.match(await page.locator('#edStatus').innerText(),/저장된 상태/);
 // ---- no GitHub key: save on this device, names show up after closing ----
 const p2=await (await browser.newContext({viewport:{width:1280,height:800}})).newPage();
 p2.on('pageerror',e=>errors.push(e.message));
 await p2.goto(URL_+'/');await p2.waitForFunction(()=>window.__explore);
 await p2.evaluate(()=>localStorage.clear());await p2.reload();await p2.waitForFunction(()=>window.__explore);
 await p2.locator('#btnAdmin').click();
 await p2.locator('#modalBody input[aria-label="관리자 비밀번호"]').fill('서라벌여자중학교');
 await p2.locator('#modalActions button',{hasText:'들어가기'}).click();
 await p2.waitForFunction(()=>SRB.ED.open);
 await p2.locator('#edTabs button[data-floor="2"]').click();
 await p2.locator('#edPlan .ed-item[data-key="room-2-0"]').click();
 await p2.locator('#edName').fill('과학 탐구실');
 await p2.locator('.ed-foot button',{hasText:'저장'}).click();
 await p2.waitForFunction(()=>/이 기기에 저장했어요/.test(document.getElementById('modalTitle').textContent));
 await p2.locator('#modalActions button').first().click();
 await Promise.all([p2.waitForNavigation(),p2.locator('#editor .ed-close').click()]);
 await p2.waitForFunction(()=>window.__explore);
 const r=await p2.evaluate(async()=>{const p=__explore.MV.byId?__explore.MV.byId('room-2-0'):__explore.data.places.find(x=>x.id==='room-2-0');
   const m=await __explore.E.getMap('floor2'), pt=m.portals.find(x=>x.target==='room-2-0');
   const sg=m.objects.find(o=>o.sign&&Math.abs(o.x-(pt.x+.5))<1.1&&Math.abs(o.y-pt.y)<1.3);
   const rm=await __explore.E.getMap('room-2-0');return [p.label,pt.label,sg&&sg.sign,rm.name];});
 assert.deepEqual(r,['과학 탐구실','과학 탐구실','과학 탐구실','과학 탐구실'],'device save renames everywhere');
 // editor reopens with the device copy
 await p2.locator('#btnAdmin').click();await p2.locator('#modalBody input[aria-label="관리자 비밀번호"]').fill('서라벌여자중학교');
 await p2.locator('#modalActions button',{hasText:'들어가기'}).click();await p2.waitForFunction(()=>SRB.ED.open);
 assert.ok((await p2.evaluate(()=>SRB.ED.state())).floors[2].main.inner.some(x=>x.name==='과학 탐구실'));
 assert.deepEqual(errors,[]);
 await browser.close();console.log('editor check ok');
})().catch(e=>{console.error(e);process.exit(1);});
