"""Per line: transcript + pitch range per take. python3 pick.py takes"""
import json,re,subprocess,sys
sys.argv=[sys.argv[0],sys.argv[1]]
src=open('../town-v3/pick.py').read().split('J=[')[0]; exec(src)
L=json.load(open('lines-v2.json'))['lines']; W=json.load(open(sys.argv[1]+'/words.json')); n=lambda s:re.sub(r'[^a-z ]','',s.lower())
best=[]
for i,(w,_,t) in enumerate(L):
    R=[]
    for k in range(3):
        try: a=f((k,i))
        except IndexError: a=(0,0)
        ws=W[f't{k}_{i:02d}.mp3']; ok=n(' '.join(x[0] for x in ws)).split()==n(t).split(); R.append((ok,a[0])); print(i,k,w,ok,f'{a[0]:.1f}st {a[1]:.0f}Hz {ws[-1][2]-ws[0][1]:.1f}s','' if ok else ' '.join(x[0] for x in ws))
    best.append(max(range(3),key=lambda k:R[k]))
print(','.join(map(str,best)))
