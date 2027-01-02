"""Voice takes -> voice.wav + timeline.json. python3 build_tl.py <takes dir> [take per line, comma separated]"""
import json, subprocess, sys, re, os
V=sys.argv[1]; D=json.load(open(os.path.join(os.path.dirname(V),'lines.json'))); L=D['lines']; TP=D['tempo']; Wd=json.load(open(V+'/words-fixed.json'))
TAKE=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else [0]*len(L)
GAP={int(k):v for k,v in D['gap'].items()}
N=int(sys.argv[3]) if len(sys.argv)>3 else len(L); L=L[:N]; t=.06; words=[]; parts=[]; lines=[]
def dur(f): return float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout)
for i,(who,emo,text) in enumerate(L):
    f=f't{TAKE[i]}_{i:02d}.mp3'; ws=Wd[f]; src=text.split()
    if len(ws)!=len(src): print('word count differs',i,len(src),len(ws),' '.join(w[0] for w in ws))
    if len(ws)!=len(src): ws=[[src[j], *(lambda k:(ws[int(k)][1], ws[min(len(ws)-1,int(k))][2]))(j*len(ws)/len(src))] for j in range(len(src))]
    a=max(0,ws[0][1]-.06); b=min(dur(f'{V}/{f}'),ws[-1][2]+.08); out=f'/tmp/seg{i:02d}.wav'
    tp=TP[who]
    # squeeze dead air longer than 0.32 s inside a line
    keep=[]; s=a; cut=0; new=[]
    for j,w in enumerate(ws):
        new.append([src[j],w[1]-a-cut,w[2]-a-cut])
        if j+1<len(ws) and ws[j+1][1]-w[2]>.34: g=ws[j+1][1]-w[2]-.26; keep.append((s,w[2]+.13)); s=w[2]+.13+g; cut+=g
    keep.append((s,b))
    fl=';'.join(f'[0]atrim={x:.3f}:{y:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.008,areverse,afade=t=in:d=0.05,areverse[p{k}]' for k,(x,y) in enumerate(keep))+';'+''.join(f'[p{k}]' for k in range(len(keep)))+f'concat=n={len(keep)}:v=0:a=1,atempo={tp},loudnorm=I=-17:TP=-2[o]'
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'{V}/{f}','-filter_complex',fl,'-map','[o]','-ar','48000','-ac','1',out],check=True)
    t+=GAP.get(i,.12) if i else 0; parts.append((t,out)); lines.append({'t0':round(t if i else 0,3)})
    words+=[[w,round(t+x/tp,3),round(t+y/tp,3),who,i] for w,x,y in new]; t+=dur(out)
END=round(t+(1.75 if N>=len(D['lines']) else .75),3); json.dump({'words':words,'lines':lines,'end':END},open('timeline.json','w'))
inp=sum([['-i',p] for _,p in parts],[]); fl=''.join(f'[{j}]adelay={int(s*1000)}[a{j}];' for j,(s,_) in enumerate(parts))+''.join(f'[a{j}]' for j in range(len(parts)))+f'amix=inputs={len(parts)}:normalize=0,apad=whole_dur={END}[o]'
subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',fl,'-map','[o]','-ar','48000','voice.wav'],check=True); print('end',END,[x['t0'] for x in lines])
