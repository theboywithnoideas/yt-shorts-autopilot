"""voice.wav + ichi's own four sounds, no music -> mix.wav. python3 mix_ichi.py <folder with the mp3s>"""
import json, re, subprocess, sys
SL,BO,WH,GL,KN,PO,TH,BG=[f'{sys.argv[1]}/{n}.mp3' for n in ('slap','vine-boom','whoosh','glass-break','window-knock','pop','thud','boing-made')]; T=json.load(open('timeline.json')); W=T['words']; E=T['end']; L=[x['t0'] for x in T['lines']]
def wd(l,r): return [w for w in W if w[4]==l and re.search(r,w[0],re.I)][0][1]
def endof(i): return max(w[2] for w in W if w[4]==i)
# file: (skip to, seconds kept, delay from the cut to the loud part)
CUT={SL:(.13,.5,.02),BO:(.07,1.2,.005),WH:(.2,.75,.2),GL:(.32,.9,.015),KN:(.82,.65,.02),PO:(.03,.25,.02),TH:(0,.32,.05),BG:(.02,.48,.01)}
ev=[]
def add(t,f,g,rate=1): ev.append((t,f,g,rate))      # t = moment of impact
go=wd(3,'anyway')+.1; hit=endof(9)+.62; hug=wd(14,'hugged')+.24
add(.2,WH,-3); add(L[1]-.03,GL,-5); add(wd(1,'vase'),BO,-9); add(go+.12,WH,-9,1.25); add(go+1.5,WH,-2,1.1)
add(L[5]-.3,BO,-4); add(L[9]-.7,WH,-9,.85)
add(hit-.06,WH,-2,1.15); add(hit,SL,-1); add(wd(11,'dad'),BO,-7)
add(hug,GL,2); add(L[15]-.3,WH,-4); add(endof(16)+.06,BO,-4); add(E-.3,WH,-2)
add(endof(6)+.328,KN,-2)                                            # three taps on the plane window
aw=wd(3,'anyway'); add(aw+.62,BG,-3); add(aw+.97,BG,-3,1.25)         # slipper looks left, looks right
tr=endof(12)+.2; add(tr+.22,PO,-3); add(tr+.8,PO,-3,1.2)             # red circles
add(L[15]-.12,TH,-9,1.3); add(L[17]-.2,TH,0)                         # Mom's catch, the landing
inp=['-i','voice.wav']; f=['[0]loudnorm=I=-15:TP=-2,aresample=48000,aformat=channel_layouts=stereo[v]']
for j,(t,n,g,r) in enumerate(ev,1):
    a,d,on=CUT[n]; ms=int(max(0,t-on/r)*1000); inp+=['-ss',str(a),'-t',str(d),'-i',n]
    f.append(f'[{j}]aresample=48000,asetrate={int(48000*r)},aresample=48000,aformat=channel_layouts=stereo,loudnorm=I=-14:TP=-1.5,aresample=48000,afade=t=in:d=0.004,afade=t=out:st={d/r-.15:.3f}:d=0.15,volume={g}dB,adelay={ms}|{ms}[e{j}]')
f.append('[v]'+''.join(f'[e{j}]' for j in range(1,len(ev)+1))+f'amix=inputs={len(ev)+1}:normalize=0,apad=whole_dur={E},atrim=0:{E},alimiter=limit=0.84:level=0[o]')
subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(f),'-map','[o]','-ar','48000','-t',str(E),'mix.wav'],check=True)
for e in ev: print(round(e[0],2),e[1].split('/')[-1],e[2])
