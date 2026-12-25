import sys;sys.path.insert(0,'kit');import maps,cv2,numpy as np
g=cv2.cvtColor(maps.rgb(sys.argv[1]),cv2.COLOR_RGB2GRAY).astype(np.float32)
for a in sys.argv[2:]:
    o=cv2.cvtColor(maps.rgb(a),cv2.COLOR_RGB2GRAY).astype(np.float32);h=lambda x:np.log(x+8)-cv2.GaussianBlur(np.log(x+8),(0,0),6)
    for y,Y,x,X in ((2,898,0,1600),(100,500,0,600),(500,890,900,1600)): s,r=cv2.phaseCorrelate(h(g)[y:Y,x:X],h(o)[y:Y,x:X]);print(a,(y,x),np.round(s,2),round(r,2))
