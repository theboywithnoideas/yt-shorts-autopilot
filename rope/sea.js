// Cinematic sunset sea: rower, boat, rope, dock. Everything is built in code.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {makeShore,makeBeach,makeCliff} from './scenes.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z), lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const NOISE=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p,int n){float a=.5,s=0.;for(int i=0;i<6;i++){if(i>=n)break;s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}`;
const SKY=NOISE+`
uniform vec3 sun;uniform float time,fogA,fogD,dim;
vec3 fogCol(vec3 d){float m=max(dot(d,sun),0.);return (vec3(.40,.275,.25)+vec3(.55,.25,.11)*pow(m,5.)+vec3(.7,.35,.14)*pow(m,40.))*(.82+.3*fbm(vec2(atan(d.x,-d.z)*3.,d.y*5.-time*.03)+time*.05,3))*dim;}
vec3 sky(vec3 d,int oct){
 float y=max(d.y,0.),mu=max(dot(d,sun),0.);
 vec3 c=mix(vec3(1.05,.40,.13),vec3(.56,.20,.20),smoothstep(0.,.16,y));
 c=mix(c,vec3(.17,.10,.24),smoothstep(.1,.42,y)); c=mix(c,vec3(.045,.045,.13),smoothstep(.35,.95,y));
 c*=mix(.5,1.15,smoothstep(-.4,1.,dot(normalize(d.xz+1e-5),normalize(sun.xz))));
 c+=vec3(1.3,.5,.13)*pow(mu,14.)*.32+vec3(1.9,.9,.34)*pow(mu,160.)*.9;
 vec2 q=d.xz/(y+.13); q=mat2(.9,.43,-.43,.9)*q;
 float n=fbm(q*vec2(.55,1.5)+time*.008,oct),m=fbm(q*vec2(1.5,4.2)+11.+time*.012,oct);
 float cl=smoothstep(.43,.72,n*.72+m*.34)*smoothstep(.015,.12,y);
 vec3 lit=mix(vec3(.30,.13,.22),vec3(1.9,.62,.22),pow(mu,2.5)),shade=mix(vec3(.085,.055,.12),vec3(.42,.13,.12),pow(mu,3.));
 float edge=smoothstep(.72,.45,n*.72+m*.34);
 c=mix(c,mix(shade,lit,edge*.85+.1),cl*.88);
 return c*dim;}
vec3 land(vec3 d,vec3 c){float a=atan(d.x,-d.z);float h=.012+.034*fbm(vec2(a*3.2+5.,1.),4)*smoothstep(.2,.75,abs(sin(a*.9+.7)));float da=a-atan(sun.x,-sun.z);da=abs(atan(sin(da),cos(da)));h=(h-.012)*smoothstep(.10,.5,da);
 float k=smoothstep(h,h-.0016,d.y); return mix(c,mix(vec3(.26,.10,.11),c,.35),k*smoothstep(.0035,.009,h));}`;
const WAVES=`
const int NW=6;
vec3 wave(vec2 p,float t,float fade){ // height, dx, dz
 vec3 r=vec3(0.);float A[6];vec2 D[6];float L[6];
 D[0]=vec2(.8,.6);D[1]=vec2(-.35,.94);D[2]=vec2(.97,-.25);D[3]=vec2(.2,.98);D[4]=vec2(-.77,.64);D[5]=vec2(.55,-.83);
 L[0]=7.5;L[1]=4.3;L[2]=2.6;L[3]=1.55;L[4]=.95;L[5]=.6;A[0]=.030;A[1]=.020;A[2]=.012;A[3]=.0072;A[4]=.0042;A[5]=.0024;
 for(int i=0;i<NW;i++){float k=6.2832/L[i],w=sqrt(9.8*k)*.62;float f=dot(D[i],p)*k-w*t+float(i)*1.7;float a=A[i]*(i<3?1.:fade);r.x+=a*sin(f);r.yz+=a*k*cos(f)*D[i];}
 return r;}`;
export function waveH(x,z,t){const D=[[.8,.6],[-.35,.94],[.97,-.25]],L=[7.5,4.3,2.6],A=[.03,.02,.012];let h=0;for(let i=0;i<3;i++){const k=6.2832/L[i];h+=A[i]*Math.sin((D[i][0]*x+D[i][1]*z)*k-Math.sqrt(9.8*k)*.62*t+i*1.7)}return h}

// ---------- textures
function tex(w,h,draw,rx=1,ry=1,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t}
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const wood=(base,lines,rough)=>(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<900;i++){g.fillStyle=`rgba(${rnd()<.5?'0,0,0':'255,210,160'},${rnd()*.09})`;const y=rnd()*h;g.fillRect(rnd()*w-60,y,60+rnd()*w*.6,1+rnd()*2)}
 for(let i=0;i<lines;i++){const y=(i+.5)*h/lines;g.fillStyle='rgba(8,4,3,.85)';g.fillRect(0,y,w,4);g.fillStyle='rgba(255,220,180,.16)';g.fillRect(0,y+4,w,2);for(let x=20;x<w;x+=128){g.fillStyle='rgba(15,8,5,.8)';g.beginPath();g.arc(x,y-h/lines*.5,3,0,7);g.fill()}}
 for(let i=0;i<rough;i++){g.fillStyle=`rgba(20,10,6,${rnd()*.25})`;g.beginPath();g.ellipse(rnd()*w,rnd()*h,rnd()*26,rnd()*6,0,0,7);g.fill()}};
