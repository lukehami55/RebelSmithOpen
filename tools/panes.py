"""What a window mirrors: half a turn of real trees against the sky, as shares of the sky's own light. Two rows, in leaf and bare; 14 degrees below to 46 above.
panes.py FOLDER with pine_picnic_4k.hdr and forest_grove_4k.hdr of polyhaven.com (CC0) -> public/assets/buildings/panes.webp (src/render/panes.js)."""
import cv2,sys
import numpy as np
W,H=2048,512
def strip(path,x0,span=.5,lift=0):
    a=cv2.imread(path,cv2.IMREAD_ANYDEPTH|cv2.IMREAD_COLOR);h,w=a.shape[:2];L=a@np.float32([.0722,.7152,.2126]);L=np.roll(L,-int(x0*w),1)[:,:int(span*w)]
    y=lambda e:int(h*(.5-e/180));sky=L[:int(h*.44)];ref=np.percentile(sky,88,axis=0);ref=cv2.GaussianBlur(ref[None].astype(np.float32),(0,0),w*.02)[0]
    s=L[y(46+lift):y(-14+lift)]/ref;s=cv2.resize(s,(W,H),interpolation=cv2.INTER_AREA);return np.clip(s,0,1)
if __name__=='__main__':
    P=sys.argv[1]+'/';im=np.vstack([strip(P+'pine_picnic_4k.hdr',.5),strip(P+'forest_grove_4k.hdr',.1)])
    cv2.imwrite('public/assets/buildings/panes.webp',(np.sqrt(im)*255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,82])
