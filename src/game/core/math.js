export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const damp=(a,b,rate,dt)=>a+(b-a)*(1-Math.exp(-rate*dt));
export const smoothstep=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
export const wrap=a=>{a=(a+Math.PI)%(Math.PI*2);return a<0?a+Math.PI:a-Math.PI;};
export const dampAngle=(a,b,rate,dt)=>a+wrap(b-a)*(1-Math.exp(-rate*dt));
/** Move a toward b by at most step. */
export const approach=(a,b,step)=>a<b?Math.min(b,a+step):Math.max(b,a-step);
export const MPH=2.236936;
// Math.hypot of two and three numbers, the same to the bit (V8's own steps: the largest magnitude scales the rest, a compensated sum),
// without the builtin's array of its arguments a call: per car and per person each frame that was megabytes a second to collect.
export function hypot3(x,y,z) {
  const a=Math.abs(x),b=Math.abs(y),c=Math.abs(z);
  if (a!==a || b!==b || c!==c) return a===Infinity || b===Infinity || c===Infinity?Infinity:NaN;
  let max=a>b?a:b;
  if (c>max) max=c;
  if (max===Infinity) return Infinity;
  if (max===0) return 0;
  let sum=0,comp=0,n=a/max,s=n*n-comp,p=sum+s;
  comp=(p-sum)-s;sum=p;
  n=b/max;s=n*n-comp;p=sum+s;comp=(p-sum)-s;sum=p;
  n=c/max;s=n*n-comp;p=sum+s;sum=p;
  return Math.sqrt(sum)*max;
}
export function hypot2(x,y) {
  const a=Math.abs(x),b=Math.abs(y);
  if (a!==a || b!==b) return a===Infinity || b===Infinity?Infinity:NaN;
  const max=a>b?a:b;
  if (max===Infinity) return Infinity;
  if (max===0) return 0;
  let sum=0,comp=0,n=a/max,s=n*n-comp,p=sum+s;
  comp=(p-sum)-s;sum=p;
  n=b/max;s=n*n-comp;p=sum+s;sum=p;
  return Math.sqrt(sum)*max;
}
