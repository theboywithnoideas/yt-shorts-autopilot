// node render.js <page.html> <plan.json> <outdir> <from> <to> [step] | frames list "a,b,c" as <from>
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [page, plan, out, from, to, step = 1] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: +(process.env.VW || 720), height: +(process.env.VH || 1280) } });
  p.on('pageerror', (e) => console.error('PAGEERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.error('CONSOLE', m.text()));
  await p.goto('http://localhost:8123/' + page); await p.waitForFunction('window.ready', null, { timeout: 60000 });
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate((pl) => window.init(pl), JSON.parse(fs.readFileSync(plan, 'utf8')));
  const list = from.includes(',') ? from.split(',').map(Number) : Array.from({ length: Math.ceil((to - from) / step) }, (_, i) => +from + i * step);
  for (const f of list) { const data = await p.evaluate((f) => { render(f); return document.getElementById('c').toDataURL('image/jpeg', 0.92); }, f);
    fs.writeFileSync(`${out}/${String(f).padStart(5, '0')}.jpg`, Buffer.from(data.split(',')[1], 'base64')); }
  await b.close();
})();
