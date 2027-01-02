"""addsong.py <ep> <song file> <start s> <out.wav> [payoff s] [music dB]: lays a real recording under the finished mix, ducked by the voice."""
import subprocess,sys,json
ep,song,st,out=sys.argv[1:5];P=float(sys.argv[5]);g=float(sys.argv[6]);E=json.load(open(ep+'/timeline.json'))['end']
fm='aformat=sample_rates=48000:channel_layouts=stereo'
# level: soft under the story, rises at the payoff, free for the last seconds
env=f"if(lt(t,{P}),1,min(1+(t-{P})*0.25,1.8))"
f=(f"[1]atrim={st}:{float(st)+E},asetpts=PTS-STARTPTS,{fm},highpass=f=45,equalizer=f=2600:t=q:w=1:g=-3,volume={g}dB,volume='{env}':eval=frame,afade=t=in:d=0.25,afade=t=out:st={E-1.6}:d=1.6[m];"
   f"[0]{fm},asplit[v][k];[2]{fm}[vo];[m][vo]sidechaincompress=threshold=0.03:ratio=3:attack=60:release=700[d0];[d0]asplit[d][st];[k]anullsink;"
   f"[v][d]amix=inputs=2:normalize=0,alimiter=limit=0.79:level=false[o]")
subprocess.run(['ffmpeg','-v','error','-y','-i',ep+'/mix.wav','-i',song,'-i',ep+'/voice.wav','-filter_complex',f,'-map','[o]','-ar','48000','-t',str(E),out,"-map","[st]","-ar","48000","-t",str(E),out.replace(".wav","-stem.wav")],check=True)
