import json, subprocess, random
D='/tmp/work/dream/'; S=D+'sfx/'
T=json.load(open(D+'timeline.json')); END=T['end']; sh={s['kind']:s for s in T['shots']}; W=T['words']
ev=[]  # (time, file, gainDb, extra filter)
def add(t,f,g,fx=''): ev.append((max(0,t),f,g,fx))
add(0.0,'air-01.wav',-6)
# fireworks bangs (distant) where fireworks are on screen
for k,g,fx in [('hook',-14,'lowpass=f=2500'),('clock',-16,'lowpass=f=2200'),('tower',-15,'lowpass=f=2500'),('maxBed',-22,'lowpass=f=900')]:
    s=sh[k]
    for b in (0,3,6,9):
        n=0
        while True:
            t=(n-b*0.37)*2.2+0.2; n+=1
            if t>s['t1']: break
            if t>=s['t0']+0.1: add(t,'bang-03.wav' if b%2 else 'shot-01.wav',g,fx)
# clock ticks + bell
s=sh['clock']; t=s['t0']+0.2
while t<s['t1']-0.3: add(t,'metal-light-000.wav',-20,'highpass=f=1500'); t+=0.5
add(s['t1']-0.5,'gong-01.wav',-14)
# windows: pills (plop) and lights out (click)
s=sh['windows']; d=s['t1']-s['t0']
for i in range(6):
    at=(0.15+i*0.13)*d+0.9; add(s['t0']+at+0.55,'plop-01.wav',-12); add(s['t0']+at+1.1,'metal-light-000.wav',-18,'highpass=f=2500')
# bread tumbling
random.seed(3)
for k,dens,g in [('bakery',0.16,-15),('bruno',0.2,-17),('breadStreet',0.3,-20)]:
    s=sh[k]; t=s['t0']+0.1
    while t<s['t1']:
        add(t,random.choice(['kenney-impact-sounds__impactSoft_heavy_000.ogg','kenney-impact-sounds__impactSoft_heavy_001.ogg','kenney-impact-sounds__impactSoft_medium_000.ogg']),g+random.uniform(-3,2)); t+=dens*random.uniform(0.6,1.4)
# Leo fades
s=sh['leoBed']; fw=[w for w in W if w[3]=='max' and w[1]>=s['t0'] and 'see' in w[0].lower()]; ft=fw[0][1] if fw else s['t1']-0.8
add(ft,'plop-01.wav',-8,'asetrate=48000*0.7,aresample=48000'); add(ft-0.05,'air-02.wav',-14)
add(sh['leoHere']['t0']+0.2,'kenney-rpg-audio__cloth2.ogg',-12)
# tower door: steps then knocks
s=sh['towerDoor']; d=s['t1']-s['t0']; t=s['t0']+0.05; steps=['grass-000.wav','grass-001.wav','grass-002.wav']
i=0
while t<s['t0']+d*0.55: add(t,steps[i%3],-14); t+=0.35; i+=1
for j in range(3): add(s['t0']+d*0.55+0.12+j*0.22,'plank-medium-00%d.wav'%(j%2),-6)
# pill flick
s=sh['pillFlick']; pw=[w for w in W if w[1]>=s['t0'] and 'pill' in w[0].lower()]; fa=(pw[0][1] if pw else s['t1']-0.6)-0.3
t=s['t0']; i=0
while t<fa: add(t,steps[i%3],-16); t+=0.39; i+=1
add(fa,'kenney-rpg-audio__cloth2.ogg',-10); add(fa+0.75,'plop-01.wav',-14,'lowpass=f=1800')
# reveal sting
s=sh['reveal']; add(s['t0']+0.15,'kenney-music-jingles__jingles_PIZZI04.ogg',-10)
add(sh['morning']['t0']+0.05,'air-02.wav',-16)
# build sfx bus
inp=[];fl=[]
for j,(t,f,g,fx) in enumerate(ev):
    inp+=['-i',S+f]; ms=int(t*1000); chain=f'[{j}]aformat=sample_rates=48000:channel_layouts=stereo,'+(fx+',' if fx else '')+f'volume={g}dB,adelay={ms}|{ms}[e{j}]'; fl.append(chain)
fl.append(''.join(f'[e{j}]' for j in range(len(ev)))+f'amix=inputs={len(ev)}:normalize=0,apad=whole_dur={END}[o]')
open(D+'sfx_filter.txt','w').write(';'.join(fl))
subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex_script',D+'sfx_filter.txt','-map','[o]','-t',str(END),D+'sfx.wav'],check=True)
# music: dreams, ducked under voice
subprocess.run(['ffmpeg','-v','error','-y','-i',D+'voice.wav','-i',D+'music.mp3','-i',D+'sfx.wav','-filter_complex',
 f"[0]aformat=channel_layouts=stereo,asplit=2[v][vk];[1]atrim=0:{END},volume=-17dB,afade=t=in:d=0.6,afade=t=out:st={END-1.8}:d=1.8[m];[m][vk]sidechaincompress=threshold=0.03:ratio=4:attack=20:release=350[md];[v]volume=2dB[v2];[v2][md][2]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[o]",
 '-map','[o]','-ar','48000','-t',str(END),D+'mix.wav'],check=True)
print(len(ev),'events')
