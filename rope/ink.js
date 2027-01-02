// Black-and-white stick-figure part, drawn on a 1080x1920 canvas
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},outB=x=>{x=clamp(x);return 1+2.2*Math.pow(x-1,3)+1.2*Math.pow(x-1,2)},outE=x=>1-Math.pow(1-clamp(x),4);
const GOLD='#ffd24a',RED='#ff2f4f',W='#fff',G=1330;
const hash=i=>{const s=Math.sin(i*127.1)*43758.5453;return s-Math.floor(s)};
export function makeKit(c,T){const g=c.getContext('2d');
 const wt=(l,r,n=0)=>{const m=T.words.filter(w=>w[3]===l&&new RegExp(r,'i').test(w[0]))[n];if(!m)throw Error('word '+l+' '+r);return m[1]};
 const glow=(col,b)=>{g.shadowColor=col;g.shadowBlur=b};
 const line=(p,w,col=W)=>{g.strokeStyle=col;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.stroke()};
 const font=s=>g.font=`800 ${s}px Mont`;
 function fit(txt,max,big){font(big);const w=g.measureText(txt).width;return w>max?big*max/w:big}
 // headline that slams in; rows:[[text,time,colour,size]]
 function head(rows,t,y,out=1e9){const a=1-ss(out-.12,out,t);if(a<=0)return;let yy=y;g.textAlign='center';for(const[txt,t0,col,big]of rows){const s=fit(txt,900,big);yy+=s*.5;if(t>=t0){const q=(t-t0)/.2,k=lerp(1.55,1,outE(q)),sh=q<2?(1-q/2)*9*Math.sin(t*95):0;g.save();g.translate(540+sh,yy);g.scale(k,k);g.globalAlpha=a*clamp(q*3);font(s);g.textBaseline='middle';glow(col===W?'rgba(255,255,255,.45)':col,col===W?16:34);g.fillStyle=col;g.fillText(txt,0,0);g.restore()}yy+=s*.5+22}}
 function bg(t,cx=540,cy=1050){g.globalAlpha=1;g.shadowBlur=0;g.fillStyle='#050507';g.fillRect(0,0,1080,1920);const r=g.createRadialGradient(cx,cy,40,cx,cy,900);r.addColorStop(0,'#23232a');r.addColorStop(.5,'#101014');r.addColorStop(1,'#050507');g.fillStyle=r;g.fillRect(0,0,1080,1920);for(let i=0;i<46;i++){const x=(hash(i)*1080+t*(6+hash(i+9)*14))%1080,y=(hash(i+50)*1700-t*(5+hash(i+3)*12)+3400)%1700;g.globalAlpha=.12+.25*hash(i+70)*(.6+.4*Math.sin(t*2+i));g.fillStyle=W;g.beginPath();g.arc(x,y,1.2+hash(i+20)*1.8,0,7);g.fill()}g.globalAlpha=1}
 // rope: sag>0 droops, taut when 0
 function rope(a,b,sag,col='#e8c48a',tw=0,t=0){const P=[];for(let i=0;i<=44;i++){const u=i/44;P.push([lerp(a[0],b[0],u),lerp(a[1],b[1],u)+sag*4*u*(1-u)+Math.sin(u*9.42+t*70)*tw*Math.sin(u*3.14)])}glow(col,14);line(P,13,col);g.shadowBlur=0;g.strokeStyle='rgba(60,32,12,.75)';g.lineWidth=3;let L=0;g.beginPath();for(let i=1;i<P.length;i++){const dx=P[i][0]-P[i-1][0],dy=P[i][1]-P[i-1][1],l=Math.hypot(dx,dy);for(;L<l;L+=15){const x=P[i-1][0]+dx*L/l,y=P[i-1][1]+dy*L/l,ux=dx/l,uy=dy/l;g.moveTo(x-ux*4-uy*5,y-uy*4+ux*5);g.lineTo(x+ux*4+uy*5,y+uy*4-ux*5)}L-=l}g.stroke()}
 // figure: o={x,y feet,lean,walk phase or null,arms:[[dx,dy],..] hand targets rel. to shoulder,head tilt,sit}
 function fig(o){const S=o.s||1,L=o.lean||0,hip=[o.x+(o.sit?0:0),o.y-(o.sit?o.sitH||46:150)*S],nk=[hip[0]+Math.sin(L)*128*S,hip[1]-Math.cos(L)*128*S],hl=L+(o.nod||0),hd=[nk[0]+Math.sin(hl)*50*S,nk[1]-Math.cos(hl)*50*S];
  const lim=(a,b,l1,l2,bend)=>{let dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1;const m=(l1+l2)*.995;if(d>m){dx*=m/d;dy*=m/d;d=m}const c=clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1),h=l1*Math.sqrt(1-c*c)*bend,e=[a[0]+dx/d*l1*c-dy/d*h,a[1]+dy/d*l1*c+dx/d*h];return[a,e,[a[0]+dx,a[1]+dy]]};
  glow('rgba(255,255,255,.55)',20);const wd=27*S;
  o.feet.forEach(f=>line(lim(hip,[f[0],f[1]],80*S,80*S,o.kneeB||-1),wd));line([hip,nk],wd*1.18);const sh=[lerp(hip[0],nk[0],.9),lerp(hip[1],nk[1],.9)];
  const H=o.hands.map(h=>{const p=lim(sh,h,62*S,62*S,o.elB||1);line(p,wd*.82);return p[2]});g.fillStyle=W;g.beginPath();g.arc(hd[0],hd[1],39*S,0,7);g.fill();g.shadowBlur=0;return{hip,nk,hd,sh,H}}
 const walkFeet=(x,y,p,amp,lift)=>[0,Math.PI].map(k=>[x+Math.cos(p+k)*amp,y-Math.max(0,Math.sin(p+k))*lift]);
 // the phone is the mooring post
 function phone(x,y,t,on,badge,hit){const w=150,h=290,r=26;g.save();g.translate(x,y);g.rotate(hit*.06*Math.sin(t*60));if(on>0){const q=g.createRadialGradient(30,-h/2,10,30,-h/2,420);q.addColorStop(0,`rgba(110,160,255,${.34*on})`);q.addColorStop(1,'rgba(110,160,255,0)');g.fillStyle=q;g.fillRect(-400,-h/2-420,840,420+h/2)}
  glow('rgba(255,255,255,.5)',18);g.fillStyle=on>0?`rgb(${lerp(16,150,on)|0},${lerp(18,185,on)|0},${lerp(26,255,on)|0})`:'#101219';g.strokeStyle=W;g.lineWidth=11;g.beginPath();g.roundRect(-w/2,-h,w,h,r);g.fill();g.stroke();g.shadowBlur=0;g.globalAlpha=.25+.75*on;g.fillStyle=on>0?'#fff':'#333a4a';for(let i=0;i<3;i++){g.beginPath();g.roundRect(-52,-h+52+i*58,104,38,12);g.fill()}g.globalAlpha=1;
  if(badge>0){const k=outB(badge);g.save();g.translate(w/2-4,-h+6);g.scale(k,k);glow(RED,30);g.fillStyle=RED;g.beginPath();g.arc(0,0,42,0,7);g.fill();g.shadowBlur=0;font(50);g.fillStyle=W;g.textAlign='center';g.textBaseline='middle';g.fillText('1',0,3);g.restore()}g.restore()}
 function desk(x,y,open,dim=1){g.save();g.globalAlpha=dim;glow('rgba(255,255,255,.4)',12);line([[x-95,y-135],[x+110,y-135]],11);line([[x-72,y-135],[x-72,y]],9);line([[x+88,y-135],[x+88,y]],9);const o=outE(open);g.fillStyle=W;if(o<.02){g.beginPath();g.roundRect(x-52,y-166,112,24,5);g.fill()}else{for(const s of[-1,1]){const tip=[x+4+s*88*Math.sin(o*1.25),y-146-72*Math.cos(o*1.25)];g.beginPath();g.moveTo(x+4,y-144);g.quadraticCurveTo(x+4+s*40,y-178,tip[0],tip[1]-12);g.lineTo(tip[0],tip[1]);g.quadraticCurveTo(x+4+s*40,y-158,x+4,y-134);g.fill()}}g.restore()}
 function ground(y){glow('rgba(255,255,255,.5)',10);line([[-20,y],[1100,y]],6);g.shadowBlur=0;const q=g.createLinearGradient(0,y,0,y+330);q.addColorStop(0,'#0d0d12');q.addColorStop(1,'#050507');g.fillStyle=q;g.fillRect(0,y+3,1080,600)}
 return{g,wt,glow,line,font,fit,head,bg,rope,fig,walkFeet,phone,desk,ground,clamp,lerp,ss,outB,outE,hash,RED,GOLD,W,G}}
