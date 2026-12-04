// 입장 퀴즈 3문제 → 학번 → 학번별 장소 카드·활동 기록
//   python -m http.server 8766 --directory components/explore ; node tests/student_check.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('**/api.open-meteo.com/**', r => r.abort());
  const puts = [];
  await p.route('**/api.github.com/**', r => { const q = r.request(); if (q.method() === 'PUT') { puts.push({ url: q.url(), body: JSON.parse(q.postData()) }); return r.fulfill({ status: 201, body: '{}' }); } return r.fulfill({ status: 404, body: '{}' }); });
  await p.goto('http://localhost:8766/'); await p.waitForFunction(() => window.__explore);
  await p.evaluate(() => localStorage.setItem('srb.explore.github', JSON.stringify({ repo: 'x/y', token: 'test-token' })));
  async function enter(num, shot) {
    await p.evaluate(() => SRB.G.start());
    for (let i = 0; i < 3; i++) {
      await p.waitForSelector('.quiz-opt'); if (shot && i === 0) await p.screenshot({ path: 'docs/screenshots-explore/49-entry-quiz.png' });
      await p.click('.quiz-opt >> nth=0'); await p.click('.quiz-next');
    }
    await p.fill('#modalBody input', num); if (shot) await p.screenshot({ path: 'docs/screenshots-explore/50-student-number.png' });
    await p.click('#modalActions button.primary');
    await p.waitForFunction(() => !document.getElementById('play').hidden); await p.waitForTimeout(400);
  }
  const cfgKey = await p.evaluate(() => Object.keys(localStorage));
  await enter('1115', true);
  assert.equal(await p.evaluate(() => SRB.ST.id), '1115');
  const first = await p.evaluate(() => SRB.G.data.places.filter(x => x.game)[0].id);
  await p.evaluate(id => { SRB.U.closeModal(); SRB.G.arrive(id); SRB.U.closeModal(); }, first);
  assert.equal(await p.evaluate(() => Object.keys(SRB.G.save.cards).length), 1);
  await p.waitForTimeout(4500);
  await p.evaluate(() => SRB.G.toTitle());
  assert.equal(await p.evaluate(() => SRB.ST.id), null);
  await enter('2310');
  assert.equal(await p.evaluate(() => Object.keys(SRB.G.save.cards).length), 0, '다른 학생 카드가 섞이면 안 됨');
  await p.evaluate(() => SRB.G.toTitle());
  await enter('1115');
  assert.equal(await p.evaluate(() => Object.keys(SRB.G.save.cards).length), 1, '같은 학번은 이어서');
  assert.equal(await p.evaluate(() => SRB.ST.parse('11015').text), '1학년 10반 15번');
  assert.equal(await p.evaluate(() => SRB.ST.parse('4115')), null);
  const paths = [...new Set(puts.map(x => decodeURIComponent(x.url).split('/contents/')[1]))];
  const last = JSON.parse(Buffer.from(puts.filter(x => x.url.includes('1115')).slice(-1)[0].body.content, 'base64').toString('utf8'));
  console.log(JSON.stringify({ paths, last: { n: last['찾은 장소 수'], quiz: last['퀴즈'].length, names: last['이름'] }, errs, cfgKey }));
  assert.ok(!('이름' in last)); assert.equal(errs.length, 0);
  console.log('student check ok'); await b.close();
})();
