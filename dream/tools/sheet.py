import sys,glob
from PIL import Image
f=sorted(glob.glob(sys.argv[1]+'*.jpg'),key=lambda p:float(p.rsplit('_',1)[-1][:-4])); n=len(f); cols=min(n,8); rows=(n+cols-1)//cols
W=Image.new('RGB',(270*cols,480*rows))
for i,p in enumerate(f): W.paste(Image.open(p).resize((270,480)),((i%cols)*270,(i//cols)*480))
W.save(sys.argv[2])
