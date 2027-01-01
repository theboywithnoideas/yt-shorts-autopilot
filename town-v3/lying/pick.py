"""Pitch range (semitones) per take, a rough stand-in for expressiveness. python3 pick.py <takes>"""
import subprocess,sys,numpy as np
from concurrent.futures import ThreadPoolExecutor
def f(a):
    k,i=a; x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{sys.argv[1]}/t{k}_{i:02d}.mp3','-ac','1','-ar','8000','-f','f32le','-'],capture_output=True).stdout,np.float32); P=[]
    for s in range(0,len(x)-400,120):
        w=x[s:s+400]; w=w-w.mean(); e=(w*w).sum()
        if e<.4: continue
        c=np.correlate(w,w,'full')[399:]/e; j=16+np.argmax(c[16:115]); 
        if c[j]>.45: P.append(8000/j)
    if len(P)<5: return 0,0
    p=12*np.log2(np.array(P)/np.median(P)); return np.percentile(p,90)-np.percentile(p,10), np.median(P)
import glob; N=len(glob.glob(sys.argv[1]+'/t0_*.mp3'))
J=[(k,i) for i in range(N) for k in range(3)]
with ThreadPoolExecutor(4) as e: R=list(e.map(f,J))
b=[]
for i in range(N): r=R[i*3:i*3+3]; b.append(max(range(3),key=lambda k:r[k][0])); print(i,[f'{a:.1f}st/{m:.0f}Hz' for a,m in r],b[-1])
print(','.join(map(str,b)))
