"""Pictures to one contact sheet: python sheet.py out.jpg columns picture..."""
import sys
from PIL import Image
out, n, files = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
ims = [Image.open(f).convert('RGB') for f in files]
w, h = ims[0].size
most = 2400
k = min(1, most / (w * min(n, len(ims))))
w, h = int(w * k), int(h * k)
s = Image.new('RGB', (w * min(n, len(ims)), h * -(-len(ims) // n)))
for i, im in enumerate(ims):
    s.paste(im.resize((w, h), Image.LANCZOS), (i % n * w, i // n * h))
s.save(out, quality=90)
