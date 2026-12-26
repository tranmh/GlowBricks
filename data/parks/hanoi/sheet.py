import sys; from PIL import Image # sheet.py out.jpg 01 02-9.5 ...   pictures of shots/, two in a row
n=sys.argv[2:]; s=Image.new('RGB',(1600,450*((len(n)+1)//2)))
for i,f in enumerate(n): s.paste(Image.open(f'shots/{f}.jpg').resize((800,450)),(i%2*800,i//2*450))
s.save(sys.argv[1])
