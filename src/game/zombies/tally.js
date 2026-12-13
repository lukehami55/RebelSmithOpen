// Rough brush strokes, drawn only when the round changes. Beyond two sets
// keep the most recent set and let the numeric label carry the total.
export function paintTally(canvas,round) {
  const count=round<=10?round:(round-1)%5+6;
  const unit=count>5?19:32;
  const width=count>5?214:count===1?70:174;
  canvas.width=width;canvas.height=160;
  canvas.style.width=width/40+'em';
  const ctx=canvas.getContext('2d');
  let seed=31;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pigment=ctx.createLinearGradient(0,6,0,150);
  pigment.addColorStop(0,'#ffae87');pigment.addColorStop(.23,'#ff553a');
  pigment.addColorStop(.68,'#dd211b');pigment.addColorStop(1,'#800909');
  ctx.fillStyle=pigment;
  for(let i=0;i<count;i++) {
    const n=i%5,cut=n===4,x=unit*(1.1+n+5.5*Math.floor(i/5));
    const y=7+rand()*16,slant=(rand()-.8)*19;
    for(let j=0;j<46;j++) {
      const a=(rand()-.5)*unit*.69,b=rand()*12;
      const end=1-rand()*.3+rand()*.17;
      for(let t=rand()*.17;t<end;t+=.009) {
        if(rand()<.052) continue;
        const px=cut?x+unit*(.55-4.6*t):x+slant*t+a*(1-.62*t)+Math.sin(5*t)*2;
        const py=cut?y+29+62*t+a:y+122*t+b;
        ctx.fillRect(px,py,1+rand()*2,2.6);
      }
    }
    for(let j=0;j<21;j++) ctx.fillRect(x+unit*(rand()-.62),y+rand()*120,rand()*4,rand()*6);
  }
  canvas.animate([{filter:'brightness(3)',opacity:.3},{filter:'brightness(1)',opacity:1}],{duration:950});
}
