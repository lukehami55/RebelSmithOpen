# coats.sh : the pictures of all box-shaped vehicles in one file, colour above lean and glass in each row (coat.py)
cd "$(dirname "$0")"; P=${PY:-${PY:-python}}; D=out
$P coat.py $D/coats schoolbus truck bus ambulance garbage && $P - $D/coats <<'E'
import sys,os;from PIL import Image
f=sys.argv[1];a,b=[Image.open(f'{f}-{s}.webp').convert('RGBA') for s in 'ab'];n=a.height//144;o=Image.new('RGBA',(1280,288*n))
for i in range(n):
    for j,q in enumerate((a,b)): o.paste(q.crop((0,144*i,1280,144*i+144)),(0,288*i+144*j))
o.save(f+'.webp',lossless=True,quality=100,method=6,exact=True);print(o.size,os.path.getsize(f+'.webp'))
E
