"""Voice takes -> voice.wav + timeline.json. python3 build_tl.py <takes dir> [take per line, comma separated]"""
import json, subprocess, sys, re
import numpy as np
def env(f): x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32); return 20*np.log10(np.sqrt((x[:len(x)//160*160].reshape(-1,160)**2).mean(1))+1e-7)
V=sys.argv[1]; D=json.load(open('lines.json')); L=D['lines']; TP=D['tempo']; Wd=json.load(open(V+'/words.json'))
TAKE=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else [0]*len(L)
GAP={int(k):v for k,v in D['gap'].items()}
N=int(sys.argv[3]) if len(sys.argv)>3 else len(L); L=L[:N]; t=.06; words=[]; parts=[]; lines=[]
def dur(f): return float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout)
for i,(who,emo,text) in enumerate(L):
    f=f't{TAKE[i]}_{i:02d}.mp3'; ws=Wd[f]; src=text.split()
    if len(ws)!=len(src): print('word count differs',i,len(src),len(ws),' '.join(w[0] for w in ws))
    if len(ws)!=len(src): ws=[[src[j], *(lambda k:(ws[int(k)][1], ws[min(len(ws)-1,int(k))][2]))(j*len(ws)/len(src))] for j in range(len(src))]
    # trim by measured loudness, never by the transcriber's word ends (those come 0.1-0.35 s early and clip words)
    e=env(f'{V}/{f}'); pk=np.percentile(e,95); loud=e>pk-42; on=np.where(loud)[0]
    a=max(0,on[0]/100-.03); se=(on[-1]+1)/100; b=min(len(e)/100,se+.07); out=f'/tmp/seg{i:02d}.wav'; tp=TP[who]
    ws=[list(w) for w in ws]; ws[-1][2]=max(ws[-1][2],se-.04)
    keep=[]; s=a; cut=0; new=[]
    for j,w in enumerate(ws):
        q=ws[j+1] if j+1<len(ws) else None; c=0
        if q and q[1]-w[2]>.2:   # longest truly silent stretch between the two words
            lo,hi=int(w[2]*100)-5,int(q[1]*100)+25; best=(0,0); r0=None
            for k in range(max(0,lo),min(len(e),hi)+1):
                if k<min(len(e),hi) and not loud[k]: r0=k if r0 is None else r0
                elif r0 is not None: best=max(best,(k-r0,r0)); r0=None
            if best[0]>0: w[2]=max(w[2],min(best[1]/100,q[1]))
            if best[0]>=30: x0=best[1]/100+.11; x1=(best[1]+best[0])/100-.09; c=x1-x0
        new.append([src[j],w[1]-a-cut,w[2]-a-cut])
        if c>0: keep.append((s,x0)); s=x1; cut+=c
    keep.append((s,b))
    fl=';'.join(f'[0]atrim={x:.3f}:{y:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.012,areverse,afade=t=in:d=0.03,areverse[p{k}]' for k,(x,y) in enumerate(keep))+';'+''.join(f'[p{k}]' for k in range(len(keep)))+f'concat=n={len(keep)}:v=0:a=1,atempo={tp},loudnorm=I=-17:TP=-2[o]'
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'{V}/{f}','-filter_complex',fl,'-map','[o]','-ar','48000','-ac','1',out],check=True)
    t+=GAP.get(i,.05) if i else 0; parts.append((t,out)); lines.append({'t0':round(t if i else 0,3)})
    words+=[[w,round(t+x/tp,3),round(t+y/tp,3),who,i] for w,x,y in new]; t+=dur(out)
END=round(t+D.get('tail',.75),3); json.dump({'words':words,'lines':lines,'end':END},open('timeline.json','w'))
inp=sum([['-i',p] for _,p in parts],[]); fl=''.join(f'[{j}]adelay={int(s*1000)}[a{j}];' for j,(s,_) in enumerate(parts))+''.join(f'[a{j}]' for j in range(len(parts)))+f'amix=inputs={len(parts)}:normalize=0,apad=whole_dur={END}[o]'
subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',fl,'-map','[o]','-ar','48000','voice.wav'],check=True); print('end',END,[x['t0'] for x in lines])
