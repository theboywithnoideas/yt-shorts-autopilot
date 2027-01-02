"""thumbs.py <rope frame png> : the four 1080x1920 thumbnails, from /tmp/fr_<ep> frames."""
import sys
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageEnhance
O='/mnt/project-files/motivational/thumbnails/';import os;os.makedirs(O,exist_ok=True);W=980
fr=lambda e,f:Image.open(f'/tmp/fr_{e}/{f:05d}.jpg').convert('RGB')
def text(im,lines,y,m=230):
    for s,c in lines:
        z=400
        while True:
            ft=ImageFont.truetype(os.path.dirname(os.path.abspath(__file__))+'/Montserrat.ttf',z);ft.set_variation_by_axes([900]);b=ft.getbbox(s,stroke_width=z//22)
            if b[2]-b[0]<=W and z<=m: break
            z-=4
        x=540-(b[0]+b[2])/2;sh=Image.new('RGBA',im.size,(0,0,0,0));ImageDraw.Draw(sh).text((x,y-b[1]),s,font=ft,fill=(0,0,0,255),stroke_width=z//9,stroke_fill=(0,0,0,255))
        im.paste(Image.new('RGB',im.size),(0,0),sh.filter(ImageFilter.GaussianBlur(22)).getchannel('A').point(lambda v:int(v*.75)))
        ImageDraw.Draw(im).text((x,y-b[1]),s,font=ft,fill=c,stroke_width=z//22,stroke_fill=(12,8,16));y+=b[3]-b[1]+22
    return im
pop=lambda im:ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.18)).enhance(1.07)
w,r,g=(255,255,255),(255,48,80),(255,210,70)
def save(n,im): im.save(O+n+'.jpg',quality=92)
save('the-rope',text(pop(Image.open(sys.argv[1]).convert('RGB')),[('STILL',w),('TIED.',r)],130))
save('the-climber',text(pop(fr('climb',250)),[("DON'T",w),('LET GO.',r)],60,175))
save('the-fog',text(pop(fr('fog',283)),[('HE QUIT.',r)],1640))
a,b=pop(fr('wind',55)).crop((230,300,770,1560)),pop(fr('wind',223)).crop((0,0,1080,1620))
im=Image.new('RGB',(1080,1920),(10,6,12));im.paste(a.resize((823,1920)).crop((140,0,680,1920)),(0,0));im.paste(b.resize((1280,1920)).crop((60,0,600,1920)),(540,0));ImageDraw.Draw(im).rectangle((534,0,546,1920),fill=w)
save('the-wind',text(im,[('SAME WIND.',w)],110))
