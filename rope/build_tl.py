"""Voice takes -> voice.wav + timeline.json. python3 build_tl.py <take per line> [end padding]. Cuts only where the sound is measured silent, so no word is clipped."""
import json,subprocess,sys,numpy as np
SR=48000;import os;B=os.environ.get('DIR','.');F0=int(os.environ.get('FROM','0'));OUT=os.environ.get('OUT','.');D=json.load(open(B+'/lines.json'));W=json.load(open(B+'/takes/words.json'));P=[int(x) for x in sys.argv[1].split(',')];PAD=float(sys.argv[2]) if len(sys.argv)>2 else .9
GAP={0:.10,1:.34,2:.62,3:.55,4:.45,5:.50,6:.5,7:.5,8:.35,9:.55,10:.62};GAP.update({int(k):v for k,v in json.loads(os.environ.get('GAPS','{}')).items()});TEMPO=1.11;KEEP=.38
t=0;words=[];lines=[];out=[]
for i,k in enumerate(P):
    f=f't{k}_{i+F0:02d}.mp3';x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',B+'/takes/'+f,'-af',f'atempo={TEMPO}','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy()
    h=SR//100;e=20*np.log10(np.sqrt((x[:len(x)//h*h].reshape(-1,h)**2).mean(1))+1e-7);q=e<np.percentile(e,95)-42;on=np.where(~q)[0]
    a=max(0,on[0]-2);b=min(len(q),on[-1]+22);runs=[];s=None
    for j in range(a,b+1):
        sil=j<b and q[j]
        if sil and s is None:s=j
        if not sil and s is not None:
            if j-s>12 and s>a+5 and j<b:runs.append((s,j))
            s=None
    cuts=[(s+22,j-15) for s,j in runs if (j-s)/100>KEEP+.02];ws=[[w[0],w[1]/TEMPO] for w in W[f]];src=D['lines'][i+F0][2].split()
    assert len(src)==len(ws),(i,src,ws)
    for w in ws:
        for s,j in runs:
            if s/100-(.28 if j-s>25 else .12)<w[1]<j/100: w[1]=j/100
    for n in range(1,len(ws)):  # words pushed onto one spot: spread to the next one
        if ws[n][1]<=ws[n-1][1]: ws[n][1]=ws[n-1][1]+.14
    mp=lambda z:z-a/100-sum(max(0,min(z,c1/100)-c0/100) for c0,c1 in cuts)
    keep=[];s=a
    for c0,c1 in cuts:keep.append((s,c0));s=c1
    keep.append((s,b));seg=[]
    for c0,c1 in keep:
        y=x[c0*h:c1*h].copy();n=h//2;y[:n]*=np.linspace(0,1,n);y[-n:]*=np.linspace(1,0,n);seg.append(y)
    y=np.concatenate(seg);y*=10**(-19/20)/np.sqrt((y[np.abs(y)>.01]**2).mean());t+=GAP[i];lines.append({'t0':round(t,3)})
    for n,w in enumerate(ws):s0=t+mp(w[1]);words.append([src[n],round(s0,3),round(t+(mp(ws[n+1][1]) if n+1<len(ws) else len(y)/SR-.2),3),i])
    lost=max([e[c0:c1].max()-np.percentile(e,95) for c0,c1 in cuts]+[-99]);print(i,f,'cuts',cuts,'loudest thing cut',round(float(lost)),'dB below speech; tail',round((b-on[-1])/100,2),'s')
    out.append((t,y));t+=len(y)/SR
END=round(t+PAD,3);v=np.zeros(int(END*SR)+1,np.float32)
for s,y in out:n=int(s*SR);v[n:n+len(y)]+=y
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-',OUT+'/voice.wav'],input=v.tobytes(),check=True);json.dump({'words':words,'lines':lines,'end':END},open(OUT+'/timeline.json','w'));print('end',END)
for w in words:print(w[0],w[1],end=' | ')
