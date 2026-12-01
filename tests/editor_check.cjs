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
 // 2층: drag "1-1" to the front of 본관 바깥쪽 row
 await page.locator('#edTabs button[data-floor="2"]').click();
 const box=n=>page.locator('.ed-item',{hasText:new RegExp('^'+n+'(×|고정)')}).first();
 const it=page.locator('.ed-row[data-row="0"] .ed-item').nth(2);
 assert.match(await it.innerText(),/1학년 1반/);
 const a=await it.boundingBox(), target=await page.locator('.ed-row[data-row="1"] .ed-item').nth(0).boundingBox();
 await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();
 await page.mouse.move(a.x+30,a.y+40,{steps:5});await page.mouse.move(target.x+4,target.y+target.height/2,{steps:10});
 await page.mouse.up();
 let st=await page.evaluate(()=>SRB.ED.state());
 assert.equal(st.floors[2].main.outer[0].id,'room-2-0','moved to the outer row');
 assert.ok(!st.floors[2].main.inner.some(x=>x.id==='room-2-0'));
 // locked stair does not move
 const lk=page.locator('.ed-row[data-row="0"] .ed-item.locked').first(), lb=await lk.boundingBox();
 await page.mouse.move(lb.x+10,lb.y+20);await page.mouse.down();await page.mouse.move(lb.x+200,lb.y+20,{steps:8});await page.mouse.up();
 st=await page.evaluate(()=>SRB.ED.state());
 assert.equal(st.floors[2].main.inner[0].anchor,'cornerStair','locked stays');
 // select + rename + resize with the handle
 await page.locator('.ed-row[data-row="1"] .ed-item').nth(0).click();
 await page.locator('#edName').fill('과학 탐구실');
 const h=await page.locator('.ed-handle').boundingBox();
 await page.mouse.move(h.x+h.width/2,h.y+h.height/2);await page.mouse.down();await page.mouse.move(h.x+h.width/2+90,h.y+h.height/2,{steps:6});await page.mouse.up();
 st=await page.evaluate(()=>SRB.ED.state());
 assert.equal(st.floors[2].main.outer[0].name,'과학 탐구실');
 assert.ok(st.floors[2].main.outer[0].span>1.2,'bigger: '+st.floors[2].main.outer[0].span);
 await page.screenshot({path:`${OUT}/44-editor-edit.png`});
 // add a room, undo it
 const n0=st.floors[2].main.outer.length;
 await page.locator('.ed-bar button',{hasText:'+ 실 추가'}).click();
  assert.equal((await page.evaluate(()=>SRB.ED.state())).floors[2].main.outer.length,n0+1);
 await page.locator('.ed-bar button',{hasText:'되돌리기'}).click();
 assert.equal((await page.evaluate(()=>SRB.ED.state())).floors[2].main.outer.length,n0);
 assert.match(await page.locator('#edStatus').innerText(),/저장 안 된 변경/);
 // touch drag on the tablet: move 1-2 one place right
 const t1=await page.locator('.ed-row[data-row="0"] .ed-item').nth(1).boundingBox();
 const cdp=await ctx.newCDPSession(page);
 const tp=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 await tp('touchStart',t1.x+t1.width/2,t1.y+30);
 for(let k=1;k<=10;k++) await tp('touchMove',t1.x+t1.width/2+k*(t1.width*0.12),t1.y+30);
 await tp('touchEnd');
 st=await page.evaluate(()=>SRB.ED.state());
 assert.equal(st.floors[2].main.inner[2].id,'room-2-1','touch drag reorders');
 // save -> PUT data/layout-edits.json to the layout repo
 await page.locator('.ed-foot button',{hasText:'저장'}).click();
 await page.waitForFunction(()=>/저장했어요/.test(document.getElementById('modalTitle').textContent));
 assert.equal(puts.length,1);
 assert.match(puts[0].url,/repos\/pse915\/srbschoolex\/contents\/data\/layout-edits\.json/);
 const saved=JSON.parse(Buffer.from(puts[0].body.content,'base64').toString('utf8'));
 assert.equal(saved.floors['2'].main.outer[0].name,'과학 탐구실');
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
 await p2.locator('.ed-row[data-row="0"] .ed-item').nth(2).click();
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
