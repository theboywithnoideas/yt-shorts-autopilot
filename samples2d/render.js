// node render.js <style> <outdir> [fps] [dur] [frames=comma list for stills]
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [style, out, fps = 30, dur = 10, only] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', (e) => console.error('PAGEERR', e.message));
  await p.goto('file://' + __dirname + '/cartoon.html'); await p.waitForFunction('window.ready');
  await p.evaluate(() => document.fonts.load('900 100px Inter'));
  const frames = only ? only.split(',').map(Number) : [...Array(Math.round(fps * dur)).keys()];
  for (const f of frames) {
    const data = await p.evaluate(([t, s]) => { render(t, s); return document.getElementById('c').toDataURL('image/png'); }, [f / fps, style]);
    fs.writeFileSync(`${out}/${String(f).padStart(4, '0')}.png`, Buffer.from(data.split(',')[1], 'base64'));
  }
  await b.close();
})();
