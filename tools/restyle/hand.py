# The hand-made grade: each kind of thing takes the tone and colour it has in the photographs (tones.py); one rule for all places.
import sys;sys.path.insert(0,'kit');import maps,parts,numpy as np,cv2,os
# game light at 10, 50, 90 % -> photograph's; colour: how the kind's mean red and blue (of its light) move
RULE={5:([.009,.028,.124],[.037,.083,.200],(1.05,.95)),4:([.016,.081,.150],[.062,.134,.360],(.90,.96)),1:([.071,.117,.218],[.080,.137,.257],(.98,.98)),0:([.324,.414,.496],[.480,.600,.720],(1.45,.74))}
def grade(im,k,strength=1.,soft=2.):
    l=parts.lin(im);Y=l@parts.Yw;ly=np.log(Y+1e-3);gain=np.zeros(Y.shape,np.float32);red=np.zeros_like(gain);blue=np.zeros_like(gain)
    for i in np.unique(k):
        a,b,c=RULE.get(int(i),RULE[1]);x,y=np.log(np.array(a)+1e-3),np.log(np.array(b));s0,s1=[np.clip((y[j+1]-y[j])/(x[j+1]-x[j]),.45,1.15) for j in (0,1)]
        t=ly-x[1];v=y[1]+np.where(t<0,t*s0,t*s1);m=k==i;gain[m]=(v-ly)[m];red[m]=np.log(c[0]);blue[m]=np.log(c[1])
    q=np.where(k==0,np.clip((l[...,2]/np.maximum(l[...,0],1e-3)-1.1)/1.2,0,1),1.);red*=q;blue*=q # white cloud stays white
    # what is bright already stays under white
    gain=np.minimum(gain,np.log(1.02/(Y+1e-3)))
    gain,red,blue=[cv2.GaussianBlur(q,(0,0),.8) for q in (gain,red,blue)]
    o=l*np.exp(strength*gain)[...,None];y=(o@parts.Yw)[...,None];o=o*np.stack([np.exp(strength*red),np.ones_like(red),np.exp(strength*blue)],-1);o*=y/np.maximum((o@parts.Yw)[...,None],1e-5)
    return parts.srgb(o)
if __name__=='__main__':
    for k in sys.argv[2:]:
        kk,_=maps.load(f'{sys.argv[1]}/{k}');os.makedirs('hand',exist_ok=True);cv2.imwrite(f'hand/{k}.png',grade(maps.rgb(f'{sys.argv[1]}/{k}.png'),kk)[...,::-1])
