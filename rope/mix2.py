"""python3 mix2.py fog|wind|climb : voice + recorded CC0 water, air, stone and wood sounds. No music."""
import json,re,subprocess,sys
ep=sys.argv[1];T=json.load(open(ep+'/timeline.json'));W=T['words'];L=[x['t0'] for x in T['lines']];E=T['end']
wd=lambda l,r,n=0:[w for w in W if w[3]==l and re.search(r,w[0],re.I)][n][1]
low='asetrate=48000*0.6,aresample=48000';deep='asetrate=48000*0.42,aresample=48000';ev=[];Q=L[2]-.06
hit=lambda t,g=-9:ev.append((t,'concrete-002',g,low));air=lambda t,g=-9,f=deep:ev.append((t,'air-02',g,f));air1=lambda t,g=-9,f=deep:ev.append((t,'air-01',g,f));spl=lambda t,g=-17,f=low:ev.append((t,'splash-01-2',g,f))
air(0,-14)
if ep=='fog':
    B=L[8]-.14;G=L[9]-.14
    for k in range(4):
        if k*2.0+.05<L[1]-.3: spl(k*2.0+.05)
    air(wd(1,'watch')-.2,-10);hit(Q+.05,-12);[hit(wd(3,'nothing',n),-7) for n in(0,1)];hit(wd(3,'stop'),-7);air(wd(4,'^you')-.3,-14)
    for k in range(7):
        t=L[5]+.1+k*.62
        if t<wd(5,'quit')-.2: spl(t,-22)
    hit(wd(5,'quit'),-7);air(wd(5,'within')-.1,-13)
    for k in range(5): spl(L[6]+.1+k*.55,-22)
    air(wd(6,'fog')-.3,-13);spl(wd(7,'made')-.05,-13)
    for k in range(4): spl(G+k*1.5,-15)
    bed=[('water-02',-17),('water-03',-19)]
elif ep=='wind':
    B=L[9]-.14;air1(wd(0,'breath')-.15,-3);air(wd(0,'candle'),-6);air(L[1]-.1,-8);air1(wd(1,'watch')-.1,-1);air(wd(1,'watch')+.15,-3)
    air(wd(2,'you')+.02,-9)
    for t in(wd(3,'test')-.3,wd(3,'^day')-.3,wd(3,'laughs')-.3): air(t,-9,low)
    air1(wd(3,'^out')-.25,-4);air(L[4],-10);hit(wd(4,'^isn'),-9);hit(wd(6,'missed'),-9)
    for i in range(6): ev.append((wd(6,'^hit')-.1+i*.1,'concrete-000',-19,low))
    air(L[7],-8)
    for n in range(3): ev.append((wd(8,'^one',n)+.28,'metal-latch' if 0 else 'punch-heavy-000',-13,low));air(wd(8,'^one',n)+.25,-12)
    air1(wd(9,'blow')-.1,-1);air(wd(9,'blow')+.1,-3);hit(wd(9,'blow'),-10)
    bed=[('water-02',-20),('water-03',-22)]
else:
    B=L[7]-.14;brk=wd(1,'watch')+.18;ev+=[(wd(1,'slipping'),'rock-falling-01',-17,''),(brk,'rock-falling-01',-6,''),(brk,'concrete-002',-5,low)];air1(brk,-7);hit(Q+.05,-12)
    for w in('bed','phone','tomorrow'): hit(wd(3,w),-7)
    hit(wd(4,'pull'),-7);hit(wd(5,'shrink'),-10)
    for k in range(9):
        t=wd(5,'^they')+.05+k*.349
        if t<L[6]-.3: ev.append((t,'concrete-000',-20,low))
    air(wd(6,'^it')-.1,-11);r=wd(7,'reach');air(r-.1,-9,low);ev.append((r+.36,'punch-heavy-000',-9,low));ev.append((r+.4,'rock-falling-01',-22,''));hit(wd(8,'hold'),-9);air(wd(8,'hold')+.2,-10)
    bed=[('water-02',-22),('water-03',-22)]
fm='aformat=sample_rates=48000:channel_layouts=stereo';vx='highpass=f=75,equalizer=f=260:t=q:w=1:g=-1.5,equalizer=f=3200:t=q:w=1:g=2.5,acompressor=threshold=-22dB:ratio=3:attack=5:release=110:makeup=4dB,alimiter=limit=0.85'
mid=(f"if(between(t,{L[5]-.1},{B}),.45,0)" if ep=='fog' else '0');env=f"if(lt(t,{Q}),1,if(lt(t,{B}),{mid},1.2))"
inp=['-i',ep+'/voice.wav']+sum([['-stream_loop','-1','-i',f'audio/{n}.wav'] for n,_ in bed],[])
f=[f'[0]{fm},{vx}[v]']+[f"[{i+1}]{fm},{low},volume={g}dB,volume='{env}':eval=frame[w{i}]" for i,(_,g) in enumerate(bed)]
ev=[e for e in ev if e[0]<E-.2]
for j,(t,n,g,fx) in enumerate(ev,3): inp+=['-i',f'audio/{n}.wav'];ms=int(max(0,t)*1000);f.append(f"[{j}]{fm},{fx+',' if fx else ''}volume={g}dB,adelay={ms}|{ms}[e{j}]")
n=len(ev);f.append('[v][w0][w1]'+''.join(f'[e{j}]' for j in range(3,n+3))+f'amix=inputs={n+3}:normalize=0,afade=t=out:st={E-.5}:d=0.5,loudnorm=I=-14:TP=-1.5:LRA=9,volume=-1dB,aresample=48000,alimiter=limit=0.79:level=false[o]')
subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(f),'-map','[o]','-ar','48000','-t',str(E),ep+'/mix.wav'],check=True);print(ep,n,'sounds')