const ropeDraw=(g,w,h)=>{g.fillStyle='#6b5233';g.fillRect(0,0,w,h);for(let i=-4;i<12;i++){const x=i*w/4;const gr=g.createLinearGradient(x,0,x+w/4,0);g.save();g.beginPath();g.moveTo(x,0);g.lineTo(x+w/4-3,0);g.lineTo(x+w/4-3+w,h);g.lineTo(x+w,h);g.closePath();g.fillStyle=i%2?'#c9a66b':'#b8935a';g.fill();g.restore();g.strokeStyle='#2c1d10';g.lineWidth=7;g.beginPath();g.moveTo(x,0);g.lineTo(x+w,h);g.stroke()}for(let i=0;i<300;i++){g.strokeStyle=`rgba(255,235,190,${rnd()*.3})`;g.lineWidth=1;const x=rnd()*w,y=rnd()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+14,y+12);g.stroke()}};

// ---------- person: smooth skin from distance fields, meshed with surface nets
function personField(J){ // returns prims [{a,b,ra,rb,g,k}]
 const P=[];const cap=(a,b,ra,rb,g)=>P.push({ax:a.x,ay:a.y,az:a.z,bx:b.x-a.x,by:b.y-a.y,bz:b.z-a.z,l:b.clone().sub(a).lengthSq()||1e-6,ra,rb,g});
 const up=J.neck.clone().sub(J.hip).normalize(), fw=V(1,0,0).cross(up).normalize(); // fw = chest direction
 const at=(o,x,y,z)=>o.clone().addScaledVector(V(1,0,0),x).addScaledVector(up,y).addScaledVector(fw,z);
 cap(at(J.hip,-.085,.02,0),at(J.hip,.085,.02,0),.118,.118,1);
 cap(at(J.hip,-.045,.1,0),at(J.hip,-.055,.3,.0),.118,.128,0);cap(at(J.hip,.045,.1,0),at(J.hip,.055,.3,.0),.118,.128,0);
 cap(at(J.hip,-.07,.34,.0),at(J.hip,.07,.34,.0),.135,.135,0);
 cap(J.sh[0],J.sh[1],.078,.078,0);
 for(const i of[0,1]){cap(J.sh[i],J.el[i],.066,.05,0);cap(J.el[i],J.el[i].clone().lerp(J.ha[i],.35),.05,.046,0);cap(J.el[i].clone().lerp(J.ha[i],.3),J.ha[i],.037,.028,2);cap(J.ha[i].clone().add(V(-.028,0,0)),J.ha[i].clone().add(V(.028,0,0)),.040,.040,2);
  cap(J.hp[i],J.kn[i],.095,.066,1);cap(J.kn[i],J.ft[i],.064,.05,1);cap(J.ft[i].clone().add(V(0,0,-.05)),J.ft[i].clone().add(V(0,-.01,.12)),.052,.042,4)}
 const hd=J.head,hup=hd.clone().sub(J.neck).normalize(),hf=V(1,0,0).cross(hup).normalize(),h=(x,y,z)=>hd.clone().addScaledVector(V(1,0,0),x).addScaledVector(hup,y).addScaledVector(hf,z);
 cap(J.neck.clone().addScaledVector(up,-.05),h(0,-.06,-.02),.056,.05,2);
 cap(h(0,.03,-.02),h(0,-.02,.002),.084,.074,2);cap(h(0,-.065,.03),h(0,-.08,.05),.056,.040,5);cap(h(0,.0,.078),h(0,-.024,.097),.011,.016,2);
 cap(h(-.085,-.01,-.01),h(-.088,.015,-.015),.014,.018,2);cap(h(.085,-.01,-.01),h(.088,.015,-.015),.014,.018,2);
 cap(h(0,.050,-.022),h(0,.078,-.030),.094,.076,3);cap(h(-.03,.052,.010),h(.03,.052,.010),.076,.076,3);for(const e of[-1,1]){cap(h(e*.022,.006,.074),h(e*.050,.008,.066),.012,.011,5);cap(h(e*.033,-.010,.076),h(e*.036,-.010,.075),.0095,.0095,4)}
 return P}
