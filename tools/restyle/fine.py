# The second half of a learned look: a few convolutions at half size that lay structured detail (1-16 px) over the frame.
# 5 layers of 16 numbers: 4 targets x 9 taps x 4 textures a layer in WebGL2.
import torch,torch.nn as nn,torch.nn.functional as F
from net import Look,NK
class Fine(nn.Module):
    def __init__(s,c=16,deep=5):
        super().__init__();s.emb=nn.Embedding(NK,3);L=[nn.Conv2d(12+3+1,c,3,1,1)]
        for k in range(deep-2): L+=[nn.LeakyReLU(.1),nn.Conv2d(c,c,3,1,1)] 
        s.net=nn.ModuleList([l for l in L if isinstance(l,nn.Conv2d)]);s.out=nn.Conv2d(c,12,3,1,1);nn.init.normal_(s.out.weight,0,1e-3);nn.init.zeros_(s.out.bias)
    def forward(s,rgb,kind,dist): # rgb after the smooth look, 0..1; kind b,h,w; dist b,1,h,w (log)
        x=F.pixel_unshuffle(rgb,2)-.5;k=s.emb(kind[:,::2,::2]).permute(0,3,1,2);x=torch.cat([x,k,dist[:,:,::2,::2]],1);h=None
        for i,l in enumerate(s.net): y=F.leaky_relu(l(x),.1);x=y if i==0 else x+y
        return F.pixel_shuffle(s.out(x),2)
class Both(nn.Module):
    def __init__(s,fine=True,**o): super().__init__();s.look=Look(**o);s.fine=Fine() if fine else None
    def forward(s,rgb,low,geo,lowkind,kind,dist,at=None):
        b,_,h,w=rgb.shape;g=s.look.grid(low,geo,lowkind);l=(rgb*torch.softmax(s.look.mix,0).view(1,3,1,1)).sum(1)
        if at is None:
            y,x=torch.meshgrid((torch.arange(h,device=rgb.device)+.5)/h*2-1,(torch.arange(w,device=rgb.device)+.5)/w*2-1,indexing='ij');x,y=x.expand(b,h,w),y.expand(b,h,w)
        else: x,y=at[...,0],at[...,1]
        a=F.grid_sample(g,torch.stack([x,y,l*2-1],-1)[:,None],mode='bilinear',padding_mode='border',align_corners=False)[:,:,0].view(b,3,4,h,w)+s.look.eye
        if s.look.own is not None: a=a+s.look.own[kind].permute(0,3,4,1,2)
        o=(a[:,:,:3]*rgb[:,None]).sum(2)+a[:,:,3]
        if s.fine is not None: o=o+s.fine(o.clamp(0,1),kind,dist)
        return o,g
class Critic(nn.Module): # is this patch from the answer key or from us: looks at 34 px at a time
    def __init__(s,c=48):
        super().__init__();N=nn.utils.parametrizations.spectral_norm
        s.n=nn.Sequential(N(nn.Conv2d(3,c,4,2,1)),nn.LeakyReLU(.2),N(nn.Conv2d(c,c*2,4,2,1)),nn.LeakyReLU(.2),N(nn.Conv2d(c*2,c*4,3,1,1)),nn.LeakyReLU(.2),N(nn.Conv2d(c*4,1,3,1,1)))
    def forward(s,x): return s.n(x*2-1)
