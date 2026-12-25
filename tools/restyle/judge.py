# Photo or game? A plain linear reader of 1:1 crops, taught on street photographs against the game's frames, asked only about places it never saw.
# It measures; nothing of it goes into the game.
import torch,numpy as np,cv2,glob,os,sys,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));W=os.path.dirname(os.path.abspath(__file__))+'/../'
from transformers import AutoModel
M=None
def model():
    global M
    if M is None: M=AutoModel.from_pretrained('facebook/dinov2-small',cache_dir=W+'weights/dino').to('mps').eval()
    return M
mu=torch.tensor([.485,.456,.406]).view(1,3,1,1);sd=torch.tensor([.229,.224,.225]).view(1,3,1,1)
def crops(im,n=(7,4),s=224):
    ok,b=cv2.imencode('.jpg',im[...,::-1],[1,92]);im=cv2.imdecode(b,1)[...,::-1] # both sides through the same file format
    H,Wd=im.shape[:2];return [im[y:y+s,x:x+s] for y in np.linspace(0,H-s,n[1]).astype(int) for x in np.linspace(0,Wd-s,n[0]).astype(int)]
@torch.no_grad()
def feats(im,**k):
    c=np.stack(crops(im,**k)).astype(np.float32)/255;x=(torch.from_numpy(c).permute(0,3,1,2)-mu)/sd
    o=model()(x.to('mps')).last_hidden_state;return torch.cat([o[:,0],o[:,1:].mean(1),o[:,1:].std(1)],1).cpu().numpy()