function sdf(P,x,y,z){let d=1e9;for(const p of P){const px=x-p.ax,py=y-p.ay,pz=z-p.az;let t=(px*p.bx+py*p.by+pz*p.bz)/p.l;t=t<0?0:t>1?1:t;const qx=px-p.bx*t,qy=py-p.by*t,qz=pz-p.bz*t;const e=Math.sqrt(qx*qx+qy*qy+qz*qz)-(p.ra+(p.rb-p.ra)*t);const k=.028,h=k-Math.abs(d-e);d=Math.min(d,e)-(h>0?h*h/(4*k):0)}return d}
function group(P,x,y,z){let b=1e9,g=0;for(const p of P){const px=x-p.ax,py=y-p.ay,pz=z-p.az;let t=(px*p.bx+py*p.by+pz*p.bz)/p.l;t=t<0?0:t>1?1:t;const e=Math.hypot(px-p.bx*t,py-p.by*t,pz-p.bz*t)-(p.ra+(p.rb-p.ra)*t);if(e<b){b=e;g=p.g}}return g}
const COL=[[.36,.37,.40],[.045,.05,.075],[.50,.27,.17],[.16,.035,.03],[.03,.022,.02],[.10,.05,.03]];
function surfaceNets(P,lo,hi,s){
 const nx=Math.ceil((hi.x-lo.x)/s)+1,ny=Math.ceil((hi.y-lo.y)/s)+1,nz=Math.ceil((hi.z-lo.z)/s)+1,F=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
 // coarse blocks of 4 skip empty space
 for(let k=0;k<nz;k+=4)for(let j=0;j<ny;j+=4)for(let i=0;i<nx;i+=4){const c=sdf(P,lo.x+(i+1.5)*s,lo.y+(j+1.5)*s,lo.z+(k+1.5)*s),far=Math.abs(c)>s*4.5;for(let c2=k;c2<Math.min(nz,k+4);c2++)for(let b=j;b<Math.min(ny,j+4);b++)for(let a=i;a<Math.min(nx,i+4);a++)F[id(a,b,c2)]=far?c:sdf(P,lo.x+a*s,lo.y+b*s,lo.z+c2*s)}
 const vi=new Int32Array(nx*ny*nz).fill(-1),pos=[],nor=[],col=[],idx=[];
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let n=0,sx=0,sy=0,sz=0;const v=[];for(let c=0;c<8;c++)v.push(F[id(i+(c&1),j+(c>>1&1),k+(c>>2))]);const m=v.filter(q=>q<0).length;if(m===0||m===8)continue;
  for(let a=0;a<8;a++)for(const b of[1,2,4])if(!(a&b)){const u=v[a],w=v[a|b];if((u<0)!==(w<0)){const t=u/(u-w);sx+=(a&1)+(b===1?t:0);sy+=(a>>1&1)+(b===2?t:0);sz+=(a>>2)+(b===4?t:0);n++}}
  const x=lo.x+(i+sx/n)*s,y=lo.y+(j+sy/n)*s,z=lo.z+(k+sz/n)*s,e=.006;let gx=sdf(P,x+e,y,z)-sdf(P,x-e,y,z),gy=sdf(P,x,y+e,z)-sdf(P,x,y-e,z),gz=sdf(P,x,y,z+e)-sdf(P,x,y,z-e);const g=group(P,x,y,z);
  if(g<2){const f=g?.10:.17;const w=Math.sin(y*58+Math.sin(x*31)*2+z*22)*f+Math.sin(y*29-x*44+z*37)*f;gy+=w*.012;gx+=w*.005}
  if(g===3){const w=Math.sin(Math.atan2(x-P.hx,z-P.hz)*34);gx+=w*.0035;gz+=w*.0035}
  const l=Math.hypot(gx,gy,gz)||1;vi[id(i,j,k)]=pos.length/3;pos.push(x,y,z);nor.push(gx/l,gy/l,gz/l);col.push(...COL[g])}
 const quad=(a,b,c,d,f)=>{if(a<0||b<0||c<0||d<0)return;f?idx.push(a,b,c,a,c,d):idx.push(a,c,b,a,d,c)};
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const o=F[id(i,j,k)]<0;
  if(o!==(F[id(i+1,j,k)]<0))quad(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],o);
  if(o!==(F[id(i,j+1,k)]<0))quad(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],o);
  if(o!==(F[id(i,j,k+1)]<0))quad(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],o)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);return g}
const PIV=[V(-.66,.47,.34),V(.66,.47,.34)];
// s: stroke phase 0..1 (0 catch, .45 finish, then recovery)
function pose(s){const pull=s<.45?ss(0,.45,s):1-ss(.45,1,s),inW=s<.45?ss(0,.05,s)*(1-ss(.38,.45,s)):0;
 const lean=lerp(.50,-.42,pull),hip=V(0,.40,-.12),d=V(0,Math.cos(lean),Math.sin(lean)),neck=hip.clone().addScaledVector(d,.54),J={hip,neck,sh:[],el:[],ha:[],hp:[],kn:[],ft:[]};
 const hl=lean*.45+.06;J.head=neck.clone().add(V(0,Math.cos(hl)*.148,Math.sin(hl)*.148+.015));
 const hz=lerp(.78,.17,ss(0,1,pull)),hy=lerp(.60,.70,inW)+.03*pull;
 for(const i of[0,1]){const x=i?1:-1,sh=neck.clone().addScaledVector(d,-.085).add(V(x*.175,0,0)),ha=V(x*.17,hy,hz);J.sh.push(sh);J.ha.push(ha);
  const to=ha.clone().sub(sh),D=Math.min(to.length(),.565),u=.29,f=.285,c=clamp((u*u+D*D-f*f)/(2*u*D),-1,1),dir=to.clone().normalize(),pole=V(x*.55,-1,-.25);pole.addScaledVector(dir,-pole.dot(dir)).normalize();
  J.el.push(sh.clone().addScaledVector(dir,u*c).addScaledVector(pole,u*Math.sqrt(1-c*c)));if(to.length()>.565)J.ha[i]=sh.clone().addScaledVector(dir,.565);
  J.hp.push(V(x*.10,.40,-.08));J.kn.push(V(x*.15,.60-.05*(1-pull),.33));J.ft.push(V(x*.13,.19,.66))}
 J.blade=J.ha.map((h,i)=>PIV[i].clone().addScaledVector(PIV[i].clone().sub(h).normalize(),1.75));J.pull=pull;J.inW=inW;return J}

