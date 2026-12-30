"""voice.wav + recorded CC0 sounds + CC0 music -> mix.wav. python3 mix.py <dream-town/build dir>"""
import json, random, re, subprocess, sys
B=sys.argv[1]+'/'; S=B+'sfx/'; T=json.load(open('timeline.json')); W=T['words']; E=T['end']; LN=[x['t0'] for x in T['lines']]+[E]; ev=[]; random.seed(4)
def wd(l,r,n=0): h=[w for w in W if w[4]==l and re.search(r,w[0],re.I)]; return h[min(n,len(h)-1)][1]
def add(t,f,g,fx=''): ev.append((max(0,t),f,g,fx))
heavy=['kenney-impact-sounds__impactSoft_heavy_000.ogg','kenney-impact-sounds__impactSoft_heavy_001.ogg']; med='kenney-impact-sounds__impactSoft_medium_000.ogg'; steps=['grass-000.wav','grass-001.wav','grass-002.wav']; cloth='kenney-rpg-audio__cloth2.ogg'
def run(a,b,dt,g,fx=''):
    i=0
    while a<b: add(a,steps[i%3],g,fx); a+=dt; i+=1
low='asetrate=48000*0.7,aresample=48000'; hi='asetrate=48000*1.35,aresample=48000'
add(0,'air-01.wav',-9); L=wd(0,'comes')+.05; add(L-.45,'air-02.wav',-10); add(L,heavy[0],2,low); add(L,med,-3); add(L+.5,steps[0],-10)
e=wd(1,'new')-LN[1]
for q in (.2,.42,.66,.9): add(LN[1]+q*(e-.1)-.03,cloth,-5,hi)
add(LN[1]+e,'plank-medium-000.wav',-5); add(LN[1]+e+.02,'gong-01.wav',-16)
so=wd(2,'^so'); run(LN[2],so,.185,-9); 
t=LN[2]+.2
while t<so-.1: add(t,random.choice(heavy),-9,low); t+=.436
g=wd(2,'blank')+.18
for i,o in enumerate((0,.1,.2)): add(g+o*.7+.17,'plop-01.wav',-7,hi if i==1 else (low if i==2 else ''))
for i,o in enumerate((0,.13,.24)): add(wd(2,'disaster')-.05+o+.4,heavy[i%2],-3); 
add(wd(2,'disaster')+.4,cloth,-10)
add(LN[3],'air-01.wav',-13); add(wd(3,'why'),'gong-01.wav',-14,low)
he=wd(4,'^he$'); add(he-.5,cloth,-14); ul=wd(4,'unlimited')+.05; add(ul,'kenney-rpg-audio__doorClose_1.ogg',-2); add(ul+.05,'air-02.wav',-8)
def tumble(a,b,dens,gn):
    while a<b: add(a,random.choice(heavy+[med]),gn+random.uniform(-3,2)); a+=dens*random.uniform(.6,1.4)
river=wd(6,'bread',1); tumble(ul+.2,LN[5],.09,-13); tumble(LN[5],LN[6],.15,-13); tumble(LN[6],river,.3,-19); add(wd(6,'streets'),med,-1); run(river,LN[7],.52,-9,low)
see=wd(7,'nobody')+.42; add(see-.02,'air-02.wav',-9); add(see+.05,'plop-01.wav',-6,low)
for j in range(2): add(LN[8]+.36+j*.48,cloth,-9)
add(LN[9]+.2,cloth,-13)
beg=wd(10,'^and'); run(LN[10],beg,.21,-7); add(beg+.12,cloth,-6); add(beg+.3,med,-7)
c=wd(11,"can't|cannot")+.1
for i in range(5): add(c+i*.07,'metal-light-000.wav',-17,hi); add(c+i*.07+.62,[heavy[0],'plop-01.wav',med,heavy[1],med][i],-5)
f=wd(11,'forty'); add(f+.5,'metal-light-000.wav',-15,low)
ty=wd(12,'this'); run(LN[12]+.1,ty,.37,-12); d=wd(12,'didn')+.12; add(d,cloth,-4,hi); add(d+.02,'air-02.wav',-12)
add(LN[13],cloth,-13); add(LN[13]+.15,'plop-01.wav',-14,hi)
wh=wd(14,'max',1); add(LN[14],'air-02.wav',-14); t=LN[14]+.4
while t<wh-.2: add(t,steps[0],-9); t+=.449
add(LN[15],'plop-01.wav',-6,low); add(LN[15]+.05,'kenney-music-jingles__jingles_PIZZI04.ogg',-11); add(wd(15,'next')+.02,'air-02.wav',-13); add(E-.72,'kenney-music-jingles__jingles_PIZZI08.ogg',-13)
inp=[];fl=[]
for j,(t,f_,g_,fx) in enumerate(ev): ms=int(t*1000); inp+=['-i',S+f_]; fl.append(f'[{j}]aformat=sample_rates=48000:channel_layouts=stereo,{fx+"," if fx else ""}volume={g_-5}dB,adelay={ms}|{ms}[e{j}]')
fl.append(''.join(f'[e{j}]' for j in range(len(ev)))+f'amix=inputs={len(ev)}:normalize=0,apad=whole_dur={E}[o]')
subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(fl),'-map','[o]','-t',str(E),'sfx.wav'],check=True)
subprocess.run(['ffmpeg','-v','error','-y','-i','voice.wav','-i',B+'music.mp3','-i','sfx.wav','-filter_complex',f"[0]aformat=channel_layouts=stereo,asplit=2[v][vk];[1]atrim=0:{E},asetpts=PTS-STARTPTS,volume=-15dB,afade=t=in:d=0.4,afade=t=out:st={E-1}:d=1[m];[m][vk]sidechaincompress=threshold=0.03:ratio=4:attack=20:release=350[md];[v]volume=2dB[v2];[v2][md][2]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[o]",'-map','[o]','-ar','48000','-t',str(E),'mix.wav'],check=True); print(len(ev),'sounds')
