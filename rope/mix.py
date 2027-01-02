"""voice.wav + recorded CC0 water/wood sounds -> mix.wav. No music, no made-up effects."""
import json,re,subprocess
T=json.load(open('timeline.json'));W=T['words'];L=[x['t0'] for x in T['lines']];E=T['end']
wd=lambda l,r,n=0:[w for w in W if w[3]==l and re.search(r,w[0],re.I)][n][1]
END=L[2]-.05;PER=1.9;off=(wd(0,'moved')-.25)%PER;row=wd(5,"you've")-.12;ny=[wd(3,'message')-.12,wd(3,'five')-.10]
low='asetrate=48000*0.6,aresample=48000';ev=[(0,'air-02',-15,low)]
for k in range(-1,8):
    c=off+k*PER
    if 0<=c+.02<END-.5: ev.append((c+.02,'splash-07' if k%2 else 'splash-01-2',-17,low))
ev+=[(wd(1,'rope')-.02,'concrete-002',-7,low)]
ev+=[(y+.02,'punch-heavy-000',-12,low) for y in ny]+[(wd(5,'lazy')+.1,'swish-3',-14,low),(wd(2,'you')+.16,'concrete-000',-9,low),(wd(5,'tied')-.02,'concrete-002',-8,low)]
if len(L)>10:
    U=L[9]-.22;it=wd(9,'it');rw=wd(10,'row');TG=L[10]-.12
    ev+=[(wd(6,'more')+.05+i*.13,'concrete-000',-17,low) for i in range(4)]+[(L[7]+k*.62,'splash-01-2',-21,low) for k in range(3)]
    ev+=[(L[8]+.86,'concrete-002',-8,low),(it+.05,'swish-3',-15,low),(it+.40,'splash-01-2',-13,low),(rw,'concrete-002',-10,low)]
    ev+=[(TG+.0+k*1.15,'splash-07',-13,low) for k in range(3)]
else: U=1e9
S6=L[6] if len(L)>6 else E
k=0
while row+.12+k*1.5<S6-.6: ev.append((row+.14+k*1.5,'splash-01-2',-20,low));k+=1
fm='aformat=sample_rates=48000:channel_layouts=stereo';vx='highpass=f=75,equalizer=f=260:t=q:w=1:g=-1.5,equalizer=f=3200:t=q:w=1:g=2.5,acompressor=threshold=-22dB:ratio=3:attack=5:release=110:makeup=4dB,alimiter=limit=0.85'
inp=['-i','voice.wav','-stream_loop','-1','-i','audio/water-02.wav','-stream_loop','-1','-i','audio/water-03.wav']
env=f"if(lt(t,{END}),1,if(lt(t,{row}),0,if(lt(t,{S6}),0.5,if(lt(t,{U}),0,1.25))))"
f=[f'[0]{fm},{vx}[v]',f"[1]{fm},{low},volume=-17dB,volume='{env}':eval=frame[w1]",f"[2]{fm},{low},volume=-19dB,volume='{env}':eval=frame[w2]"]
for j,(t,n,g,fx) in enumerate(ev,3):
    inp+=['-i',f'audio/{n}.wav'];ms=int(max(0,t)*1000);f.append(f'[{j}]{fm},{fx},volume={g}dB,adelay={ms}|{ms}[e{j}]')
n=len(ev);f.append('[v][w1][w2]'+''.join(f'[e{j}]' for j in range(3,n+3))+f'amix=inputs={n+3}:normalize=0,afade=t=out:st={E-.4}:d=0.4,loudnorm=I=-14:TP=-1.5:LRA=9,volume=-1.5dB,aresample=48000,alimiter=limit=0.75:level=false[o]')
subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(f),'-map','[o]','-ar','48000','-t',str(E),'mix.wav'],check=True)
