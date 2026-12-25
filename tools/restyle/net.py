# A learned look of the HDRNet kind, small enough for a browser: at 256 x 144 a few convolutions read the frame and fill a grid
# (16 x 9 places x 8 brightness steps) with 3 x 4 colour turns; every full-size pixel looks its own turn up by place and brightness.
import torch,torch.nn as nn,torch.nn.functional as F
NK=13
class Look(nn.Module):
    def __init__(s,kinds=True,geo=True,c=12,gz=8):
        super().__init__();s.kinds,s.geo,s.gz=kinds,geo,gz
        s.emb=nn.Embedding(NK,3) if kinds else None
        i=3+(3 if kinds else 0)+(4 if geo else 0)
        C=lambda a,b,st:nn.Sequential(nn.Conv2d(a,b,3,st,1),nn.LeakyReLU(.1))
        s.down=nn.Sequential(C(i,c,2),C(c,c*2,2),C(c*2,c*2,2),C(c*2,c*4,2)) # 128x72, 64x36, 32x18, 16x9
        s.local=nn.Sequential(C(c*4,c*4,1),nn.Conv2d(c*4,c*4,3,1,1))
        s.whole=nn.Sequential(nn.Linear(c*8,c*4),nn.LeakyReLU(.1),nn.Linear(c*4,c*4))
        s.out=nn.Conv2d(c*4,12*gz,1);nn.init.zeros_(s.out.weight);nn.init.zeros_(s.out.bias)
        s.mix=nn.Parameter(torch.tensor([.3,.5,.2])) # what brightness a pixel is looked up by
        # per kind: a small colour turn of its own at full size
        s.own=nn.Parameter(torch.zeros(NK,3,4)) if kinds else None
        s.register_buffer('eye',torch.eye(3,4).view(1,3,4,1,1))
    def grid(s,low,geo,kind):
        x=[low]
        if s.kinds: x.append(torch.einsum('bkhw,kc->bchw',kind,s.emb.weight))
        if s.geo: x.append(geo)
        f=s.down(torch.cat(x,1));m=torch.cat([f.mean((2,3)),f.amax((2,3))],1)
        f=F.leaky_relu(s.local(f)+s.whole(m)[...,None,None],.1);b,_,h,w=f.shape
        return s.out(f).view(b,12,s.gz,h,w)
    def forward(s,rgb,low,geo,lowkind,kind=None):
        g=s.grid(low,geo,lowkind);b,_,h,w=rgb.shape;l=(rgb*torch.softmax(s.mix,0).view(1,3,1,1)).sum(1)
        y,x=torch.meshgrid(torch.linspace(-1+1/h,1-1/h,h,device=rgb.device),torch.linspace(-1+1/w,1-1/w,w,device=rgb.device),indexing='ij')
        at=torch.stack([x.expand(b,h,w),y.expand(b,h,w),l*2-1],-1)[:,None]
        a=F.grid_sample(g,at,mode='bilinear',padding_mode='border',align_corners=False)[:,:,0].view(b,3,4,h,w)+s.eye
        if s.own is not None and kind is not None: a=a+s.own[kind].permute(0,3,4,1,2)
        o=(a[:,:,:3]*rgb[:,None]).sum(2)+a[:,:,3];return o,g
if __name__=='__main__':
    n=Look();print(sum(p.numel() for p in n.parameters()),'numbers')
