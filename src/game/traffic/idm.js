// Intelligent Driver Model car following, and right-of-way rules. Pure.

/** Acceleration for speed v, desired speed v0, gap to the leader (bumper to bumper) and its speed. */
export function idm(v,v0,gap=Infinity,leaderSpeed=v0,{a=1.6,b=2.2,T=1.35,s0=2.2}={}) {
  const free=v0>.05?1-Math.pow(v/v0,4):-v;
  if (!(gap<200)) return Math.max(-4,a*free);
  const s=Math.max(.05,gap),want=s0+Math.max(0,v*T+v*(v-leaderSpeed)/(2*Math.sqrt(a*b)));
  return Math.max(-9,a*(free-(want/s)*(want/s)));
}

/** Braking needed to stop in `distance`. */
export const stopping=(v,distance)=>distance<=.05?9:v*v/(2*distance);

/** MOBIL-style lane change test: is it worth it for me, and safe for the new follower? */
export function worthChanging({own,target,followerAfter,threshold=.25,safe=-2.5}) {
  return followerAfter>safe && target-own>threshold;
}

/** Highest speed for a path of curvature k (1/m). */
export const curveSpeed=(k,lateral=2.4)=>k>1e-4?Math.sqrt(lateral/k):Infinity;
