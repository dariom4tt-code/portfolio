const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('console', m => console.log('console:', m.text())); p.on('pageerror', e => console.log('ERR', e.message));
  for (const [name, acc] of [['verde','A7E8A1'],['ciano','88E0EB']]) {
    await p.goto('file://' + path.resolve('cover/cover.html') + '?accent=' + acc);
    await p.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 15000 });
    await p.locator('#c').screenshot({ path: `cover/cover-${name}.png` });
  }
  await b.close();
})();
