// 오늘의 서라벌 퀴즈 (버튼 없음, ?quiz 로 열기)
//   python -m http.server 8766 --directory components/explore     (separate terminal)
//   node tests/quiz_check.cjs        -> docs/screenshots-explore/46~47-*.png
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const OUT='docs/screenshots-explore', URL_=(process.env.EXPLORE_URL||'http://127.0.0.1:8766');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(URL_+'/');await page.waitForFunction(()=>window.__explore);
 await page.evaluate(()=>localStorage.clear());
 assert.equal(await page.locator('button:has-text("퀴즈")').count(),0,'no entry button on the title');
 // same day -> same questions, different day -> different
 const same=await page.evaluate(()=>JSON.stringify(SRB.Q.questions())===JSON.stringify(SRB.Q.questions()));
 assert.ok(same);
 const qs=await page.evaluate(()=>SRB.Q.questions(new Date(2026,11,3)));
 assert.equal(qs.length,3);qs.forEach(q=>{assert.equal(q.options.length,4);assert.ok(q.options.includes(q.right));});
 const other=await page.evaluate(()=>SRB.Q.questions(new Date(2026,11,4)).map(q=>q.q).join('|'));
 assert.notEqual(other,qs.map(q=>q.q).join('|'));
 await page.goto(URL_+'/?quiz');await page.waitForFunction(()=>window.__explore&&!document.getElementById('modal').hidden);
 const today=await page.evaluate(()=>SRB.Q.questions());
 for(let i=0;i<3;i++){
  await page.locator('.quiz-opt',{hasText:today[i].right}).first().click();
  assert.match(await page.locator('.quiz-fb').innerText(),/정답이에요/);
  if(i===0) await page.screenshot({path:`${OUT}/46-quiz.png`});
  await page.locator('.quiz-next').click();
 }
 assert.match(await page.locator('.quiz-score').innerText(),/3 \/ 3/);
 await page.screenshot({path:`${OUT}/47-quiz-result.png`});
 await page.reload();await page.waitForFunction(()=>window.__explore&&!document.getElementById('modal').hidden);
 assert.match(await page.locator('#modalBody').innerText(),/이미 풀었어요/);
 assert.deepEqual(errors,[]);
 await browser.close();console.log('quiz check ok');
})().catch(e=>{console.error(e);process.exit(1);});
