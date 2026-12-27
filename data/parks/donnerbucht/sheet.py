# python3 sheet.py out.jpg a.png b.png ... : pictures side by side
import sys; from PIL import Image
f=sys.argv[2:]; c=2 if len(f)>1 else 1; s=Image.new('RGB',(800*c,450*((len(f)+c-1)//c)))
for i,n in enumerate(f): s.paste(Image.open(n).convert('RGB').resize((800,450)),(i%c*800,i//c*450))
s.save(sys.argv[1])
