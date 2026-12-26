// Bounded scan over the same solids as the wind model. One nearest face
// per building, so the back wall of a house cannot make a street canyon.
export function facades(near,eye) {
  let budget=450,first=28,second=28,height=0,bearing=0;
  for (const c of near) {
    if (!budget) break;
    if (c.kind!=='building' || c.y1<=eye.y || c.y0>eye.y || !c.ring) continue;
    let d2=28*28,dx=0,dz=0;
    const r=c.ring;
    for (let i=0,j=r.length-1;i<r.length && budget;j=i++,budget--) {
      const x=r[j][0]-eye.x,z=r[j][1]-eye.z,u=r[i][0]-r[j][0],v=r[i][1]-r[j][1];
      const t=Math.max(0,Math.min(1,-(x*u+z*v)/(u*u+v*v || 1)));
      const a=x+u*t,b=z+v*t;
      if (a*a+b*b<d2) {d2=a*a+b*b;dx=a;dz=b;}
    }
    const d=Math.sqrt(d2);
    if (d>=second) continue;
    second=d;
    if (d<first) {
      second=first;first=d;height=c.y1-eye.y;
      bearing=(dz*eye.fx-dx*eye.fz)/Math.max(1,d);
    }
  }
  return {first,second,height,bearing};
}

// One shared, damped delay line. The short tap is the closest surface.
// A weaker return from the other side diffuses into the next reflection.
export function reflections(ctx,bus,set) {
  let line;
  function build() {
    const send=ctx.createGain(),low=ctx.createBiquadFilter(),a=ctx.createDelay(.2),b=ctx.createDelay(.2);
    const left=ctx.createStereoPanner(),right=ctx.createStereoPanner(),bounce=ctx.createGain(),tail=ctx.createGain();
    low.type='lowpass';low.Q.value=.55;send.gain.value=0;tail.gain.value=0;bounce.gain.value=.63;
    send.connect(low).connect(a);
    a.connect(left).connect(bus);
    a.connect(b).connect(bounce).connect(right).connect(bus);
    b.connect(tail).connect(low);
    return {send,low,a,b,left,right,tail};
  }
  function update({first,second,height,bearing},overhead) {
    const covered=overhead>0,wall=1-first/28,across=1-second/28;
    if (!covered && wall<=0) {
      if (line) {set(line.send.gain,0,.06);set(line.tail.gain,0,.06);}
      return;
    }
    if (!ctx.createDelay) return;
    const fresh=!line;
    line ??=build();
    const {send,low,a,b,left,right,tail}=line;
    const dense=across*Math.min(1,height/13);
    const distance=covered?Math.min(first,overhead):first;
    const time=(p,d)=>{const t=Math.max(.007,2*d/343);if (fresh) p.value=t;else set(p,t,.4);};
    time(a.delayTime,distance);
    time(b.delayTime,covered?5.7:4+second*.62);
    set(left.pan,covered?-.25:bearing*.74,.15);
    set(right.pan,covered?.36:-bearing*.68,.15);
    set(low.frequency,covered?3900:2550+1800*wall,.16);
    set(tail.gain,covered?.38:.07+.33*dense,.16);
    set(send.gain,covered?.22:wall*(.16+.11*dense),.1);
  }
  return {update,get send() {return line?.send;}};
}
