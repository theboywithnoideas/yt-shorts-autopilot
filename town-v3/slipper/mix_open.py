"""Opening only: voice.wav + recorded CC0 sounds -> mix.wav. python3 mix_open.py <dream-town/build/sfx>"""
import json, re, subprocess, sys
S=sys.argv[1]+'/'; T=json.load(open('timeline.json')); W=T['words']; E=T['end']
def wd(l,r,n=0): return [w for w in W if w[4]==l and re.search(r,w[0],re.I)][n][1]
low='asetrate=48000*0.7,aresample=48000'; hi='asetrate=48000*1.35,aresample=48000'; cloth='kenney-rpg-audio__cloth2.ogg'; heavy='kenney-impact-sounds__impactSoft_heavy_000.ogg'
T1=T['lines'][1]['t0']-.05; go=wd(3,'anyway')+.1-.1; sl=go+.4
ev=[(0,'air-01.wav',-3,''),(.05,'air-02.wav',-4,low),(T1-.02,heavy,-3,low),(T1+.06,cloth,-3,''),(wd(1,'vase'),heavy,-4,''),
    (go,'air-02.wav',-3,hi),(go+.02,cloth,-4,hi),(sl,'air-02.wav',-4,''),(sl+.2,'kenney-music-jingles__jingles_PIZZI04.ogg',-9,''),(sl+.95,'air-02.wav',-1,hi),(sl+.97,'air-01.wav',-5,'')]
t=.3
k=0
while t<T1-.1: ev.append((t,f'plank-medium-00{k%2}.wav',-9,low)); t+=.15; k+=1          # footsteps, two per run cycle
inp=['-i','voice.wav']; f=['[0]aformat=channel_layouts=stereo,volume=2dB[v]']
for j,(t,n,g,fx) in enumerate(ev,1): ms=int(max(0,t)*1000); inp+=['-i',S+n]; f.append(f'[{j}]aformat=sample_rates=48000:channel_layouts=stereo,{fx+"," if fx else ""}volume={g-4}dB,adelay={ms}|{ms}[e{j}]')
f.append('[v]'+''.join(f'[e{j}]' for j in range(1,len(ev)+1))+f'amix=inputs={len(ev)+1}:normalize=0,apad=whole_dur={E},afade=t=out:st={E-.15}:d=0.15,loudnorm=I=-14:TP=-1.5:LRA=11[o]')
subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(f),'-map','[o]','-ar','48000','-t',str(E),'mix.wav'],check=True)
