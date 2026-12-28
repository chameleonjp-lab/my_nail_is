import imageio_ffmpeg as ff,os,io,base64
from PIL import Image,ImageFont,ImageDraw
from functools import lru_cache
@lru_cache(None)
def font(size,bold):
 return ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-'+('Bold' if bold else 'Regular')+'.ttc',size)
def put(im,name):
 b=io.BytesIO();im.save(b,format='JPEG',quality=91);print('SHOT',name,base64.b64encode(b.getvalue()).decode())
def label(x,y,w,h,t,size,center=False,bold=False,clip=0,bg='#fcfbfb',fg='#48232e'):
 a=Image.new('RGB',(w*2,h*2),bg) if isinstance(bg,str) else bg
 d=ImageDraw.Draw(a)
 d.text((w if center else 3,h),t,font=font(size,bold),fill=fg,anchor='mm' if center else 'lm')
 cut=max(0,clip-y)*2
 if cut<h*2:im.paste(a.crop((0,cut,2*w,h*2)),(x*2,y*2+cut))
for film,total in [('guide',1981),('technique',4571)]:
 path='dist/'+film+'.mp4'
 it=ff.read_frames(path)
 meta=next(it);print(meta,os.stat(path).st_size)
 assert 'audio_codec' not in meta
 out=ff.write_frames(film+'.mp4',(720,1512),fps=20,codec='libx264',quality=None,macro_block_size=1,output_params=['-preset','veryfast','-crf','15','-movflags','+faststart'])
 next(out)
 for i,b in enumerate(it):
  change=(101<=i<183 if film=='guide' else 68<=i<230 or 661<=i<688 or 707<=i<726 or 952<=i<1223 or 1699<=i<1999 or 2378<=i<2404 or 2734<=i<2909 or 3893<=i<3912)
  if not change:out.send(b);continue
  im=Image.frombytes('RGB',(720,1512),b)
  if film=='guide':
   x={101:319,102:269,103:232}.get(i,219)
   label(x,616,52,27,'斜めカット',20,True)
  elif i<230 or 2378<=i<2404:
   im.paste(im.crop((696,1232,698,1288)).resize((22,56)),(698,1232))
  elif 661<=i<688 or 2734<=i<2753 or i>=3893:
   label(90 if i<688 else 18,654,54,30,'フレンチ',22,True)
  elif i<726:label(57,553,174,20,'マグネットジェルを塗る',27,bold=True,bg='#fffafa',fg='#291c20')
  elif i<971 or 1776<=i<1795:label(17,654,56,30,'二色の花柄',21,True)
  elif i<1223:
   y=642 if i<978 else [641,639,635,632,629,625,624][i-978] if i<985 else 623 if i<1108 else 624 if i<1111 else 625 if i<1145 else 660 if i==1217 else 659
   label(98,y-1,110,20,'二色の花柄',29)
   if i<1145:label(95,y-109,95,17,'二色の花柄',25,clip=525,bg='#fffafa')
  elif i<1999:pass
  elif i<2909:
   shift=2778<=i<2798
   if i<2831:label(95,532 if shift else 534,86,17,'フレンチ',25,bg='#fffafa')
   label(90,676 if i>=2831 else 657 if shift else 642,95,18,'フレンチ',29)
  if film=='technique' and 1699<=i<1999:
   label(67,26,132,25,'ミラーパウダー',34,bold=True,bg=im.crop((134,40,398,42)).resize((264,50)),fg='white')
  if i in (104,150,663,711,956,971,1005,1144,1150,1776,2754,2778,2831):put(im.resize((360,756)).crop((0,520,360,699)),film+str(i))
  if i==1727:put(im.resize((360,756)).crop((0,0,360,95)),'header')
  out.send(im.tobytes())
 out.close()
 assert i+1==total
 os.replace(film+'.mp4',path)
 print('Encoded',path,os.stat(path).st_size)
