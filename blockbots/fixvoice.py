"""rebuild voice.wav on the existing timeline, letting every phrase ring out 80 ms more (overlapped into the pause, so picture timing stays)"""
import json,subprocess
V='takes-v2';W=json.load(open(V+'/words-fixed.json'));D=json.load(open('lines-v2.json'));T=json.load(open('timeline.json'))
P=[2,1,1,0,2,2,2,2,0,0,0,0,0,0,1,1,0];TAIL=.08;inp=[];fl=[]
for i,k in enumerate(P):
    who=D['lines'][i][0];tp=D['tempo'][who];f=f'{V}/t{k}_{i:02d}.mp3';ws=W[f.split('/')[1]]
    a0=max(0,ws[0][1]-.06);a=max(0,a0-.04);s=a;pos=0;keep=[]
    for p,q in zip(ws,ws[1:]):
        if q[1]-p[2]>.24: y=p[2]+.1;keep.append((s,y+TAIL,pos));pos+=y-s;s=q[1]-.1
    keep.append((s,ws[-1][2]+.12+TAIL,pos))
    g=';'.join(f'[0]atrim={x:.3f}:{y:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.005,areverse,afade=t=in:d=0.04,areverse,adelay={o*1000:.0f}:all=1[p{j}]' for j,(x,y,o) in enumerate(keep))+';'+''.join(f'[p{j}]' for j in range(len(keep)))+f'amix=inputs={len(keep)}:normalize=0:duration=longest,atempo={tp},loudnorm=I=-17:TP=-2[o]'
    out=f'/tmp/fx{i:02d}.wav';subprocess.run(['ffmpeg','-v','error','-y','-i',f,'-filter_complex',g,'-map','[o]','-ar','48000','-ac','1',out],check=True)
    st=(T['lines'][i]['t0'] if i else .06)-(a0-a)/tp;inp+=['-i',out];fl.append(f'[{i}]adelay={st*1000:.0f}[a{i}]')
n=len(P);subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(fl)+';'+''.join(f'[a{i}]' for i in range(n))+f'amix=inputs={n}:normalize=0,apad=whole_dur={T["end"]}[o]','-map','[o]','-ar','48000','voice.wav'],check=True)
