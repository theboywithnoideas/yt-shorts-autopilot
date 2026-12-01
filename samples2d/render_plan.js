// node render_plan.js <page.html> <plan.json> <outdir> <from> <to> [step]   -> PNG frames
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const [page, plan, out, from, to, step = 1] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', (e) => console.error('PAGEERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.error('CONSOLE', m.text()));
  await p.goto('file://' + path.resolve(page)); await p.waitForFunction('window.ready');
  await p.evaluate(() => document.fonts.load('900 100px Inter'));
  await p.evaluate((pl) => window.init(pl), JSON.parse(fs.readFileSync(plan, 'utf8')));
  const list = from.includes(",") ? from.split(",").map(Number) : Array.from({ length: Math.ceil((to - from) / step) }, (_, i) => +from + i * step);
  for (const f of list) {
    const data = await p.evaluate((f) => { render(f); return document.getElementById('c').toDataURL('image/jpeg', 0.93); }, f);
    fs.writeFileSync(`${out}/${String(f).padStart(5, '0')}.jpg`, Buffer.from(data.split(',')[1], 'base64'));
  }
  await b.close();
})();
