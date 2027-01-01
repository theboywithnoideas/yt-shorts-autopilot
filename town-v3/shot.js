// node shot.js page out.png w h [t...]
const {chromium}=require('/opt/node22/lib/node_modules/playwright');(async()=>{const [pg,out,w,h,...ts]=process.argv.slice(2);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:+w,height:+h}});
p.on('pageerror',e=>{console.error('ERR',e.message);process.exit(1)});p.on('console',m=>['error','warning'].includes(m.type())&&!/ReadPixels|GPU stall/.test(m.text())&&console.error(m.text().slice(0,300)));
await p.goto('http://localhost:8131/'+pg);await p.waitForFunction('window.READY',null,{timeout:120000});
if(!ts.length)await p.screenshot({path:out});for(const t of ts){const a=Date.now();await p.evaluate(t=>renderFrame(+t),t);await p.screenshot({path:out.replace('.png','_'+t+'.png')});console.log(t,Date.now()-a,'ms')}await b.close()})();
