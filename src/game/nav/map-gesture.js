// Pointer positions are local CSS pixels. After a pinch, the remaining
// finger can keep panning but lifting it can never place a pin.
export function mapGesture({pan,zoom,pick}) {
  const fingers=new Map();
  let tap=null;
  return {
    down(id,x,y) {
      if (fingers.size>=2) return;
      tap=fingers.size?null:{x,y};
      fingers.set(id,{x,y});
    },
    move(id,x,y) {
      const p=fingers.get(id);
      if (!p) return;
      if (tap && Math.hypot(x-tap.x,y-tap.y)>=6) tap=null;
      if (fingers.size===2) {
        const [a,b]=fingers.values(),other=p===a?b:a;
        const before=Math.hypot(p.x-other.x,p.y-other.y),after=Math.hypot(x-other.x,y-other.y);
        if (Math.min(before,after)>4) zoom(after/before,(p.x+other.x)/2,(p.y+other.y)/2);
      }
      pan((x-p.x)/fingers.size,(y-p.y)/fingers.size);
      p.x=x;p.y=y;
    },
    up(id,x,y,release) {
      if (!fingers.delete(id)) return;
      if (release && tap && Math.hypot(x-tap.x,y-tap.y)<6) pick(x,y);
      tap=null;
    },
    reset() {fingers.clear();tap=null;},
  };
}
