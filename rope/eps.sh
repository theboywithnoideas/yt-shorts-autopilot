# timelines for the three episodes
DIR=ep2 FROM=0 OUT=fog GAPS='{"1":0.45,"2":2.3,"3":0.55,"4":0.5,"5":0.55,"6":0.5,"7":0.45,"8":0.7,"9":0.45}' python3 build_tl.py 0,0,0,0,0,0,0,0,0,0 2.6
DIR=ep2 FROM=10 OUT=wind GAPS='{"1":0.7,"2":1.7,"3":0.55,"4":0.6,"5":0.45,"6":0.55,"7":0.5,"8":0.4,"9":0.6}' python3 build_tl.py 0,0,0,0,0,0,0,0,0,0 2.3
