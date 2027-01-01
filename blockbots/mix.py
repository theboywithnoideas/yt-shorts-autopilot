"""voice.wav + recorded CC0 sounds + music -> mix.wav"""
import json,re,subprocess
T=json.load(open('timeline.json')); W=T['words']; L=[x['t0'] for x in T['lines']]; E=T['end']
def wd(l,r,n=0): return [w for w in W if w[4]==l and re.search(r,w[0],re.I)][n][1]
a1,a2,a3=wd(3,'twice'),wd(3,'every',1),wd(3,'flashes'); wv=wd(5,'wave',1); off=wd(6,'^off'); wo=wd(2,'without'); lo=wd(6,'lights')
low='asetrate=48000*0.55,aresample=48000'
ev=[(0,'thunder-01',-3,''),(.05,'air-01',-13,low),(1.0,'splash-07',-12,low),(wo+.42,'switch-02',-6,low),(wo+.45,'air-02',-9,low),(wo+.9,'rock-falling-01',-14,''),
 (a1-.22,'metal-latch',-4,''),(a1+.16,'metal-latch',-3,''),(a3-.05,'switch-02',-7,''),(a3+.38,'switch-02',-7,''),(L[2]+.3,'splash-01-2',-10,''),(L[4]-.05,'thunder-01',-9,low),
 (L[5]-.1,'plop-01',-7,''),(wv-.28,'swish-3',-9,''),(L[6]-.1,'plop-01',-7,''),(wd(6,'costs')-.05,'coins-handful',-9,''),(off+.04,'metal-click',-1,''),(off+.06,'metal-heavy-000',-9,''),(off+.1,'thunder-01',-5,low)]
ev+=[(L[1]+i*.209+.05,'concrete-000' if i%2 else 'concrete-002',-10,'') for i in range(7)]
bot=f'highpass=f=170,aecho=0.9:0.6:11|17:0.34|0.2,acrusher=bits=9:mix=0.18,volume=5dB'
inp=['-i','voice.wav','-stream_loop','-1','-i','audio/water-02.wav','-stream_loop','-1','-i','audio/water-03.wav','-i','audio/game-over-3.mp3']
c=L[5]-.1; st='aformat=sample_rates=48000:channel_layouts=stereo'
f=[f"[0]{st},asplit[a][b]",f"[a]volume=0:enable='gte(t,{c})'[na]",f"[b]volume=0:enable='lt(t,{c})',{bot}[ro]",'[na][ro]amix=inputs=2:normalize=0,asplit[v][sc]',
 f"[1]{st},volume=-5dB[w1]",f"[2]{st},{low},volume=-3dB[w2]",f"[3]{st},volume=-9dB,afade=t=in:d=0.4[mu]",'[mu][w1][w2]amix=inputs=3:normalize=0[bed]','[bed][sc]sidechaincompress=threshold=0.03:ratio=4:attack=15:release=250[bd]']
for j,(t,n,g,fx) in enumerate(ev,4): inp+=['-i',f'audio/{n}.wav']; ms=int(max(0,t)*1000); f.append(f"[{j}]{st},{fx+',' if fx else ''}volume={g-2}dB,adelay={ms}|{ms}[e{j}]")
f.append('[v][bd]'+''.join(f'[e{j}]' for j in range(4,len(ev)+4))+f'amix=inputs={len(ev)+2}:normalize=0,afade=t=out:st={E-.35}:d=0.35,loudnorm=I=-14:TP=-1.5:LRA=11[o]')
subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(f),'-map','[o]','-ar','48000','-t',str(E),'mix.wav'],check=True)
