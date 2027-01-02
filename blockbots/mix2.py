"""voice.wav + recorded CC0 sounds + music -> mix.wav"""
import json,re,subprocess,sys
NOMUSIC='nomusic' in sys.argv
T=json.load(open('timeline.json')); W=T['words']; L=[x['t0'] for x in T['lines']]; E=T['end']
def wd(l,r,n=0): return [w for w in W if w[4]==l and re.search(r,w[0],re.I)][n][1]
a1,a2,a3=wd(3,'twice'),wd(3,'every',1),wd(3,'flashes'); wv=wd(5,'wave',1); off=wd(6,'^off'); wo=wd(2,'without'); lo=wd(6,'lights')
low='asetrate=48000*0.55,aresample=48000'
ev=[(0,'thunder-01',-4,''),(.05,'air-01',-13,low),(1.0,'splash-07',-12,low),(wo+.42,'switch-02',-6,low),(wo+.45,'air-02',-9,low),(wo+.9,'rock-falling-01',-14,''),
 (a1-.22,'metal-latch',-4,''),(a1+.16,'metal-latch',-3,''),(a3-.05,'switch-02',-7,''),(a3+.38,'switch-02',-7,''),(L[2]+.3,'splash-01-2',-10,''),(L[4]-.05,'thunder-01',-9,low),
 (L[5]-.1,'plop-01',-7,''),(wv-.28,'swish-3',-9,''),(L[6]-.1,'plop-01',-7,''),(wd(6,'costs')-.05,'coins-handful',-9,''),(off+.04,'metal-click',-1,''),(off+.06,'metal-heavy-000',-9,''),(off+.1,'thunder-01',-5,low)]
gb=wd(10,'breaks'); dead=wd(10,'dead'); ey=wd(11,'eyes'); f1,f2=wd(12,'flash'),wd(12,'flash',1); bt=wd(12,'dad'); st=wd(14,'stay')+.42; cn=wd(15,'nothing'); g1,g2=wd(16,'flash'),wd(16,'flash',1)
ev+=[(L[7]-.1,'plop-01',-7,''),(wd(7,'two')-.1,'swish-3',-12,''),(wd(7,'^eyes')-.02,'switch-02',-6,''),(L[8]-.1,'plop-01',-7,''),(wd(8,'daughter')-.1,'swish-3',-9,''),(wd(8,'bye')+.1,'air-02',-8,''),
 (L[9]-.35,'plop-01',-10,low),(gb-.1,'thunder-01',-1,low),(gb+.02,'glass',-2,''),(gb+.1,'rock-falling-01',-7,''),(gb+.05,'splash-07',-5,low),(dead-.05,'switch-02',-4,low),(ey-.02,'switch-02',-3,''),(f1-.03,'metal-latch',-4,''),(f2-.03,'metal-latch',-3,''),
 (bt+.2,'splash-01-2',-6,low),(wd(13,'saved'),'splash-01-2',-11,''),(st-.6,'air-02',-5,low),(st-.3,'thunder-01',0,low),(st-.25,'splash-07',-2,low),(st,'bubbles-02',-4,''),(g1-.03,'switch-02',-9,low),(g2+.03,'switch-02',-8,low)]
ev+=[(L[9]-.38,'metal-heavy-000',-6,low),(L[9]-.38,'thunder-01',-6,low)]
ev+=[(wd(8,'bye')-.05+i*.15,'concrete-000' if i%2 else 'concrete-002',-9,'') for i in range(4)]
ev+=[(L[1]+i*.209+.05,'concrete-000' if i%2 else 'concrete-002',-10,'') for i in range(7)]
vx='highpass=f=85,equalizer=f=280:t=q:w=1:g=-2,equalizer=f=3200:t=q:w=1:g=3.5,equalizer=f=7500:t=q:w=1:g=1.5,acompressor=threshold=-22dB:ratio=3.5:attack=4:release=90:makeup=5dB,alimiter=limit=0.8'
inp=['-i','voice.wav','-stream_loop','-1','-i','audio/water-02.wav','-stream_loop','-1','-i','audio/water-03.wav','-i','audio/game-over-3.mp3']
c=L[5]-.1; fm='aformat=sample_rates=48000:channel_layouts=stereo'
# Grok: lower pitch and throat, more chest, a short dark room behind him
gk=L[9]-.1
f=[f"[0]asplit[g0][g1];[g0]volume='lt(t,{gk})':eval=frame,{fm},{vx}[va];[g1]volume='gte(t,{gk})':eval=frame,rubberband=pitch=0.84:pitchq=quality:formant=shifted,{fm},highpass=f=55,equalizer=f=150:t=q:w=1:g=4,equalizer=f=420:t=q:w=1:g=-2,equalizer=f=3000:t=q:w=1:g=6,equalizer=f=6500:t=q:w=1:g=3,acompressor=threshold=-22dB:ratio=3.5:attack=4:release=110:makeup=5dB,alimiter=limit=0.8,asplit[gd][gw];[gw]aecho=0.8:0.7:47|83|131:0.35|0.25|0.16,lowpass=f=2600,volume=-13dB[gr];[va][gd][gr]amix=inputs=3:normalize=0:duration=first,asplit[v][sc]",
 f"[1]{fm},volume=-13dB[w1]",f"[2]{fm},{low},volume='if(gt(t,{L[15]-.4}),0.12,0.3)':eval=frame[w2]",f"[3]{fm},volume={-90 if NOMUSIC else -15}dB,afade=t=in:d=0.4,volume='if(between(t,{L[9]-.3},{L[11]-.2}),0.12,1)*if(between(t,{st-.3},{L[15]-.5}),0.15,1)':eval=frame[mu]",'[mu][w1][w2]amix=inputs=3:normalize=0[bed]','[bed][sc]sidechaincompress=threshold=0.02:ratio=6:attack=15:release=250[bd]']
for j,(t,n,g,fx) in enumerate(ev,4): inp+=['-i',f'audio/{n}.wav']; ms=int(max(0,t)*1000); f.append(f"[{j}]{fm},{fx+',' if fx else ''}volume={g-7}dB,adelay={ms}|{ms}[e{j}]")
f.append('[v][bd]'+''.join(f'[e{j}]' for j in range(4,len(ev)+4))+f'amix=inputs={len(ev)+2}:normalize=0,afade=t=out:st={E-.35}:d=0.35,loudnorm=I=-14:TP=-1.5:LRA=7[o]')
subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(f),'-map','[o]','-ar','48000','-t',str(E),'mix-nomusic.wav' if NOMUSIC else 'mix2.wav'],check=True)
