import json, subprocess
FF='/tmp/claude-0/re/src/bajan/node_modules/ffmpeg-static/ffmpeg'
TL=json.load(open('src/timeline.json')); S={s['kind']:s for s in TL['shots']}; END=TL['end']
ev=[]  # (file, time, gain dB)
for t,f in TL['parts']: ev.append((f,t,0))
# no whoosh per cut (ichi 2026-12-03)
for s in TL['shots']: ev.append(('aud/click_002.ogg',s['t0']+s['titleAt'],-17))
t=S['pour']['t0']+0.15; i=0
while t<S['pour']['t1']-0.25: ev.append((f"aud/stones-0{1+i%2}.wav",t,-19)); t+=0.32; i+=1
ti=S['torch']['t0']+0.35; ev.append(('aud/air-01.wav',ti,-13))
t=ti+2.2
while t<S['melt']['t0']-0.3: ev.append(('aud/air-02.wav',t,-17)); t+=0.9
ev.append(('aud/metal-light-000.wav',S['cool']['t0']+0.05,-12))
ev.append(('aud/confirmation_002.ogg',S['reveal']['t0']+0.2,-9))
ev.append(('aud/kenney-impact-sounds__impactGlass_heavy_000.ogg',S['reveal']['t0']+S['reveal']['titleAt'],-15))
args=[FF,'-v','error','-y']; fl=[]
for k,(f,t,g) in enumerate(ev):
    args+=['-i',f]; fl.append(f"[{k}:a]aresample=48000,aformat=channel_layouts=mono,volume={g}dB,adelay={int(t*1000)}:all=1[a{k}]")
n=len(ev); args+=['-i','aud/music.mp3']
fl.append(f"[{n}:a]aresample=48000,aformat=channel_layouts=mono,atrim=0:{END},volume=-25dB,afade=t=out:st={END-0.8}:d=0.8[m]")
fl.append(''.join(f'[a{k}]' for k in range(n))+f"[m]amix=inputs={n+1}:normalize=0:duration=longest,atrim=0:{END},loudnorm=I=-14:TP=-1.5:LRA=9[out]")
args+=['-filter_complex',';'.join(fl),'-map','[out]','-ar','48000','-ac','2','sound-full.wav']
subprocess.run(args,check=True); print(n,'events')
