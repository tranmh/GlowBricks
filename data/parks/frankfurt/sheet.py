import sys; from PIL import Image # sheet.py out.jpg 0-8 1-3 ...
n=sys.argv[2:]; s=Image.new('RGB',(1600,450*((len(n)+1)//2)))
for i,f in enumerate(n): s.paste(Image.open(f'shots/s{f}.jpg').resize((800,450)),(i%2*800,i//2*450))
s.save(sys.argv[1])
