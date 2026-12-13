// node stills.js page out_prefix t1,t2,...  -> jpgs (half-res)
const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{ const [page,out,ts]=process.argv.slice(2);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1080,height:1920}}); p.on('pageerror',e=>console.error('ERR',e.message)); p.on('console',m=>m.type()==='error'&&console.error('C',m.text()));
await p.goto('http://localhost:8124/'+page); await p.waitForFunction('window.READY',null,{timeout:180000});
for(const t of ts.split(',').map(Number)){ await p.evaluate(t=>window.renderFrame(t),t); await p.screenshot({path:`${out}${t.toFixed(2)}.jpg`,type:'jpeg',quality:80}); }
await b.close();})();
