export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const damp=(a,b,rate,dt)=>a+(b-a)*(1-Math.exp(-rate*dt));
export const smoothstep=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
export const wrap=a=>{a=(a+Math.PI)%(Math.PI*2);return a<0?a+Math.PI:a-Math.PI;};
export const dampAngle=(a,b,rate,dt)=>a+wrap(b-a)*(1-Math.exp(-rate*dt));
/** Move a toward b by at most step. */
export const approach=(a,b,step)=>a<b?Math.min(b,a+step):Math.max(b,a-step);
export const MPH=2.236936;
