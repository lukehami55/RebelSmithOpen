"""Paints the maker's name and mark off the drone's hull (colour, relief and gloss), and changes nothing else in the file.

python bench/game-assets/repaint-drone.py original.glb public/assets/game/drone-cesium.glb
The original: https://github.com/CesiumGS/cesium/blob/main/Apps/SampleData/models/CesiumDrone/CesiumDrone.glb, meshopt compressed. Needs Pillow and numpy.
"""
import io,json,struct,sys
import numpy as np
from PIL import Image,ImageFilter

source,target=sys.argv[1:3]
data=open(source,'rb').read()
n=struct.unpack('<I',data[12:16])[0]
doc,body=json.loads(data[20:20+n]),data[28+n:]

# Where the lettering and the round mark lie on the 2048 px sheets, and the bare half of the hull this far to the left of them.
NAME=[(454,376,508,718),(452,500,516,718),(432,720,532,822)];BARE=-284

def soft(size,boxes):
    mask=Image.new('L',size,0)
    for b in boxes: mask.paste(255,b)
    return np.asarray(mask.filter(ImageFilter.GaussianBlur(3)),np.float32)[...,None]/255

def bare(im,kind):
    a=np.asarray(im.convert('RGB'),np.float32)
    boxes=NAME
    grown=[(x0-4,y0-6,x1+4,y1+6) for x0,y0,x1,y1 in boxes]
    mask=soft(im.size,grown)
    if kind=='relief': fill=np.roll(a,-BARE,axis=1)      # the weave of the hull goes on
    else:                                                # one paint, one gloss: as just beside the letters
        fill=np.empty_like(a);fill[:]=np.median(a[650:700,400:430].reshape(-1,3),axis=0)
    return Image.fromarray(np.clip(a*(1-mask)+fill*mask+.5,0,255).astype(np.uint8))

# The meshes come first and stay byte for byte; the pictures after them are written anew.
views=[doc['bufferViews'][q['bufferView']] for q in doc['images']]
first=min(v['byteOffset'] for v in views)
assert all(v in views or v.get('buffer') or v.get('byteOffset',0)<first for v in doc['bufferViews'])
packed=bytearray(body[:first])
for image,view in zip(doc['images'],views):
    kind='relief' if 'Normal' in image['name'] else 'colour'
    out=io.BytesIO()
    bare(Image.open(io.BytesIO(body[view['byteOffset']:view['byteOffset']+view['byteLength']])),kind).save(out,'JPEG',quality=92,subsampling=0 if kind=='relief' else 2,optimize=True)
    packed+=b'\0'*(-len(packed)%4)
    view['byteOffset']=len(packed);view['byteLength']=len(out.getvalue());packed+=out.getvalue()
packed+=b'\0'*(-len(packed)%4)
doc['buffers'][0]['byteLength']=len(packed)
text=json.dumps(doc,separators=(',',':')).encode();text+=b' '*(-len(text)%4)
glb=struct.pack('<III',0x46546C67,2,28+len(text)+len(packed))+struct.pack('<II',len(text),0x4E4F534A)+text+struct.pack('<II',len(packed),0x004E4942)+packed
open(target,'wb').write(glb)
print(len(data),'->',len(glb))
