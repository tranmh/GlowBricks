import sys; from PIL import Image
n=[a.replace(':','-') for a in sys.argv[1].split(',')]
for k in range(0,len(n),6):
    s=Image.new('RGB',(1920,1080*3//3+540))
    for i,f in enumerate(n[k:k+6]): s.paste(Image.open(f'shots/s{f}.jpg').resize((960,540)),(i%2*960,i//2*540))
    s.save(f'shots/sheet{k//6}.jpg')