// sitting on a log, elbows on knees, looking at the fire (o.up 0..1 = sits up)
function sitPose(o){const u=o.up||0,lean=.42-.34*u,hip=V(0,.40,-.12),d=V(0,Math.cos(lean),Math.sin(lean)),neck=hip.clone().addScaledVector(d,.54),J={hip,neck,sh:[],el:[],ha:[],hp:[],kn:[],ft:[],inW:0,pull:0},hl=lean*.5;J.head=neck.clone().add(V(0,Math.cos(hl)*.148,Math.sin(hl)*.148+.015));
 for(const i of[0,1]){const x=i?1:-1,sh=neck.clone().addScaledVector(d,-.085).add(V(x*.175,0,0)),kn=V(x*.17,.50,.33);J.sh.push(sh);J.hp.push(V(x*.10,.40,-.08));J.kn.push(kn);J.ft.push(V(x*.15,.06,.42));const ha=V(x*.07,.47+.05*u,.50);const el=V(x*.21,.55+.02*u,.25);J.el.push(el);J.ha.push(ha)}J.blade=J.ha;return J}
// free pose from hip, lean and limb targets (local: +z faces the rock)
export function freePose(o){const hip=o.hip,d=V(Math.sin(o.side||0),Math.cos(o.lean||0),Math.sin(o.lean||0)).normalize(),neck=hip.clone().addScaledVector(d,.54),J={hip,neck,sh:[],el:[],ha:[],hp:[],kn:[],ft:[]};const nod=o.nod||0;J.head=neck.clone().add(V((o.side||0)*.1,Math.cos(nod)*.148,Math.sin(nod)*.148+.01));
 const ik=(a,b,l1,l2,pole)=>{const to=b.clone().sub(a),D=Math.min(to.length(),(l1+l2)*.995),dir=to.clone().normalize(),c=clamp((l1*l1+D*D-l2*l2)/(2*l1*D),-1,1),p=pole.clone().addScaledVector(dir,-pole.dot(dir)).normalize();return[a.clone().addScaledVector(dir,l1*c).addScaledVector(p,l1*Math.sqrt(1-c*c)),a.clone().addScaledVector(dir,D)]};
 for(const i of[0,1]){const x=i?1:-1,t=o.ha[i],up=clamp((t.y-neck.y+.1)/.5),s=neck.clone().addScaledVector(d,-.085+.07*up).add(V(x*(.175-.03*up),0,0)),[e,h]=ik(s,t,.30,.30,V(x,-.5,-.35));J.sh.push(s);J.el.push(e);J.ha.push(h);const q=hip.clone().add(V(x*.10,-.02,.02)),[k,f]=ik(q,o.ft[i],.39,.39,V(x*.55,.2,1));J.hp.push(q);J.kn.push(k);J.ft.push(f)}return J}
