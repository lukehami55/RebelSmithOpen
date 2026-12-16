// Use simulation seconds. A wedged body can report high instantaneous speed
// while bouncing in place, so also measure progress in all three dimensions.
export function createRecovery() {
  let vehicle=null,x,y,z,confined=0,cooldown=0;
  function anchor(v) {
    vehicle=v;
    ({x,y,z}=v.state);
    confined=0;
  }
  return {
    reset() {vehicle=null;cooldown=0;},
    update(v,dt) {
      const s=v.state;
      cooldown=Math.max(0,cooldown-dt);
      if (vehicle!==v || s.speed<=2 || (s.x-x)**2+(s.y-y)**2+(s.z-z)**2>1) anchor(v);
      else confined+=dt;
    },
    request(v) {
      if (cooldown>0) return 'Wait a moment before repairing again';
      const {speed,upY}=v.state;
      const inverted=upY<0;
      if (!(speed<=2 || inverted || vehicle===v && confined>=2)) return 'Slow down to repair';
      anchor(v);
      cooldown=1.5;
      return null;
    },
  };
}
