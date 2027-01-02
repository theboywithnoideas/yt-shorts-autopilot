"""words.json -> words-fixed.json: snap phrases (split at punctuation) to the real sound. python3 autofix.py <takes dir> <lines json>"""
import json,re,subprocess,sys,numpy as np
V=sys.argv[1];L=json.load(open(sys.argv[2]))['lines'];W=json.load(open(V+'/words.json'));o={}
for f,ws in W.items():
    i=int(f[3:5]);src=L[i][2].split()
    if len(ws)!=len(src): print('skip',f,' '.join(w[0] for w in ws)); continue
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{V}/{f}','-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32);h=160
    e=20*np.log10(np.sqrt((x[:len(x)//h*h].reshape(-1,h)**2).mean(1))+1e-7);on=np.where(e>np.percentile(e,95)-32)[0]
    gaps=sorted([(b-a,a,b) for a,b in zip(on,on[1:]) if b-a>4],reverse=True);ph=[];n=0
    for j,w in enumerate(src):
        if re.search(r'[.,?!]$',w): ph.append((n,j+1));n=j+1
    cuts=[c for c in gaps]; use=[]
    # each phrase break takes the widest gap near whisper's own break
    for (a,b),(c,d) in zip(ph,ph[1:]):
        t=(ws[b-1][2]+ws[c][1])*50;cand=[g for g in gaps if abs((g[1]+g[2])/2-t)<55 and g not in use]
        use.append(max(cand,key=lambda g:g[0]-abs((g[1]+g[2])/2-t)*.25) if cand else None)
    r=[];edges=[on[0]]
    for g in use: edges+= [g[1]+1,g[2]] if g else [None,None]
    edges.append(on[-1]+1);k=0
    while k<len(ph):
        m=k
        while m<len(ph)-1 and edges[2*m+1] is None: m+=1
        a,b=ph[k][0],ph[m][1];A,B=ws[a][1],ws[b-1][2];s,t=edges[2*k]/100,edges[2*m+1]/100;q=(t-s)/max(.05,B-A)
        if B-A<.05: r+=[[w[0],round(s+(t-s)*n/(b-a),3),round(s+(t-s)*(n+1)/(b-a),3)] for n,w in enumerate(ws[a:b])];k=m+1;continue
        r+=[[w[0],round(s+(w[1]-A)*q,3),round(s+(w[2]-A)*q,3)] for w in ws[a:b]];k=m+1
    o[f]=r
json.dump(o,open(V+'/words-fixed.json','w'))
