import json, subprocess, re
D='/tmp/work/dream/'; V=D+'vo/'
L=json.load(open('/home/user/yt-shorts-autopilot/dream/lines.json'))['lines']; Wd=json.load(open(V+'words.json'))
TAKE={i:1 for i in range(16)}; TAKE[10]=0; TAKE[5]=1
TEMPO={'lucid':1.12,'max':1.0,'leo':1.0,'bruno':1.0}
GAP={4:0.45,7:0.45,10:0.4,12:0.35,13:0.3,14:0.5,15:0.2}
SHOT=['hook','clock','windows','tower','bakery','bruno','breadStreet','leoBed','leoHere','maxSad','towerDoor','lucid','pillFlick','maxBed','morning','reveal']
t=0.35; words=[]; parts=[]; shots=[]
for i,(who,emo,text) in enumerate(L):
    f=f't{TAKE[i]}_{i:02d}.mp3'; ws=Wd[f]; a=max(0,ws[0][1]-0.06); b=ws[-1][2]+0.14; tp=TEMPO[who]
    out=D+f'seg{i:02d}.wav'
    subprocess.run(['ffmpeg','-v','error','-y','-ss',str(a),'-to',str(b),'-i',V+f,'-af',f'atempo={tp},afade=t=in:d=0.02,areverse,afade=t=in:d=0.04,areverse','-ar','48000','-ac','1',out],check=True)
    dur=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',out],capture_output=True,text=True).stdout)
    t+=GAP.get(i,0.14) if i else 0
    parts.append((t,out))
    for w in ws: words.append([w[0], round(t+(w[1]-a)/tp,3), round(t+(w[2]-a)/tp,3), who])
    s0=t; t+=dur
    shots.append({'kind':SHOT[i],'t0':round(s0,3),'t1':round(t,3),'line':i})
END=t+0.9
# extend each shot to the next shot's start, first starts at 0
for j,s in enumerate(shots): s['t1']=shots[j+1]['t0'] if j+1<len(shots) else round(END,3)
shots[0]['t0']=0
# split lucid at "Forty"
li=[s for s in shots if s['kind']=='lucid'][0]; fw=[w for w in words if w[3]=='lucid' and w[0].lower().startswith('forty')][0]
k=shots.index(li); shots[k:k+1]=[dict(li,kind='lucid1',t1=round(fw[1]-0.05,3)),dict(li,kind='lucid2',t0=round(fw[1]-0.05,3))]
TITLES={'clock':('1 DREAM A YEAR',0.3),'windows':('BLANK PILL',None),'bakery':('UNLIMITED BREAD',None)}
for s in shots:
    if s['kind'] in TITLES: s['title']=TITLES[s['kind']][0]
    if s['kind']=='windows':
        bw=[w for w in words if w[1]>=s['t0'] and w[0].lower().startswith('blank')]; s['titleAt']=round(bw[0][1]-s['t0'],2) if bw else 1
    if s['kind']=='bakery':
        bw=[w for w in words if w[1]>=s['t0'] and w[0].lower().startswith('unlimited')]; s['titleAt']=round(bw[0][1]-s['t0'],2) if bw else 1
json.dump({'shots':shots,'words':words,'end':round(END,3)},open(D+'timeline.json','w'),indent=0)
# voice track
inputs=[];fl=[]
for j,(st,p) in enumerate(parts): inputs+=['-i',p]; fl.append(f'[{j}]adelay={int(st*1000)}|{int(st*1000)}[a{j}]')
fl.append(''.join(f'[a{j}]' for j in range(len(parts)))+f'amix=inputs={len(parts)}:normalize=0,apad=whole_dur={END}[o]')
subprocess.run(['ffmpeg','-v','error','-y',*inputs,'-filter_complex',';'.join(fl),'-map','[o]','-ar','48000',D+'voice.wav'],check=True)
print('END',round(END,2)); [print(s['kind'],s['t0'],s['t1']) for s in shots]