export function makeSea(W,H,pr){
 const R=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});R.setPixelRatio(pr);R.setSize(W,H);R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=.60;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.localClippingEnabled=true;
 const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(36,W/H,.05,900),U={sun:{value:V(0,.06,-1).normalize()},time:{value:0},fogA:{value:0},fogD:{value:0},dim:{value:1}};S.fog=new THREE.FogExp2(0x000000,0);
 const skyM=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:U,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:SKY+'varying vec3 d;void main(){vec3 v=normalize(d);vec3 c=sky(v,6);c=land(v,c);float s=dot(v,sun);float disc=smoothstep(.99935,.99955,s);c+=vec3(14.,8.5,4.)*disc*smoothstep(-.001,.004,v.y)*min(1.,dim*1.2);if(fogA>0.){float k=clamp(fogA*1.5-.5*fbm(vec2(atan(v.x,-v.z)*4.+time*.1,v.y*6.),4)-max(v.y,0.)*.3*(1.-fogA),0.,1.);c=mix(c,fogCol(v),k);}gl_FragColor=vec4(c,1.);}'});
 const sky=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),skyM);sky.frustumCulled=false;sky.renderOrder=-10;S.add(sky);
 // env light from the same sky
 const pm=new THREE.PMREMGenerator(R),envS=new THREE.Scene(),envSky=new THREE.Mesh(sky.geometry,new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:U,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position*10.,1.);}',fragmentShader:SKY+'varying vec3 d;void main(){vec3 v=normalize(d);vec3 c=v.y>0.?sky(v,3):sky(vec3(v.x,-v.y,v.z),3)*.35;gl_FragColor=vec4(c,1.);}'}));envS.add(envSky);const envs={};
 const key=new THREE.DirectionalLight(0xffa35c,5.5);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:1,far:40});key.shadow.bias=-.0006;key.shadow.normalBias=.012;S.add(key,key.target);
 const fill=new THREE.DirectionalLight(0xa79cff,.5);S.add(fill,fill.target);
 const world=new THREE.Group();S.add(world);const boat=new THREE.Group();world.add(boat);const sh=m=>{m.castShadow=m.receiveShadow=true;return m};
 // hull
 const HL=2.0,prof=z=>{const u=z/HL;const w=.66*Math.pow(Math.max(0,1-Math.pow(Math.abs(u<0?u:u*.86),u<0?2.3:3.4)),.72);return{w:Math.max(w,.004),top:.45+.16*u*u+(u<0?.10*u*u:0),bot:-.10+.30*Math.pow(Math.abs(u),5)}};
 const hull=(off,flip)=>{const p=[],uv=[],ix=[],nu=64,nv=22;for(let i=0;i<=nu;i++){const z=-HL+2*HL*i/nu,q=prof(z);for(let j=0;j<=nv;j++){const a=j/nv*2-1,s=Math.sign(a),b=Math.abs(a);const x=s*(q.w-off)*Math.pow(Math.sin(b*Math.PI/2),.72),y=q.bot+off+(q.top-q.bot-off)*(1-Math.cos(b*Math.PI/2)*1);p.push(Math.abs(q.w)<off?0:x,y,z);uv.push(i/nu*3,b*1)}}for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+1,c=a+nv+1,d=c+1;flip?ix.push(a,b,c,b,d,c):ix.push(a,c,b,b,c,d)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g};
 const tOut=tex(1024,512,wood('#4a2a1b',6,60)),tIn=tex(1024,512,wood('#7a5234',6,40)),tDock=tex(512,256,wood('#5d4837',1,40));
 const mOut=new THREE.MeshStandardMaterial({map:tOut,bumpMap:tOut,bumpScale:2,roughness:.42,side:THREE.DoubleSide}),mIn=new THREE.MeshStandardMaterial({map:tIn,bumpMap:tIn,bumpScale:2,roughness:.6,side:THREE.DoubleSide}),mTrim=new THREE.MeshStandardMaterial({map:tex(256,64,wood('#8a5c36',0,20),4,1),roughness:.45});
 boat.add(sh(new THREE.Mesh(hull(0,false),mOut)),sh(new THREE.Mesh(hull(.03,true),mIn)));
 for(const s of[-1,1]){const pts=[];for(let i=0;i<=50;i++){const z=-HL+2*HL*i/50,q=prof(z);pts.push(V(s*q.w,q.top,z))}boat.add(sh(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),90,.026,8),mTrim)))}
 for(let i=0;i<13;i++){const z=-1.5+i*.25,q=prof(z),pts=[];for(let j=0;j<=14;j++){const a=j/7-1,b=Math.abs(a);pts.push(V(Math.sign(a)*(q.w-.04)*Math.pow(Math.sin(b*Math.PI/2),.72),q.bot+.045+(q.top-q.bot-.05)*(1-Math.cos(b*Math.PI/2)),z))}boat.add(sh(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,.014,5),mTrim)))}
 const box=(w,h,d,x,y,z,m,p=boat)=>{const b=sh(new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m));b.position.set(x,y,z);p.add(b);return b};
 box(1.22,.035,.25,0,.27,-.12,mTrim);box(1.02,.035,.25,0,.30,1.12,mTrim);box(.86,.035,.25,0,.32,-1.15,mTrim);box(.80,.02,2.7,0,.10,0,mIn);
 const stern=V(0,.60,1.93);{const c=sh(new THREE.Mesh(new THREE.TorusGeometry(.055,.014,10,24),new THREE.MeshStandardMaterial({color:0x777777,metalness:.9,roughness:.35})));c.position.copy(stern);boat.add(c)}box(.10,.16,.09,0,.53,1.88,mTrim);
 // oars
 const oars=PIV.map((p,i)=>{const g=new THREE.Group(),c=sh(new THREE.Mesh(new THREE.CylinderGeometry(.019,.021,1.78,12),mTrim));c.rotation.x=Math.PI/2;c.position.z=.82;g.add(c);const bl=sh(new THREE.Mesh(new THREE.BoxGeometry(.022,.15,.55,1,4,8),new THREE.MeshStandardMaterial({color:0xc9c2b4,roughness:.4})));{const a=bl.geometry.attributes.position;for(let k=0;k<a.count;k++){const z=a.getZ(k);a.setY(k,a.getY(k)*(.45+.55*ss(-.3,.05,z)))}bl.geometry.computeVertexNormals()}bl.position.z=1.9;g.add(bl);boat.add(g);const l=sh(new THREE.Mesh(new THREE.TorusGeometry(.036,.009,8,18),new THREE.MeshStandardMaterial({color:0x888888,metalness:.9,roughness:.3})));l.position.copy(p);boat.add(l);return g});
 const man=sh(new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78})));man.frustumCulled=false;boat.add(man);
 // dock
 const dock=new THREE.Group();world.add(dock);const DZ=6.4,mDock=new THREE.MeshStandardMaterial({map:tDock,bumpMap:tDock,bumpScale:3,roughness:.8});
 for(let i=0;i<14;i++){const b=box(3.2,.07,.24,-1.25,.62+rnd()*.012,DZ+.45+i*.262,mDock,dock);b.rotation.z=(rnd()-.5)*.012}box(3.1,.16,.12,-1.25,.52,DZ+.36,mDock,dock);
 const post=(x,z,h,r)=>{const g=new THREE.CylinderGeometry(r*.96,r,h,26,8),a=g.attributes.position;for(let k=0;k<a.count;k++){const n=1+.035*Math.sin(Math.atan2(a.getZ(k),a.getX(k))*9+a.getY(k)*3);a.setX(k,a.getX(k)*n);a.setZ(k,a.getZ(k)*n)}g.computeVertexNormals();const t=tDock.clone();t.rotation=Math.PI/2;t.repeat.set(2,3);const m=sh(new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:3,roughness:.85})));m.position.set(x,h/2-1.2,z);dock.add(m)};
 const PX=.15;post(PX,DZ+.15,2.42,.125);post(-2.7,DZ+.15,2.1,.12);
 // rope
 const tR=tex(128,128,ropeDraw),mRope=new THREE.MeshStandardMaterial({map:tR,bumpMap:tR,bumpScale:5,roughness:.9});tR.repeat.set(1,1);
 const coil=(()=>{const p=[];for(let i=0;i<=130;i++){const a=i/130*Math.PI*2*3.6;p.push(V(PX+Math.sin(a)*.148,.86+i/130*.14,DZ+.15-Math.cos(a)*.148))}return p})();
 const ropeTex=(len)=>{const t=tR.clone();t.repeat.set(len*9,2);return t};const coilM=mRope.clone();coilM.map=coilM.bumpMap=ropeTex(3.3);const coilMesh=sh(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil),260,.021,10),coilM));dock.add(coilMesh);
 const rM=mRope.clone();rM.map=rM.bumpMap=ropeTex(4.6);const rope=sh(new THREE.Mesh(new THREE.BufferGeometry(),rM));rope.frustumCulled=false;world.add(rope);
 // spray
 const NP=420,pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(NP*3),3));pg.setAttribute('sz',new THREE.BufferAttribute(new Float32Array(NP),1));const spray=new THREE.Points(pg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.NormalBlending,uniforms:{h:{value:H*pr}},vertexShader:'attribute float sz;uniform float h;varying float a;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=sz>0.?clamp(sz*h*1.5/-m.z,1.,26.):0.;a=sz>0.?1.:0.;}',fragmentShader:'varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.||a<.5)discard;gl_FragColor=vec4(mix(vec3(1.9,.95,.5),vec3(.5,.22,.2),r),(1.-r*r)*.8);}'}));spray.frustumCulled=false;S.add(spray);
 const shore=makeShore();world.add(shore.G);const beach=makeBeach();S.add(beach.G);const cliff=makeCliff();S.add(cliff.G);shore.G.visible=beach.G.visible=cliff.G.visible=false;
 const PR=[];for(let i=0;i<NP;i++)PR.push([rnd(),rnd(),rnd(),rnd(),rnd()]);
 // water
 const mir=new THREE.WebGLRenderTarget(Math.round(W*pr/2),Math.round(H*pr/2),{type:THREE.HalfFloatType,samples:0});
 const WU={...U,mir:{value:mir.texture},res:{value:new THREE.Vector2(W*pr,H*pr)},rip:{value:Array.from({length:12},()=>new THREE.Vector4(0,0,-1,0))},surf:{value:0},bo:{value:V(0,0,0)},center:{value:new THREE.Vector2()}};
 const pol=(()=>{const p=[],ix=[],A=200,B=170;for(let j=0;j<=B;j++){const r=.05+Math.pow(j/B,3.2)*700;for(let i=0;i<=A;i++){const a=i/A*6.28319;p.push(Math.cos(a)*r,0,Math.sin(a)*r)}}for(let j=0;j<B;j++)for(let i=0;i<A;i++){const a=j*(A+1)+i,c=a+A+1;ix.push(a,a+1,c,a+1,c+1,c)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);return g})();
 const water=new THREE.Mesh(pol,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:WU,vertexShader:WAVES+'uniform float time;uniform vec2 center;varying vec3 w;void main(){vec3 p=position;p.xz+=center;float r=length(position.xz);p.y=wave(p.xz,time,1.).x*smoothstep(70.,15.,r);w=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
 fragmentShader:SKY+WAVES+`uniform sampler2D mir;uniform vec2 res;uniform vec4 rip[12];uniform float surf;varying vec3 w;
 void main(){vec3 v=w-cameraPosition;float dist=length(v);v/=dist;float fd=1./(1.+dist*dist*.0009);
 vec3 wv=wave(w.xz,time,1.);vec2 g=wv.yz*mix(.55,1.,fd)*(surf>0.?.25:1.);
 float e=.035+dist*.0016;vec2 q=w.xz*vec2(2.1,2.9);vec2 o1=vec2(time*.33,time*.21),o2=vec2(-time*.26,time*.31);
 #define NF(p) (fbm((p)+o1,3)+.55*fbm((p)*2.3+o2,3))
 float n0=NF(q),nx=NF(q+vec2(e*2.1,0.)),nz=NF(q+vec2(0.,e*2.9));g+=vec2(nx-n0,nz-n0)/e*.047*mix(.5,1.,fd);
 float foam=0.;for(int i=0;i<12;i++){float a=time-rip[i].z;if(rip[i].z<0.||a<0.||a>3.2)continue;vec2 d=w.xz-rip[i].xy;float r=length(d)+1e-4,f=exp(-a*1.25)*rip[i].w;float x=r-a*.62;float en=exp(-x*x*13.)*f;g+=d/r*cos(x*34.)*en*.55;foam+=f*smoothstep(.34+a*.25,.0,r)*smoothstep(.46,.72,fbm(w.xz*15.+a,4))*1.3;}
 vec3 n=normalize(vec3(-g.x,1.,-g.y));vec3 r=reflect(v,n);r.y=abs(r.y)+.004;r=normalize(r);
 float F=.02+.98*pow(1.-max(dot(-v,n),0.),5.);F=min(F,.93);
 vec3 c=sky(r,3);
 float sp=max(dot(r,sun),0.);vec3 glit=vec3(9.,4.6,1.9)*(pow(sp,1400.)*2.2+pow(sp,260.)*.55);
 vec2 uv=gl_FragCoord.xy/res;vec2 off=vec2(g.x*.16,-abs(g.y)*.22-g.y*.08)/(1.+dist*.12);vec4 m=texture2D(mir,uv+off);float ma=clamp(m.a,0.,1.);
 c=mix(c,m.rgb,ma);glit*=1.-ma;
 vec3 deep=mix(vec3(.018,.018,.032),vec3(.10,.036,.03),pow(max(dot(normalize(v.xz),normalize(sun.xz)),0.),3.)*.8);
 c=mix(deep,c,F)+glit*mix(F,1.,.35);
 c=mix(c,vec3(1.25,.62,.38),clamp(foam,0.,.75));
 if(surf>0.){c+=vec3(.055,.06,.075);float sd=w.z+1.25*max(0.,-.55-w.x)+.3*max(0.,w.x-.9);float fo=fbm(w.xz*1.5+vec2(time*.3,-time*.2),6),th=.47+.030*max(sd-.5,0.),l=smoothstep(th,th+.20,fo+.10*sin(sd*1.3-time*1.3)*exp(-sd*.1))*smoothstep(13.,5.,sd);c=mix(c,vec3(1.1,.72,.58),l*.8);}
 vec3 hz=sky(normalize(vec3(v.x,.012,v.z)),2);c=mix(c,hz,smoothstep(60.,520.,dist)*.8);if(fogD>0.)c=mix(c,fogCol(v),1.-exp(-fogD*fogD*dist*dist));
 gl_FragColor=vec4(c,1.);}`}));water.frustumCulled=false;S.add(water);
 // post
 const rt=new THREE.WebGLRenderTarget(W*pr,H*pr,{type:THREE.HalfFloatType,samples:4}),comp=new EffectComposer(R,rt);comp.addPass(new RenderPass(S,cam));const bloom=new UnrealBloomPass(new THREE.Vector2(W*pr/2,H*pr/2),.26,.6,1.6);comp.addPass(bloom);comp.addPass(new OutputPass());
 const grade=new ShaderPass({uniforms:{tDiffuse:{value:null},t:{value:0},fade:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D tDiffuse;uniform float t,fade;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.5453);}void main(){vec2 d=u-.5;vec3 c=vec3(texture2D(tDiffuse,u+d*.0016).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-d*.0016).b);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.08);c=mix(c,c*c*(3.-2.*c),.35);c*=1.-dot(d,d)*.75;c+=(h(u*vec2(1080.,1920.))-.5)*.035;gl_FragColor=vec4(c*fade,1.);}'});comp.addPass(grade);

 // st: {t, stroke, boatZ, slack, sunAz, sunEl, cam, look, fov, roll, splashes:[{t,x,z,a}]}
 function render(st){const t=st.t;U.time.value=t+20;const az=st.sunAz??0,el=st.sunEl??.07;U.sun.value.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el));
  U.dim.value=st.dim??1;U.fogA.value=st.fogA||0;U.fogD.value=st.fogD||0;S.fog.density=st.fogD||0;S.fog.color.setRGB(.44,.30,.26).multiplyScalar(st.dim??1);R.toneMappingExposure=st.exp??.60;key.intensity=(st.key??5.5)*(1-.85*(st.fogA||0));dock.visible=rope.visible=!st.noDock;boat.visible=!st.beach&&!st.cliff;cliff.G.visible=!!st.cliff;WU.surf.value=st.cliff?1:0;if(st.cliff)cliff.update(st.cliff);shore.G.visible=!!st.shore;beach.G.visible=!!st.beach;if(st.shore){shore.beams.rotation.y=(st.beam||0);shore.bm.uniforms.k.value=st.beamK??1}const k=az+','+el+','+(st.dim??1);if(!envs[k])envs[k]=pm.fromScene(envS,0,.1,100).texture;S.environment=envs[k];S.environmentIntensity=(st.env??.95)*(1-.25*(st.fogA||0));
  const J=st.J?st.J:st.sit?sitPose(st.sit):pose(st.stroke);if(st.beach){beach.G.add(man);man.visible=!!st.sit;if(st.sit){man.position.set(...st.sit.at);man.rotation.y=st.sit.rot}}else if(st.cliff){cliff.G.add(man);man.visible=true;man.position.set(...st.cliff.at);man.rotation.y=st.cliff.rot??Math.PI}else{boat.add(man);man.visible=true;man.position.set(0,0,0);man.rotation.y=0}const P=personField(J);P.hx=J.head.x;P.hz=J.head.z;man.geometry.dispose();man.geometry=surfaceNets(P,...(st.cliff?[V(-.85,-1.15,-.75),V(.85,1.35,.8)]:[V(-.55,.1,-.62),V(.55,1.32,.95)]),st.fine??.02);
  oars.forEach((o,i)=>{o.position.copy(J.ha[i]);o.up.set(0,1,0);const w=boat.localToWorld(PIV[i].clone());o.lookAt(w)});
  const TT=t+20,bz=st.boatZ||0;boat.position.set(0,waveH(0,bz,TT)*.8,bz);boat.rotation.set((waveH(0,bz-1.5,TT)-waveH(0,bz+1.5,TT))*.3+(st.pitch||0),0,(waveH(.6,bz,TT)-waveH(-.6,bz,TT))*-.5);boat.updateMatrixWorld(true);
  oars.forEach((o,i)=>o.lookAt(boat.localToWorld(PIV[i].clone())));
  const a=boat.localToWorld(stern.clone()),b=st.ropeEnd||V(PX,.88,DZ+.01),sag=st.slack,pts=[],fr=st.free||0;{const k=Math.floor(260*(1-(st.uncoil||0)))*60;coilMesh.geometry.setDrawRange(260*60-k,k);coilMesh.visible=k>0}for(let i=0;i<=40;i++){const u=i/40,p=a.clone().lerp(b,u);p.y-=sag*4*u*(1-u);p.y+=Math.sin(u*9.42)*(st.twang||0)*Math.sin(u*Math.PI);p.x+=Math.sin(u*6.28)*(st.twang||0)*.5;if(fr){p.y=lerp(p.y,.012+a.y*Math.pow(1-u,5),fr);p.x+=Math.sin(u*9+t*2)*.07*u*fr}pts.push(p)}rope.geometry.dispose();rope.geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),160,.019,10);
  // splashes: rings in the water shader + droplets
  const sp=(st.splashes||[]).filter(s=>t>=s.t&&t-s.t<3.2).slice(-12);WU.rip.value.forEach((r,i)=>{const s=sp[i];s?r.set(s.x,s.z,s.t+20,s.a):r.set(0,0,-1,0)});
  const pa=pg.attributes.position,sa=pg.attributes.sz;let c=0;const live=sp.filter(s=>t-s.t<1);for(const s of live){const q=t-s.t,n=Math.floor(NP/Math.max(4,live.length));for(let i=0;i<n&&c<NP;i++,c++){const r=PR[(c*7+Math.abs(Math.floor(s.t*31)))%NP],an=r[0]*6.28,v=(.15+r[1]*.55)*s.a,vy=(.5+r[2]*1.9)*s.a,y=vy*q-4.9*q*q+.02;pa.setXYZ(c,s.x+Math.cos(an)*(v*q+.04)+(s.vx||0)*q,y,s.z+Math.sin(an)*(v*q+.06)+(s.vz||0)*q);sa.setX(c,y>0?(.003+r[3]*r[3]*.009):0)}}
  // drips off the lifted blades and the rope
  if(st.drip)for(let i=0;i<70&&c<NP;i++,c++){const r=PR[(i*13)%NP],u=r[0],q=((t*1.3+r[1])%1)*.55,p=a.clone().lerp(b,u),y=p.y-sag*4*u*(1-u)-4.9*q*q;pa.setXYZ(c,p.x+(r[2]-.5)*.02,y,p.z);sa.setX(c,y>0?st.drip*(.002+r[3]*.004):0)}
  for(;c<NP;c++)sa.setX(c,0);pa.needsUpdate=sa.needsUpdate=true;
  cam.fov=st.fov||36;cam.position.copy(st.cam);cam.up.set(Math.sin(st.roll||0),Math.cos(st.roll||0),0);cam.lookAt(st.look);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  WU.center.value.set(cam.position.x,cam.position.z);
  const sd=U.sun.value;key.position.copy(sd).multiplyScalar(18).add(V(0,2.2,bz));key.target.position.set(0,.5,bz);if(st.shadowAt){key.position.copy(sd).multiplyScalar(18).add(st.shadowAt);key.target.position.copy(st.shadowAt)}fill.position.set(cam.position.x,3,cam.position.z);fill.target.position.set(0,.5,bz);
  if(st.beach)beach.update(st.beach,cam);
  // mirrored pass
  water.visible=sky.visible=spray.visible=beach.G.visible=cliff.G.visible=false;world.scale.y=-1;key.position.y*=-1;key.target.position.y*=-1;fill.position.y*=-1;const pl=new THREE.Plane(V(0,-1,0),.02);R.clippingPlanes=[pl];const tm=R.toneMapping;R.toneMapping=THREE.NoToneMapping;R.shadowMap.autoUpdate=false;key.castShadow=false;R.setRenderTarget(mir);R.setClearColor(0,0);R.clear();R.render(S,cam);R.setRenderTarget(null);R.toneMapping=tm;key.castShadow=true;R.shadowMap.autoUpdate=true;R.clippingPlanes=[];world.scale.y=1;key.position.y*=-1;key.target.position.y*=-1;fill.position.y*=-1;water.visible=sky.visible=spray.visible=true;beach.G.visible=!!st.beach;cliff.G.visible=!!st.cliff;
  grade.uniforms.t.value=(t*7.13)%10;grade.uniforms.fade.value=st.fade??1;comp.render()}
 return{canvas:R.domElement,render,pose,PIV,DZ,PX,beach,cliff}}
