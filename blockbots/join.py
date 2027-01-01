"""Best takes of every line in story order -> final/ + lines-final.json"""
import json,os,shutil
A=json.load(open('lines.json')); B=json.load(open('lines2.json')); WA=json.load(open('takes/words.json')); WB=json.load(open('takes2/words.json')); import sys
PB=[int(x) for x in sys.argv[1].split(',')]; PA=[2,1,0,2,0,2,2,1,2,2,1,1,2,1,0]
seq=[('a',i) for i in range(7)]+[('b',0),('b',1),('a',9)]+[('b',i) for i in range(2,7)]+[('a',13),('a',14)]
os.makedirs('final',exist_ok=True); W={}; L=[]
for n,(s,i) in enumerate(seq):
    d,w,p,l=(('takes',WA,PA,A) if s=='a' else ('takes2',WB,PB,B)); f=f't{p[i]}_{i:02d}.mp3'; shutil.copy(f'{d}/{f}',f'final/t0_{n:02d}.mp3'); W[f't0_{n:02d}.mp3']=w[f]; L.append(l['lines'][i])
json.dump(W,open('final/words.json','w'))
A['lines']=L; A['tempo'].update(rusty=1.14,rulo=1.1,fizz=1.1); A['gap']={"4":.22,"5":.28,"6":.22,"7":.28,"8":.25,"9":.5,"10":.3,"11":.3,"12":.3,"13":.3,"14":.3,"15":1.75,"16":.4}; json.dump(A,open('lines-final.json','w'),indent=1)
