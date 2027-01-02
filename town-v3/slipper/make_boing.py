"""Cartoon spring 'boing' made from scratch. python3 make_boing.py out.wav"""
import math, struct, sys, wave
R=48000; N=int(R*.5); out=[]; ph=0
for i in range(N):
    t=i/R; f=150+190*(1-math.exp(-t*9)) + 62*math.exp(-t*3.2)*math.sin(2*math.pi*(15+10*t)*t)   # springy wobble that slides up
    ph+=2*math.pi*f/R; a=min(1,t/.004)*math.exp(-t*6.5)*min(1,(N-i)/(R*.04))
    out.append(a*(math.sin(ph)+.55*math.sin(2*ph)*math.exp(-t*5)+.35*math.sin(3.01*ph)*math.exp(-t*9)+.18*math.sin(5.4*ph)*math.exp(-t*22)))
m=max(map(abs,out)); w=wave.open(sys.argv[1],'wb'); w.setparams((1,2,R,N,'NONE','')); w.writeframes(b''.join(struct.pack('<h',int(v/m*28000)) for v in out))
