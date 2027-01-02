"""songcheck.py <ep> <song stem wav>: voice level minus song level while speaking, and song level per 3 s."""
import subprocess,sys,json,numpy as np
r=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32)
a,b=r(sys.argv[1]+'/mix.wav'),r(sys.argv[2]);db=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-6)
W=[w for w in json.load(open(sys.argv[1]+'/timeline.json'))['words'] if w[2]-w[1]>.15]
d=[(round(db(a[int(s*16000):int(e*16000)])-db(b[int(s*16000):int(e*16000)]),1),w) for w,s,e,_ in W]
print('voice over song dB: min',min(d),'median',sorted(d)[len(d)//2]);print('song',[int(db(b[i:i+48000])) for i in range(0,len(b)-24000,48000)])
