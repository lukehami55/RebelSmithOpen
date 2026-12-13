// A single transparent layer, painted once per match. Keep the centre
// unmarked and let the bearing follow the camera as the survivor turns.
export function traumaLayer() {
  const layer=document.createElement('div'),film=document.createElement('canvas');
  layer.className='z-trauma';
  layer.append(film);
  const w=film.width=1024,h=film.height=640,c=film.getContext('2d');
  let seed=521;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let i=0;i<115;i++){
    const a=rand()*Math.PI*2,d=.72+.4*rand();
    const x=w*(.5+.5*Math.cos(a)*d),y=h*(.5+.5*Math.sin(a)*d);
    for(let j=0;j<10;j++) {
      const u=x+(rand()-.5)*85,v=y+(rand()-.5)*63;
      if(Math.hypot(u/w-.5,v/h-.5)<.345) continue;
      const r=j?.4+rand()**4*4:3+rand()**4*21;
      c.save();c.translate(u,v);c.rotate(a);c.scale(1+rand()*.6,1);
      c.globalAlpha=.24+rand()*.48;
      const tint=c.createRadialGradient(0,0,0,0,0,r);
      tint.addColorStop(0,'#4a0705aa');tint.addColorStop(.72,'#470909e8');
      tint.addColorStop(.84,'#270300');tint.addColorStop(1,'#16020200');
      c.fillStyle=tint;c.fillRect(-r,-r,r*2,r*2);
      c.restore();
    }
  }
  let impact=-Infinity;
  return {layer,update(p,yaw,now,hit,hidden) {
    if(hit) impact=now;
    if(hidden || p.hp===p.max) impact=-Infinity;
    const kick=Math.max(0,1-(now-impact)/1120);
    const stress=Math.max(0,1-1.55*p.hp/p.max);
    const intensity=Math.min(1,stress+.84*kick*kick);
    layer.hidden=hidden || !intensity;
    if(layer.hidden) return;
    layer.style.opacity=intensity.toFixed(3);
    layer.style.setProperty('--bearing',(yaw-(p.hurtYaw||0))+'rad');
  }};
}
