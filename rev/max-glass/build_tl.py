import json, subprocess
FF='/tmp/claude-0/re/src/bajan/node_modules/ffmpeg-static/ffmpeg'; V='/tmp/claude-0/voice2/'
W=json.load(open(V+'words.json'))
pick=['t1_00','t0_01','t1_02','t0_03','t1_04','t0_05']
kinds=["hook","pour","torch","melt","cool","reveal"]
titles=[("SAND → GLASS?","#ffd23a",0.15),("SILICA","#ffffff",0.6),("1,700 °C","#ffffff",None),("MELTING","#ff8a1f",0.5),("SLOW COOLING","#ffffff",0.3),("REAL","#3be36a",None)]
t=0.1; shots=[]; words=[]; parts=[]
for i,p in enumerate(pick):
    ws=W[p+'.mp3']; a=max(0,ws[0][1]-0.04); b=ws[-1][2]+0.15
    subprocess.run([FF,'-v','error','-y','-ss',str(a),'-to',str(b),'-i',V+p+'.mp3','-af','atempo=1.0','-ar','48000','-ac','1',f'aud/v{i}.wav'],check=True)
    parts.append((t,f'aud/v{i}.wav'))
    K=1.0
    for w,s,e in ws: words.append([w.strip('.,'),round(t+(s-a)/K,3),round(t+(e-a)/K,3)])
    t0=0 if i==0 else round(t-0.05,3); d=(b-a)/K
    ta=titles[i][2]
    if ta is None: # title lands on the keyword
        key='1700' if i==2 else 'real'
        ta=next((s-a)/K for w,s,e in ws if key in w.lower())+t-t0
    shots.append(dict(kind=kinds[i],t0=t0,t1=round(t+d,3),title=titles[i][0],titleColor=titles[i][1],titleAt=round(ta,3)))
    t+=d+0.06
shots[-1]['t1']=round(t+0.5,3)
for a,b in zip(shots,shots[1:]): a['t1']=b['t0']
json.dump(dict(shots=shots,words=words,parts=parts,end=shots[-1]['t1']),open('src/timeline.json','w'),indent=0)
print(shots[-1]['t1']); [print(s['kind'],s['t0'],s['t1'],s['titleAt']) for s in shots]
