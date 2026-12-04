// 관리자 학생 진척도: GitHub 목록을 흉내 내서 번호별 표 확인
const { chromium } = require('playwright'); const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true }); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('**/api.open-meteo.com/**', r => r.abort());
  const Y = new Date().getMonth() >= 2 ? new Date().getFullYear() : new Date().getFullYear() - 1;
  const rec = (id, n) => ({ '학번': id, '학년도': Y, '학년': +id[0], '반': +id.slice(1, -2), '번호': +id.slice(-2), '찾은 장소 수': n, '전체 장소 수': 79, '찾은 장소': [], '퀴즈': ['2026-12-04 10:00:00 2/3'], '플레이 횟수': 2, '마지막 활동': '2026-12-04 10:20:00' });
  const data = { '1115': rec('1115', 79), '1103': rec('1103', 30), '1201': rec('1201', 5), '2310': rec('2310', 10) };
  await p.route('**/api.github.com/repos/pse915/srbschoolex/contents/records/students**', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(Object.keys(data).map(k => ({ name: k + '.json', sha: 's' + k, download_url: 'https://raw.githubusercontent.com/x/' + k + '.json' }))) }));
  await p.route('**/raw.githubusercontent.com/**', r => { const k = r.request().url().match(/(\d+)\.json/)[1]; r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(data[k]) }); });
  await p.goto('http://localhost:8766/'); await p.waitForFunction(() => window.__explore);
  await p.evaluate(() => SRB.ED.show()); await p.waitForSelector('#editor:not([hidden])');
  await p.click('.ed-prog'); await p.waitForSelector('.pr-table');
  const rows = await p.$$eval('.pr-table tr', t => t.slice(1).map(r => r.innerText.replace(/\s+/g, ' ')));
  await p.screenshot({ path: 'docs/screenshots-explore/52-progress.png' });
  assert.equal(rows.length, 3); assert.match(rows[0], /1반 3번/); assert.match(rows[1], /79 \/ 79/);
  await p.click('.pr-class >> text=2반'); assert.equal(await p.$$eval('.pr-table tr', t => t.length - 1), 1);
  await p.click('text=2학년 (1)'); assert.match(await p.innerText('.pr-table'), /2310/);
  await p.click('.pr-table tr >> nth=1'); assert.match(await p.innerText('#modalBody'), /못 찾은 곳/);
  assert.equal(errs.length, 0, errs.join()); console.log('progress check ok'); await b.close();
})();
