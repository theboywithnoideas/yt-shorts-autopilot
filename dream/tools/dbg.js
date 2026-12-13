const { chromium } = require('playwright');
(async()=>{ const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1080,height:1920}}); const t0=Date.now();
p.on('console',m=>console.log(((Date.now()-t0)/1000).toFixed(1),m.type(),m.text().slice(0,300))); p.on('pageerror',e=>console.log('ERR',e.stack));
p.on('requestfailed',r=>console.log('FAIL',r.url()));
await p.goto('http://localhost:8124/video.html'); try{await p.waitForFunction('window.READY',null,{timeout:150000});console.log('ready',(Date.now()-t0)/1000);}catch(e){console.log('timeout')}
await b.close();})();
