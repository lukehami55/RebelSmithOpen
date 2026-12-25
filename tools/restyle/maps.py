import gzip,json,re,numpy as np,cv2
KINDS=['sky','road','paint','walk','lawn','leaf','bark','wall','roof','glass','car','other','soil']
RULES=[(r'^ShaderMaterial\|$|sky','sky'),(r'ground\.paint|crosswalk','paint'),(r'ground\.(street|drive|lot|alley|gutter|asphalt|wear|shoulder|road)|skids','road'),(r'ground\.(sidewalk|curb|path|plaza|concrete|walk|pad|patio)','walk'),
 (r'^grass|ground\.(ground|turf|lawn|field)|MeshLambertMaterial\|together|ground\.','lawn'),(r'vegetation|veg:|leaf|plants','leaf'),(r'bark|trunk','bark'),(r'^roof','roof'),(r'^opening|glass|window','glass'),(r'^wall|^trim|^detail|bldg|brick|siding|porch|fence','wall'),(r'fleet|Paint|car|vehicle|body','car')]
def load(p):
    a=np.frombuffer(gzip.open(p+'.kd.gz').read(),np.float32).reshape(900,1600,2)[::-1];n=json.load(open(p+'.names.json'))
    lut=np.zeros(len(n)+1,np.uint8)
    for i,s in enumerate(n):
        lut[i+1]=KINDS.index(next((k for r,k in RULES if re.search(r,s,re.I)),'other'))
    k=lut[np.clip(a[...,0].round().astype(int),0,len(n))];d=a[...,1].copy();d[k==0]=20000
    return k,d
def rgb(p): return cv2.imread(p)[...,::-1].copy()
def disparity(k,d):
    v=1/np.maximum(d,.5);v[k==0]=0;hi=np.percentile(v[k!=0],99.5) if (k!=0).any() else 1
    return (255*np.clip(v/hi,0,1)**.8).astype(np.uint8)
def edges(img,k,d):
    # the frame's own edges, without the grain of leaves and shadows on the road: kinds and depth steps count most
    g=cv2.cvtColor(cv2.bilateralFilter(img,7,40,5),cv2.COLOR_RGB2GRAY);c=cv2.Canny(g,90,200)
    e=cv2.Canny((k*20).astype(np.uint8),10,20);q=cv2.Canny((np.log(np.maximum(d,1))*25).clip(0,255).astype(np.uint8),40,80)
    return np.maximum(np.maximum(c,e),q)
