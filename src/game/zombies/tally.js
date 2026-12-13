// Dry paint along the HUD edges. All three corners share one small mask.
let smear;
export function brushMask() {
  if (smear) return smear;
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=192;
  const ctx=canvas.getContext('2d');
  let seed=713;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  ctx.transform(1,-.035,0,1,0,9);
  for(let i=0;i<1250;i++) {
    const y=rand()*175;
    ctx.globalAlpha=.25+rand()*.58;
    const reach=Math.min(1,y/32,(175-y)/31);
    ctx.fillRect(rand()*28,y,(295+rand()*207)*reach,1+rand()*3);
  }
  ctx.globalCompositeOperation='destination-out';
  ctx.globalAlpha=.42;
  for(let i=0;i<2200;i++) ctx.fillRect(rand()*510,rand()*185,rand()**6*22+1,rand()*1.8);
  return smear='url('+canvas.toDataURL()+')';
}

// Cut the first ten rounds into the paint, then stencil the full number.
export function paintTally(canvas,round) {
  const count=round<=10?round:0;
  const unit=count>5?19:32;
  const width=!count?Math.max(188,String(round).length*80):count>5?214:count===1?70:count<4?count*34+36:174;
  canvas.width=width;canvas.height=160;
  canvas.style.width=width/32+'em';
  const ctx=canvas.getContext('2d');
  let seed=31;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pigment=ctx.createLinearGradient(0,6,0,150);
  pigment.addColorStop(0,'#ffae87');pigment.addColorStop(.23,'#ff553a');
  pigment.addColorStop(.68,'#dd211b');pigment.addColorStop(1,'#800909');
  ctx.fillStyle=pigment;
  if(!count) {
    ctx.font='italic 900 132px Georgia';
    ctx.textAlign='center';
    ctx.fillText(String(round),width*.47,125,width*.94);
  }
  for(let i=0;i<count;i++) {
    const n=i%5,cut=n===4,x=unit*(1.1+n+5.3*Math.floor(i/5));
    const y=7+rand()*16,slant=(rand()-.8)*19;
    for(let j=0;j<46;j++) {
      const a=(rand()-.5)*unit*.81,b=rand()*12;
      const end=1-rand()*.3+rand()*.17;
      for(let t=rand()*.17;t<end;t+=.009) {
        if(rand()<.052) continue;
        const px=cut?x+unit*(.55-4.6*t):x+slant*t+a*(1-.62*t)+Math.sin(5*t)*2;
        const py=cut?y+29+62*t+a:y+122*t+b;
        ctx.fillRect(px,py,1+rand()*2,2.6);
      }
    }
    for(let j=0;j<44;j++) {
      ctx.beginPath();
      ctx.arc(x+unit*1.83*(rand()-.56),y+rand()*118,rand()**3*3.5+.38,0,2*Math.PI);
      ctx.fill();
    }
  }
  ctx.globalCompositeOperation='destination-out';
  ctx.globalAlpha=.5;
  for(let i=0;i<width*3;i++)ctx.fillRect(rand()*width,rand()*158,rand()*1.85,rand()**5*11+1);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    canvas.animate([{clipPath:'inset(0 0 100%)',filter:'brightness(3)'},{clipPath:'inset(0)',offset:.38},
      {filter:'drop-shadow(1px 2px 2px #280200)'}],{duration:960});
}
