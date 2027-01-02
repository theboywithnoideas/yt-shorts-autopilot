"""voice.wav + recorded CC0 sounds + CC0 music -> mix.wav (run in lying/). python3 mix.py <dream-town/build/sfx> <music file> [music start s]"""
import json, random, re, subprocess, sys
S=sys.argv[1]+'/'; T=json.load(open('timeline.json')); W=T['words']; E=T['end']; LN=[x['t0'] for x in T['lines']]; random.seed(4); ev=[]
def wd(l,r,n=0): return [w for w in W if w[4]==l and re.search(r,w[0],re.I)][n][1]
def add(t,f,g,fx=''): ev.append((max(0,t),f,g,fx))
H=['kenney-impact-sounds__impactSoft_heavy_000.ogg','kenney-impact-sounds__impactSoft_heavy_001.ogg']; med='kenney-impact-sounds__impactSoft_medium_000.ogg'; cloth='kenney-rpg-audio__cloth2.ogg'; ch='metal-light-000.wav'
low='asetrate=48000*0.7,aresample=48000'; vlow='asetrate=48000*0.45,aresample=48000'; hi='asetrate=48000*1.35,aresample=48000'
f1,f2=wd(0,'fine'),wd(0,'fine',1); add(0,'air-01.wav',-8); add(f1-.03,'air-02.wav',-7,hi); add(f1,cloth,-6,hi); add(f2-.03,'air-02.wav',-3); add(f2+.02,cloth,-3); add(LN[1]-.05,'air-01.wav',-10,low); add(wd(1,'float'),'plop-01.wav',-6,hi)
tell=wd(2,'telling')+.22; add(tell-.02,'air-02.wav',-9,hi); add(tell+.36,H[0],-1); add(tell+.37,med,-6)
add(LN[3]-.05,'air-02.wav',-14); add(LN[4],'air-01.wav',-10); add(LN[4]+.1,cloth,-9)
c=wd(5,'chained'); add(c,ch,-5); add(c+.14,ch,-8,low); add(LN[5]+.85,ch,-7); add(LN[5]+1.35,ch,-9,hi)
add(wd(6,'what')-.06,cloth,-7,hi)
d=wd(7,'decor')+.12; add(d,'plop-01.wav',-5,low); add(d+.18,ch,0); add(d+.2,med,-4); add(d+.3,ch,-8,hi)
add(wd(8,'play')-.1,'air-02.wav',-8,hi); add(wd(8,'play')+.14,H[1],-9); add(wd(8,'money'),'kenney-music-jingles__jingles_PIZZI08.ogg',-12)
n,t=wd(9,'never'),wd(9,'told'); add(n,'plop-01.wav',-8,low); add(t,ch,-3); add(t+.1,'plank-medium-001.wav',-4); add(t+.3,'plank-medium-000.wav',-9,low)
lf=wd(9,'life'); q=wd(9,'^in$')-.1
while q<lf+2.2: add(q,random.choice(H),(-9 if q<lf else -7-4*max(0,q-lf-1)),vlow); q+=random.uniform(.06,.13)
add(lf-.02,H[0],3,vlow); add(lf,'bang-03.wav',-9,vlow); add(lf+.05,'plank-medium-001.wav',-3,low); add(lf+.3,'plank-medium-000.wav',-6,low); add(lf+.5,'air-01.wav',-4,low); add(lf+1.3,'air-02.wav',-8,low)
add(LN[10],'air-01.wav',-12,low); add(LN[11]-.03,'air-01.wav',-11)
fa=wd(11,'heights')-.67; add(fa,'air-02.wav',-4); add(fa+.5,'air-01.wav',-3,hi); la=wd(11,'heights')+.62; add(la,H[0],4); add(la,H[1],2,low); add(la+.02,'bang-03.wav',-14,low)
for i in range(16): add(la+.35+i*.05+random.uniform(0,.05),random.choice([med,*H]),-10-i*.4,random.choice(['',hi]))
for i in range(3): add(LN[12]+.02+i*.33/1.0*.9,'plank-medium-000.wav',-9,hi)
b=wd(12,'baked')-.05; add(b,'plop-01.wav',-6); add(b+.3,'air-02.wav',-9)
add(LN[13]-.05,'air-01.wav',-15); no=wd(14,'no'); add(no+.5,'plop-01.wav',-4,hi); add(no+.58,'kenney-music-jingles__jingles_PIZZI04.ogg',-10); add(no+.75,'air-02.wav',-6)
inp=[];fl=[]
for j,(t,f,g,fx) in enumerate(ev): ms=int(t*1000); inp+=['-i',S+f]; fl.append(f'[{j}]aformat=sample_rates=48000:channel_layouts=stereo,{fx+"," if fx else ""}volume={g-4:.1f}dB,adelay={ms}|{ms}[e{j}]')
fl.append(''.join(f'[e{j}]' for j in range(len(ev)))+f'amix=inputs={len(ev)}:normalize=0,alimiter=limit=0.7,apad=whole_dur={E}[o]')
subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(fl),'-map','[o]','-t',str(E),'sfx.wav'],check=True)
st=float(sys.argv[3]) if len(sys.argv)>3 else 0; cut=wd(9,'^in$'); back=LN[10]   # music drops out while the town hall tears loose, then returns
subprocess.run(['ffmpeg','-v','error','-y','-i','voice.wav','-i',sys.argv[2],'-i','sfx.wav','-filter_complex',f"[0]aformat=channel_layouts=stereo,asplit=2[v][vk];[1]atrim={st}:{st+E},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,loudnorm=I=-27:TP=-6,aresample=48000,volume='if(between(t,{cut},{back}),0.12,1)':eval=frame,afade=t=out:st={E-.5}:d=0.5[m];[m][vk]sidechaincompress=threshold=0.03:ratio=4:attack=20:release=350[md];[v]volume=2dB[v2];[v2][md][2]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[o]",'-map','[o]','-ar','48000','-t',str(E),'mix.wav'],check=True); print(len(ev),'sounds')
