"""voice.wav + recorded CC0 sounds + CC0 music -> mix.wav. python3 mix.py <dream-town/build/sfx> <toon-engine assets dir>"""
import json, re, subprocess, sys
S=sys.argv[1]+'/'; Q=sys.argv[2]+'/'; K=Q+'sfx/kenney/'; T=json.load(open('timeline.json')); W=T['words']; E=T['end']; L=[x['t0'] for x in T['lines']]
def wd(l,r,n=0): return [w for w in W if w[4]==l and re.search(r,w[0],re.I)][n][1]
def endof(i): return max(w[2] for w in W if w[4]==i)
low='asetrate=48000*0.7,aresample=48000'; hi='asetrate=48000*1.35,aresample=48000'
a1,a2,cloth,heavy=S+'air-01.wav',S+'air-02.wav',S+'kenney-rpg-audio__cloth2.ogg',S+'kenney-impact-sounds__impactSoft_heavy_000.ogg'
P4,P8,plop=S+'kenney-music-jingles__jingles_PIZZI04.ogg',S+'kenney-music-jingles__jingles_PIZZI08.ogg',S+'plop-01.wav'; slap=Q+'sfx/impact/punch-medium-000.wav'; shard=K+'impact/kenney-impact-sounds__impactGlass_heavy_000.ogg'; wood=K+'impact/kenney-impact-sounds__impactWood_medium_000.ogg'
ev=[]; add=lambda t,f,g,fx='': ev.append((max(0,t),f,g,fx))
def steps(a,b,g,dt=.15):
    k=0
    while a<b: add(a,S+f'plank-medium-00{k%2}.wav',g,low); a+=dt; k+=1
T1=L[1]-.05; go=wd(3,'anyway'); sl=go+.4
add(0,a1,-3); add(.05,a2,-4,low); steps(.3,T1-.1,-9); add(T1-.02,heavy,-3,low); add(T1+.06,cloth,-3); add(wd(1,'vase'),heavy,-4); add(go,a2,-3,hi); add(go+.02,cloth,-4,hi); add(sl,a2,-4); add(sl+.2,P4,-9); add(sl+.95,a2,-1,hi); add(sl+.97,a1,-5)
add(L[4]-.05,a2,-5); add(L[5]-.3,a2,-8,low); add(L[5]-.05,P4,-7)                     # bus, pull back
add(L[6]-.25,a2,-5); tap=endof(6)+.12
for k in range(3): add(tap+.2+k*.217,wood,-3,hi)                                          # slipper taps the window
add(tap-.15,a2,-10,hi); add(L[8]-.35,a1,-4); add(endof(8)+.1,a1,-7,low); add(endof(8)+.5,P8,-9); add(L[9]-.92,a2,-5) # Moon, rises, swings round
fly=endof(9)+.42; hit=fly+.2; add(fly-.02,a2,0,hi); add(fly,a1,-4); add(hit,slap,4); add(hit+.01,heavy,1); add(hit+.02,slap,0,hi)
add(L[11]-.22,a2,-4); add(L[11]+.72,cloth,-6); add(L[11]+1.0,plop,-8)
tr=endof(12)+.2; add(tr,a2,-3,hi); add(tr+.1,P4,-6); add(tr+.58,a2,-3,hi); add(tr+.68,P4,-6,hi); add(tr+1.16,a2,-4)
hug=wd(14,'hugged')+.24; add(hug,shard,0); add(hug+.06,shard,-5,hi); add(hug+.55,S+'metal-light-000.wav',-16,hi)
t15=L[15]-.62; add(t15+.05,a1,-3); add(t15+.5,slap,-2,hi); add(t15+.5,cloth,-3)
add(L[16]-.1,cloth,-6); add(L[16]+.1,P8,-10); add(wd(16,'turn')+.5,a2,-4,low)
t17=L[17]-.5; add(t17,a1,-6,hi); add(t17+.3,heavy,1); add(t17+.32,S+'kenney-impact-sounds__impactSoft_heavy_001.ogg',0,low)
tc=endof(17)+.16; steps(tc,E-.35,-9,.1); add(tc,a2,-4); add(E-.62,a1,-1); add(E-.5,a2,-3)
inp=['-i','voice.wav','-ss','15','-i',Q+'music/final-level.mp3']
f=[f'[0]aformat=channel_layouts=stereo,volume=2dB,apad=whole_dur={E},asplit[v][sc]',f'[1]atrim=0:{E},aformat=sample_rates=48000:channel_layouts=stereo,loudnorm=I=-27:TP=-8,aresample=48000,volume=\'if(between(t,{L[9]-.1:.2f},{hit:.2f}),0.25,if(between(t,{L[12]-.1:.2f},{tr:.2f}),0.3,1))\':eval=frame[mu]','[mu][sc]sidechaincompress=threshold=0.03:ratio=3:attack=15:release=250[m]']
for j,(t,n,g,fx) in enumerate(ev,2): ms=int(t*1000); inp+=['-i',n]; f.append(f'[{j}]aformat=sample_rates=48000:channel_layouts=stereo,{fx+"," if fx else ""}volume={g-4}dB,adelay={ms}|{ms}[e{j}]')
f.append('[v][m]'+''.join(f'[e{j}]' for j in range(2,len(ev)+2))+f'amix=inputs={len(ev)+2}:normalize=0,atrim=0:{E},loudnorm=I=-14:TP=-1.5:LRA=11[o]')
subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(f),'-map','[o]','-ar','48000','-t',str(E),'mix.wav'],check=True); print(len(ev),'sounds')
