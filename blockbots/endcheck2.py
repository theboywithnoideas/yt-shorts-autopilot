"""sound lost by build_tl2's trims (start, end, inner cuts), same -38 dB rule as endcheck.py"""
import json,subprocess,sys,numpy as np
V='takes-v2';W=json.load(open(V+'/words-fixed.json'));P=[int(x) for x in sys.argv[1].split(',')]
for i,k in enumerate(P):
    f=f't{k}_{i:02d}.mp3';x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{V}/{f}','-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32)
    h=160;e=20*np.log10(np.sqrt((x[:len(x)//h*h].reshape(-1,h)**2).mean(1))+1e-7);r=e-np.percentile(e,95);ws=W[f]
    a=max(0,ws[0][1]-.06);b=min(len(x)/16000,ws[-1][2]+.12)
    def lost(p,q):
        s=r[round(p*100):round(q*100)];return (int((s>-38).sum())*10,int((s>-25).sum())*10,round(float(s.max())) if len(s) else None)
    g=[(p[0],)+lost(p[2]+.1,q[1]-.1) for p,q in zip(ws,ws[1:]) if q[1]-p[2]>.24]
    print(i,f,'start',lost(0,a),'end',lost(b,len(x)/16000),'inner',g)
