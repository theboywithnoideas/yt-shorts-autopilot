"""Where does each take's sound really stop vs where build_tl trims it? python3 endcheck.py final"""
import json,subprocess,sys,numpy as np
W=json.load(open(sys.argv[1]+'/words.json')); L=json.load(open('lines.json'))['lines']
for i,(who,_,text) in enumerate(L):
    f=f't0_{i:02d}.mp3'; x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{sys.argv[1]}/{f}','-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32)
    h=160; e=20*np.log10(np.sqrt((x[:len(x)//h*h].reshape(-1,h)**2).mean(1))+1e-7); pk=np.percentile(e,95); ws=W[f]; b=min(len(x)/16000,ws[-1][2]+.16)
    on=np.where(e>pk-38)[0]; lost=e[int(b*100):]; g=[]
    for p,q in zip(ws,ws[1:]):
        if q[1]-p[2]>.34: s=e[int((p[2]+.13)*100):int((p[2]+.13+q[1]-p[2]-.26)*100)]; g.append((p[0],round(float(s.max()-pk)),int((s>pk-38).sum())*10))
    print(f'{i:2} {who:6} last="{ws[-1][0]}" whisper_end {ws[-1][2]:.2f} trim {b:.2f} sound_end {on[-1]/100:.2f} file {len(x)/16000:.2f} lost {max(0,on[-1]/100-b)*1000:.0f}ms level@trim {e[min(len(e)-1,int(b*100))]-pk:.0f}dB  start: trim {max(0,ws[0][1]-.06):.2f} sound {on[0]/100:.2f}  inner cuts {g}')
