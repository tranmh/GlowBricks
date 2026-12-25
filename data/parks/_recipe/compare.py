# python3 compare.py <old folder> <new folder> <out folder>: old left, new right
import sys,glob,os; from PIL import Image,ImageDraw,ImageFont
o,n,d=sys.argv[1:4]; os.makedirs(d,exist_ok=True); W,H=800,450; f=ImageFont.load_default(22)
for p in sorted(glob.glob(o+'/*.jpg')):
    q=n+'/'+os.path.basename(p)
    if not os.path.exists(q): continue
    c=Image.new('RGB',(W*2+8,H+34),'white'); t=ImageDraw.Draw(c)
    for i,(x,l) in enumerate(((p,'old (2 layers per cell, free RGB)'),(q,'new (2.5 layers per cell, LDraw codes)'))): c.paste(Image.open(x).convert('RGB').resize((W,H),Image.LANCZOS),(i*(W+8),34)); t.text((i*(W+8)+8,4),l+'  '+os.path.basename(p),fill='black',font=f)
    c.save(d+'/'+os.path.basename(p),quality=90)
