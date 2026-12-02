// Deterministic variation. Seeds come from stable ids or world positions, never
// from load order, so a revisited place always looks the same.
export function hashString(text) {
  let h=2166136261;
  for (let i=0;i<text.length;i++) {h^=text.charCodeAt(i);h=Math.imul(h,16777619);}
  return h>>>0;
}
export function hashPoint(x,z,salt=0) {
  let h=Math.imul(Math.round(x*8),374761393)^Math.imul(Math.round(z*8),668265263)^Math.imul(salt+1,2246822519);
  h=Math.imul(h^h>>>13,1274126177);
  return (h^h>>>16)>>>0;
}
export function rng(seed) {
  let s=seed>>>0;
  return ()=>{
    s=s+0x6D2B79F5|0;
    let t=Math.imul(s^s>>>15,1|s);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return ((t^t>>>14)>>>0)/4294967296;
  };
}
export const pick=(random,list)=>list[Math.min(list.length-1,Math.floor(random()*list.length))];
export function weighted(random,entries) {
  let total=0;
  for (const [,w] of entries) total+=w;
  let r=random()*total;
  for (const [value,w] of entries) if ((r-=w)<=0) return value;
  return entries.at(-1)[0];
}
