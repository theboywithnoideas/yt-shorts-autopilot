// node render.js page outdir fps end worker nworkers
const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{ const [page,out,fps,end,wk,nw]=process.argv.slice(2); fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1080,height:1920}}); p.on('pageerror',e=>console.error('ERR',e.message));
await p.goto('http://localhost:8124/'+page); await p.waitForFunction('window.READY',null,{timeout:180000});
const N=Math.ceil(+end*+fps); let n=0; const t0=Date.now();
for(let f=+wk; f<N; f+=+nw){ const fn=`${out}/${String(f).padStart(5,'0')}.jpg`; if(fs.existsSync(fn)){continue;}
  await p.evaluate(t=>window.renderFrame(t),f/+fps); await p.screenshot({path:fn,type:'jpeg',quality:92}); n++;
  if(n%50==0) console.log(wk,f,((Date.now()-t0)/n/1000).toFixed(2)+'s/f'); }
await b.close(); console.log('done',wk);})();
