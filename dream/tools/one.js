const { chromium } = require('playwright');
(async()=>{ const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1080,height:1920}}); p.on('pageerror',e=>console.log('ERR',e.stack));
await p.goto('http://localhost:8124/video.html'); await p.waitForFunction('window.READY');
try{await p.evaluate(t=>window.renderFrame(t),+process.argv[2]);}catch(e){console.log('EVAL',e.message.slice(0,500))} await b.close();})();
