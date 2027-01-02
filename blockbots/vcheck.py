"""flag places where whisper's word times disagree with the actual sound"""
import json,subprocess,sys,numpy as np
W=json.load(open('takes-v2/words.json'));P=[int(x) for x in sys.argv[1].split(',')]
for i,k in enumerate(P):
    f=f't{k}_{i:02d}.mp3';x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','takes-v2/'+f,'-f','s16le','-ac','1','-ar','16000','-'],capture_output=True).stdout,np.int16)/32768
    h=320;e=np.array([20*np.log10(np.sqrt((x[j:j+h]**2).mean())+1e-6) for j in range(0,len(x)-h,h)]);on=e>e.max()-24
    seg=[];s=None
    for j,o in enumerate(list(on)+[False]*6):
        if o and s is None:s=j
        if s is not None and not any((list(on)+[False]*12)[j:j+5]): seg.append((round(s*.02,2),round(j*.02,2)));s=None
    print(i,f,seg,'|',' '.join(f'{w[0]}:{w[1]:.2f}-{w[2]:.2f}' for w in W[f]))