export function makeInk(c,T){const{g,wt,glow,line,font,fit,head,bg,rope,fig,walkFeet,phone,desk,ground}=makeKit(c,T);
 const M={q:T.lines[2].t0,a:T.lines[3].t0,mid:T.lines[4].t0,nl:T.lines[5].t0};
 const you=wt(2,'you'),chk=wt(3,'^you',1),msg=wt(3,'message'),op=wt(3,'^you',2),five=wt(3,'five'),just=wt(3,'just'),lz=wt(4,'lazy'),midn=wt(4,'midnight'),and=wt(4,'^and'),nlz=wt(5,'lazy'),row=wt(5,"you've"),tiedl=wt(5,"you're",1),tied=wt(5,'tied');
 const Y=340;
 const yanks=[msg-.12,five-.10];
 function posX(t){ // walk right, yanked left
  const seg=[[M.a-.1,350],[chk+.25,660],[yanks[0],675],[yanks[0]+.28,345],[op-.05,345],[just+.1,690],[yanks[1],700],[yanks[1]+.28,335],[99,335]];
  for(let i=1;i<seg.length;i++)if(t<seg[i][0]){const[a,x]=seg[i-1],[b,y]=seg[i],u=clamp((t-a)/(b-a));return lerp(x,y,y<x?outE(u):u)}return 335}
 function question(t){bg(t,540,900);const wd=T.words.filter(w=>w[3]===2);g.textAlign='left';g.textBaseline='alphabetic';const rows=[[0,1],[2,3],[4]],sz=[132,132,210];const yk=ss(you+.18,you+.26,t)*(1-ss(you+.26,you+.75,t)*.72);rows.forEach((r,ri)=>{let x=110;r.forEach(k=>{const w=wd[k];if(!w)return;font(sz[ri]);const txt=ri===2?'YOU?':w[0],red=ri===2,q=(t-w[1]+.03)/.18,width=g.measureText(txt+' ').width;if(q>0){g.save();const y=700+ri*150+(ri===2?62:0);g.translate(x+(red?yk*64:0),y+(1-outE(q))*36);if(red)g.rotate(yk*.045);g.globalAlpha=clamp(q*1.6);glow(red?RED:'rgba(255,255,255,.4)',red?46:12);g.fillStyle=red?RED:W;g.fillText(txt,0,0);g.restore()}x+=width})});
  if(t>you+.02){const e=outE((t-you-.02)/.2),x=604+yk*64,y=1108+yk*14;rope([1110,1420],[lerp(1110,x,e),lerp(1420,y,e)],lerp(80,0,yk),undefined,yk*(1-ss(you+.3,you+.8,t))*9,t);if(e>.95){glow('#e8c48a',14);g.save();g.translate(352+yk*64,1108);g.rotate(yk*.045);g.strokeStyle='#e8c48a';g.lineWidth=13;g.beginPath();g.ellipse(0,0,262,20,0,Math.PI*-.06,Math.PI*1.06);g.stroke();g.restore();g.shadowBlur=0}}}
 function study(t){const night=ss(M.mid-.1,M.mid+.35,t);bg(t,lerp(540,260,night),1150);ground(G);const last=Math.max(...yanks.filter(y=>t>=y),-9),since=t-last,hit=since<.5?1-since*2:0;g.save();if(since<.35)g.translate((1-since/.35)*15*Math.sin(t*88),(1-since/.35)*8*Math.cos(t*71));
  const on=Math.max(ss(yanks[0]-.28,yanks[0]-.2,t)*(1-ss(op-.1,op+.2,t)),ss(yanks[1]-.28,yanks[1]-.2,t)),x=posX(t),dx=x-posX(t-.03),back=since<.34;
  desk(880,G,ss(op+.15,op+.5,t)*(1-night),1-night*.55);phone(170,G,t,on,t<op-.1?clamp((t-yanks[0]+.3)/.2):clamp((t-yanks[1]+.3)/.2),hit);
  let F;const fl=Math.sin(clamp(since/.34)*Math.PI);
  if(night>0&&t>M.mid-.05){const d=ss(M.mid-.05,M.mid+.4,t),no=.35+.12*d+Math.sin(t*1.7)*.02;F=fig({x:335,y:G,sit:1,sitH:lerp(150,24,d),lean:lerp(0,-.24,d),nod:-.42*d,feet:[[335+lerp(8,130,d),G-6],[335+lerp(-8,96,d),G-6]],kneeB:-1,hands:[[300,G-78],[372,G-64]],elB:1})}
  else if(back)F=fig({x,y:G-fl*44,lean:-.1+.55*fl,feet:[[x+70+40*fl,G-fl*60],[x+30+50*fl,G-fl*26]],hands:[[x+120,G-250-fl*30],[x+110,G-200]],kneeB:-1});
  else{const w=Math.abs(dx)>1?1:0,ph=x/38,pull=ss(560,690,x);F=fig({x,y:G,lean:w*(.1+.2*pull),feet:w?walkFeet(x-10*pull,G-4,ph,46,26):[[x-16,G-4],[x+18,G-4]],hands:w?[[x+70*Math.cos(ph)*(1-pull)+120*pull,G-175-60*pull],[x-70*Math.cos(ph)*(1-pull)+135*pull,G-175-80*pull]]:[[x+26+Math.sin(t*3)*3,G-152],[x-22,G-152]]})}
  const len=x-245,slk=clamp((690-x)/340)*70*(1-night*.0),taut=x>640||back;rope([245,G-150],[F.hip[0]-4,F.hip[1]-14],night?34:slk*(back?.2:1),undefined,taut?6*clamp(.3+hit):0,t);glow('#e8c48a',12);line([[F.hip[0]-20,F.hip[1]-16],[F.hip[0]+20,F.hip[1]-12]],15,'#e8c48a');g.shadowBlur=0;g.restore();
  if(t<chk-.02)head([['YOU SIT DOWN',M.a,W,120],['TO STUDY.',wt(3,'study')-.1,W,150]],t,Y,chk-.02);
  else if(t<op-.02)head([['YOU CHECK',chk,W,104],['ONE MESSAGE.',wt(3,'^one')-.04,RED,170]],t,Y,op-.02);
  else if(t<just-.02)head([['YOU OPEN',op,W,104],['THE BOOK.',wt(3,'book')-.12,W,160]],t,Y,just-.02);
  else if(t<M.mid-.04)head([['JUST',just,W,104],['FIVE MINUTES.',five-.03,RED,170]],t,Y,M.mid-.04);
  else{const u=outE((t-M.mid)/(midn-M.mid+.35)),cy=560,k=outB((t-M.mid+.04)/.25)*(1-ss(and-.1,and+.02,t)*.5),y2=lerp(cy,420,ss(and-.1,and+.1,t));g.save();g.translate(540,y2);g.scale(k,k);glow('rgba(255,255,255,.5)',20);g.strokeStyle=W;g.lineWidth=13;g.beginPath();g.arc(0,0,205,0,7);g.stroke();for(let i=0;i<12;i++){const a=i*Math.PI/6;line([[Math.sin(a)*172,-Math.cos(a)*172],[Math.sin(a)*(i%3?184:156),-Math.cos(a)*(i%3?184:156)]],9)}const m=lerp(-5*6.2832,0,u),h=lerp(-5*.5236,0,u);line([[0,0],[Math.sin(h)*96,-Math.cos(h)*96]],17);glow(RED,20);line([[0,0],[Math.sin(m)*150,-Math.cos(m)*150]],9,RED);g.fillStyle=RED;g.beginPath();g.arc(0,0,15,0,7);g.fill();g.restore();
   head([['YOU CALL YOURSELF',and,W,88]],t,590);if(t>lz-.05)stamp(t,lz-.05,560,860,0)}}
 function stamp(t,t0,x,y,cut){const q=(t-t0)/.16,k=lerp(2,1,outE(q));g.save();g.translate(x,y);g.rotate(-.05);g.scale(k,k);g.globalAlpha=clamp(q*2);font(170);g.textAlign='center';g.textBaseline='middle';glow(RED,cut?0:30);const w=g.measureText('LAZY').width;
  if(!cut){g.strokeStyle=RED;g.lineWidth=12;g.strokeRect(-w/2-36,-112,w+72,224);g.fillStyle=RED;g.fillText('LAZY',0,10)}
  else for(const s of[-1,1]){g.save();g.translate(s*cut*80,cut*cut*560);g.rotate(s*cut*.55);g.globalAlpha=1-cut;g.beginPath();s<0?(g.moveTo(-900,-300),g.lineTo(90,-300),g.lineTo(-90,300),g.lineTo(-900,300)):(g.moveTo(900,-300),g.lineTo(90,-300),g.lineTo(-90,300),g.lineTo(900,300));g.clip();g.strokeStyle=RED;g.lineWidth=12;g.strokeRect(-w/2-36,-112,w+72,224);g.fillStyle=RED;g.fillText('LAZY',0,10);g.restore()}
  g.restore()}
 function rowing(t,hd){ // the same man as the sunset, now in ink
  bg(t,620,1000);const wy=1290,pan=hd?1:ss(tiedl-.25,tiedl+.45,t),z=lerp(1.34,.86,pan),cx=lerp(760,540,pan);g.save();g.translate(540,1180);g.scale(z,z);g.translate(-cx,-1180);
  const per=hd?.62:1.5,s=((t-row)/per%1+1)%1,pull=s<.45?ss(0,.45,s):1-ss(.45,1,s),surge=ss(.05,.4,s)*(1-ss(.5,.95,s)),bx=730+surge*34,by=wy+Math.sin(t*2)*5,tl=hd?1:ss(tied-.1,tied,t);
  // sea
  const wave=x=>wy+Math.sin(x*.016+t*2.1)*7+Math.sin(x*.041-t*1.6)*3.5;g.fillStyle='#0b1420';g.beginPath();g.moveTo(-500,2400);for(let x=-500;x<=1700;x+=14)g.lineTo(x,wave(x));g.lineTo(1700,2400);g.fill();
  // mooring: phone on a stump
  phone(130,wy-60,t,lerp(.25,1,pan),pan,hd?.25:tl*(1-ss(tied,tied+.6,t)));glow('rgba(255,255,255,.4)',10);line([[20,wy-56],[240,wy-56]],13);line([[62,wy-50],[62,wy+190]],13);line([[198,wy-50],[198,wy+190]],13);
  // rower faces the phone, the boat points the other way
  const ly=.42,lean=lerp(-ly,ly*.9,pull),F=fig({x:bx+6,y:by,sit:1,sitH:34,lean,nod:-lean*.5,feet:[[bx-112,by-10],[bx-100,by-10]],kneeB:1,hands:[[bx-lerp(150,22,pull),by-lerp(112,122,pull)],[bx-lerp(142,14,pull),by-lerp(108,118,pull)]],elB:-1});
  const pv=[bx-52,by-58],hx=F.H[0],ang=Math.atan2(pv[1]-hx[1],pv[0]-hx[0]),dn=s<.45?16*ss(0,.06,s):-34*ss(.45,.55,s)*(1-ss(.9,1,s)),dx=lerp(1,-1,pull);
  const tip=[pv[0]+dx*150,pv[1]+120+dn];g.fillStyle='#08090d';g.strokeStyle=W;g.lineWidth=11;g.beginPath();g.moveTo(bx-245,by-72);g.quadraticCurveTo(bx,by-34,bx+285,by-100);g.quadraticCurveTo(bx+235,by+40,bx+110,by+46);g.lineTo(bx-170,by+46);g.quadraticCurveTo(bx-232,by+20,bx-245,by-72);g.fill();g.stroke();g.shadowBlur=0;
  glow('rgba(255,255,255,.5)',12);line([hx,pv,tip],10);line([[lerp(pv[0],tip[0],.72),lerp(pv[1],tip[1],.72)],tip],24);
  g.shadowBlur=0;const col=tl>0?`rgb(${lerp(232,255,tl)|0},${lerp(196,47,tl)|0},${lerp(138,79,tl)|0})`:undefined;rope([205,wy-150],[bx-242,by-64],lerp(44,0,surge),col,surge>.9?5:0,t);
  glow('rgba(255,255,255,.5)',8);const P=[];for(let x=-500;x<=1700;x+=14)P.push([x,wave(x)+12]);line(P,6);for(let k=0;k<3;k++){const a=((s+.55)%1+k*.33)%1;g.globalAlpha=(1-a)*.6;g.strokeStyle=W;g.lineWidth=4;g.beginPath();g.ellipse(bx+100,wy+26,40+a*120,7+a*15,0,0,7);g.stroke()}g.globalAlpha=1;g.shadowBlur=0;
  if(s<.3)for(let i=0;i<16;i++){const q=s/.3,a=-.5-hash(i)*2.1,v=60+hash(i+7)*120;g.globalAlpha=1-q;g.fillStyle=W;g.beginPath();g.arc(tip[0]+Math.cos(a)*v*q,wy+10+Math.sin(a)*v*q+90*q*q,2+hash(i+3)*4,0,7);g.fill()}g.globalAlpha=1;g.restore();
  if(hd)head([['SO STOP TRYING',t7,W,92],['TO ROW',wt(7,'^row')-.1,W,130],['HARDER.',hard-.05,RED,190]],t,Y-20);else if(t<tiedl-.02)head([["YOU'VE BEEN",row,W,100],['ROWING',wt(5,'rowing')-.06,W,190],['ALL NIGHT.',wt(5,'^all')-.05,W,130]],t,Y-20,tiedl-.02);else head([["YOU'RE JUST",tiedl,W,100],['STILL TIED.',tied-.14,RED,190]],t,Y)}
 function notLazy(t){study(M.mid+1e3>t?Math.min(t,M.nl-.02):t);g.globalAlpha=.9*ss(M.nl-.05,M.nl+.1,t);g.fillStyle='#050507';g.fillRect(0,0,1080,1920);g.globalAlpha=1;bgSoft(t);const c=nlz+.12;head([["YOU'RE",M.nl,W,120],['NOT',wt(5,'^not')-.04,W,250]],t,430);if(t<c)stamp(M.nl-1+.9,M.nl-2,540,1010,0);else stamp(t,M.nl-2,540,1010,ss(c,c+.75,t)+.001);if(t>c-.12){const e=outE((t-c+.12)/.14);g.save();glow(W,24);line([[800,760],[lerp(800,290,e),lerp(760,1260,e)]],14*(1-ss(c+.1,c+.35,t))+.01);g.restore()}}
 function bgSoft(t){bg(t,540,1000)}
 const R=i=>T.lines[i]?T.lines[i].t0:1e9,t6=R(6),t7=R(7),t8=R(8);
 const only=t7<1e9&&wt(6,'only'),buzz=t7<1e9&&wt(6,'buzz'),never=t7<1e9&&wt(6,'never'),tch=t7<1e9&&wt(6,'touched'),more=t7<1e9&&wt(6,'more'),ppl=t7<1e9&&wt(6,'people'),flo=t7<1e9&&wt(6,'florida'),tst=t7<1e9&&wt(6,'tested');
 function sitter(x,t,up){const y=G;line([[x-44,y-4],[x-44,y-82],[x+14,y-82],[x+14,y-4]],9);const n=Math.sin(t*9+x)*6;fig({x:x-18,y:y-66,sit:1,sitH:26,lean:.10-.22*up,nod:.22-1.0*up,feet:[[x+64,y-6],[x+50,y-6]],kneeB:-1,hands:[[x+92+n,y-166],[x+84,y-162]],elB:-1})}
 function lab(t){bg(t,540,1120);ground(G);const a=ss(ppl-.25,ppl+.1,t),bz=t>buzz-.12?Math.exp(-((t-buzz+.12)%.62)*3)*(t<more?1:.25):0;
  for(const [x,b] of [[190,0],[700,1]]){sitter(x,t+b,b?ss(buzz,buzz+.15,t)*(1-ss(tch+.5,tch+.9,t))*.55:0);desk(x+150,G,1);}
  // the phone stays on the floor, untouched
  const px=1014+Math.sin(t*120)*7*bz,py=G-6;g.save();g.translate(px,py);g.rotate(-.06+Math.sin(t*97)*.05*bz);glow(t>buzz-.12?'rgba(120,170,255,.9)':'rgba(255,255,255,.4)',t>buzz-.12?34:12);g.fillStyle=t>buzz-.12?'#9dbdff':'#101219';g.strokeStyle=W;g.lineWidth=7;g.beginPath();g.roundRect(-34,-116,68,116,13);g.fill();g.stroke();g.shadowBlur=0;g.restore();
  if(t>buzz-.12)for(let i=0;i<3;i++){const q=((t-buzz)*1.6+i/3)%1;g.globalAlpha=Math.max(0,1-q)*.8*Math.min(1,bz+.2);g.strokeStyle='#9dbdff';g.lineWidth=5;g.beginPath();g.arc(px,G-64,56+q*80,-2.3,-.84);g.stroke();g.globalAlpha=1}
  // mistakes pile up (a picture, not the study's numbers)
  const cross=(x,y,k)=>{g.save();g.translate(x,y);g.scale(k,k);glow(RED,18);line([[-20,-20],[20,20]],11,RED);line([[20,-20],[-20,20]],11,RED);g.restore();g.shadowBlur=0};
  const mk=outB((t-more-.1)/.2);if(t>more-.1){if(t>more+.05)cross(330,G-345,outB((t-more-.05)/.2));for(let i=0;i<4;i++){const q=(t-more-.05-i*.13)/.2;if(q>0)cross(765+i*62,G-345,outB(q))}}
  g.globalAlpha=ss(t6+.3,t6+.7,t)*.62;g.font='600 30px Mont';g.textAlign='center';g.textBaseline='middle';g.fillStyle=W;g.fillText('Stothart et al., Florida State University, 2015',540,G+70);g.globalAlpha=1;
  if(t<ppl-.05)head([['RESEARCHERS',t6,W,100],['IN FLORIDA',flo-.16,W,130],['TESTED THIS.',tst-.04,RED,150]],t,Y-30,ppl-.05);
  else if(t<never-.05)head([['PEOPLE WHO ONLY',ppl,W,88],['HEARD',wt(6,'heard')-.04,W,120],['THE BUZZ',buzz-.05,RED,190]],t,Y-30,never-.05);
  else if(t<wt(6,'^made')-.05)head([['NEVER EVEN',never,W,104],['TOUCHED IT',tch-.04,W,170]],t,Y,wt(6,'^made')-.05);
  else head([['MADE',wt(6,'^made'),W,104],['MORE',more-.04,RED,180],['MISTAKES.',wt(6,'mistakes')-.05,RED,160]],t,Y-40)}
 const hard=t7<1e9&&wt(7,'harder');
 const one1=t7<1e9&&wt(8,'^one'),one2=t7<1e9&&wt(8,'^one',1);
 function room(t){bg(t,640,1100);ground(G);const mv=ss(t8+.05,t8+.75,t),shut=ss(t8+.75,t8+.98,t),wx=330;
  // the phone slides out of the room, then the door closes
  g.save();g.beginPath();g.rect(-20,0,2000,G+4);g.clip();phone(lerp(470,90,mv),G,t,lerp(.9,.25,mv),1,0);g.restore();
  g.fillStyle='rgba(5,5,7,'+(.82*shut)+')';g.fillRect(0,G-460,wx,458);glow('rgba(255,255,255,.5)',12);line([[wx,G-470],[wx,G-392]],12);line([[wx-300,G-470],[wx+30,G-470]],8);
  if(shut>0){g.fillStyle=W;const h=392*shut;g.fillRect(wx-7,G-392,14,h)}const jolt=t>t8+.98?Math.exp(-(t-t8-.98)*12)*5:0;
  const bo=outE((t-one1+.05)/.4),n=Math.sin(t*3)*4;g.save();g.translate(jolt,0);line([[596,G-4],[596,G-82],[654,G-82],[654,G-4]],9);fig({x:622,y:G-66,sit:1,sitH:26,lean:.10,nod:lerp(-.1,.26,bo),feet:[[704,G-6],[690,G-6]],kneeB:-1,hands:[[738+n,G-168],[728,G-162]],elB:-1});desk(800,G,bo*1);
  if(bo>0){const q=g.createRadialGradient(804,G-170,8,804,G-170,300);q.addColorStop(0,`rgba(255,210,74,${.42*bo})`);q.addColorStop(1,'rgba(255,210,74,0)');g.fillStyle=q;g.fillRect(500,G-480,620,480)}g.restore();
  // one hour sweeps round
  if(t>one2-.1){const k=outB((t-one2+.1)/.22),u=ss(one2,one2+.75,t);g.save();g.translate(540,850);g.scale(k*.62,k*.62);g.fillStyle='rgba(5,5,7,.9)';g.beginPath();g.arc(0,0,150,0,7);g.fill();glow('rgba(255,255,255,.4)',14);g.strokeStyle='#55555f';g.lineWidth=18;g.beginPath();g.arc(0,0,130,0,7);g.stroke();glow(GOLD,26);g.strokeStyle=GOLD;g.beginPath();g.arc(0,0,130,-1.571,-1.571+6.2832*u);g.stroke();line([[0,0],[Math.sin(u*6.2832)*88,-Math.cos(u*6.2832)*88]],13,GOLD);g.restore();g.shadowBlur=0}
  if(t<one1-.05)head([['PHONE IN',t8,W,120],['ANOTHER ROOM.',wt(8,'another')-.04,W,150]],t,Y,one1-.05);else head([['ONE BOOK.',one1,W,150],['ONE HOUR.',one2-.02,GOLD,190]],t,Y-20)}
 return{M,rowT:row-.12,draw(t){g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;if(t<M.a-.06)question(t);else if(t<M.nl-.04)study(t);else if(t<row-.12)notLazy(t);else if(t<t6-.1)rowing(t);else if(t<t7-.1)lab(t);else if(t<t8-.1)rowing(t,1);else room(t);
  for(const c of[M.q-.06,M.a-.06,M.nl-.04,row-.12,t6-.1,t7-.1,t8-.1]){const k=1-Math.abs(t-c-.03)/.07;if(k>0&&c!==M.q-.06){g.globalAlpha=k*.18;g.fillStyle=W;g.fillRect(0,0,1080,1920);g.globalAlpha=1}}}}}
