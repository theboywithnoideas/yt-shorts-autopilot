"""Whisper ends words too early. Stretch its times to the real sound of each chosen take -> takes/words-fixed.json. python3 fix_words.py <picks>"""
import json,subprocess,array,math,sys
W=json.load(open('takes/words.json')); H=.01
SPLIT={4:1,9:1,10:1,11:1,16:1}      # lines with a real pause: how many words come before it
for i,k in enumerate(int(x) for x in sys.argv[1].split(',')):
    f=f't{k}_{i:02d}.mp3'; x=array.array('f',subprocess.run(['ffmpeg','-v','error','-i','takes/'+f,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout); n=int(16000*H)
    e=[20*math.log10(max(1e-5,math.sqrt(sum(v*v for v in x[j:j+n])/n))) for j in range(0,len(x)-n,n)]; pk=max(e); on=[v>pk-36 for v in e]; seg=[]
    for j,o in enumerate(on):
        if o: 
            if seg and j-seg[-1][1]<=(4 if i in SPLIT else 999): seg[-1][1]=j+1
            else: seg.append([j,j+1])
    seg=[s for s in seg if s[1]-s[0]>=5]; w=W[f]; c=SPLIT.get(i)
    if c: # the widest silence is the pause
        g=max(range(len(seg)-1),key=lambda q:seg[q+1][0]-seg[q][1]); G=[(w[:c],seg[0][0],seg[g][1]),(w[c:],seg[g+1][0],seg[-1][1])]
    else: G=[(w,seg[0][0],seg[-1][1])]
    new=[]
    for ws,a,b in G:
        a*=H;b*=H; p,q=ws[0][1],ws[-1][2]; new+=[[t,round(a+(s-p)*(b-a)/(q-p),3),round(a+(z-p)*(b-a)/(q-p),3)] for t,s,z in ws]
    W[f]=new; print(i,[(a*H,b*H) for _,a,b in G] ,new[-1])
json.dump(W,open('takes/words-fixed.json','w'))
