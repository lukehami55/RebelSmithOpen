// Fitted to 335 of 373 hand-labelled points of 35 places in 30 states (leaving one place out at a time: precision .93, recall .85);
// hard.test.js has what it must tell apart. Features: hard-read.js.
export const MAKES=['asphalt','concrete','gravel','dirt'];
const B=2.2;
// In the order of `weigh`.
const W=[0.082,-0.235,-1.235,-0.874,-5.928,13.035,-4.265,-7.499,5.347,2.326,-1.161,3.058,-5.438,-4.665,3.072,-5.109,-8.798,-0.965,1.493,1.359,-3.992,0.0,-2.978,-1.28,18.725,-2.868,5.8,-1.246,1.467,1.574,2.644,0.998,-5.897,4.028,-2.11,-4.8,11.19,-1.212];

// The weighted sum of the features and of what they say together.
function weigh(f) {
  const v=f[0],vw=f[1],w=f[2],ww=f[3],c=f[4],l=f[5],lw=f[6],r=f[7],rw=f[8],g=f[9],gw=f[10],near=f[11],work=f[12],home=f[13],field=f[14],park=f[16],arid=f[17],shade=f[19],house=f[20],hall=f[21],coast=f[22],town=f[23];
  let s=B+v*W[0];
  s+=(v>0?v:0)*W[1];s+=vw*W[2];s+=(vw-.3>0?vw-.3:0)*W[3];s+=w*W[4];s+=(w-.12>0?w-.12:0)*W[5];s+=ww*W[6];s+=c*W[7];s+=(c-.12>0?c-.12:0)*W[8];
  s+=l*W[9];s+=Math.abs(l)*W[10];s+=lw*W[11];s+=r*W[12];s+=Math.min(r,.12)*W[13];s+=rw*W[14];s+=g*W[15];s+=gw*W[16];s+=(g>0?g:0)*W[17];
  s+=near*W[18];s+=work*W[19];s+=home*W[20];s+=field*W[21];s+=park*W[22];s+=arid*W[23];s+=arid*w*W[24];s+=arid*l*W[25];s+=w*l*W[26];s+=near*v*W[27];s+=Math.abs(v-vw)*W[28];
  s+=shade*W[29];s+=house*W[30];s+=hall*W[31];s+=coast*W[32];s+=town*W[33];s+=arid*house*W[34];s+=coast*w*W[35];s+=shade*r*W[36];s+=hall*near*W[37];
  return s;
}
/** 0..1: is this paved or yarded ground? Pure. Where little speaks for it the answer is no: grass that died, fields, shade, rock and sand are grey too. */
export function paveScore(f) {
  const v=f[0],rw=f[8],near=f[11],work=f[12],field=f[14],wood=f[15],arid=f[17],shade=f[19],house=f[20],hall=f[21],town=f[23];
  if (v>.62 || near<FAR || sunlitTurf(f)) return 0;
  let p=1/(1+Math.exp(-weigh(f)));
  if (wood) p*=.3;
  if (field) {
    if (!work && !f[13] && house<.16 && hall<.35 && town<.10) return 0;
    p*=.5;
  }
  if (rw>.26 && town<.03 && hall<.2) return 0;
  // Without infrared red leaves are as little green as asphalt; but they are coloured, and it is not.
  if (f[18]) p*=1-ramp(f[4],.16,.28);
  if (rw>.3 && shade>.25 && hall<.1) p*=.4;
  // Stone yards of dry country, patios and leaning walls.
  if (!work && arid && house>.1) p*=.4;
  // Desert soil also scores highly as a dirt yard. Require local evidence
  // of a yard before cutting a hard outline into continuous mineral ground.
  // A commercial zone alone can cover many undeveloped blocks.
  if (arid && !f[26]) {
    const support=Math.max(hall,house,Math.min(1,town*5));
    const mineral=ramp(f[3],.055,.105)*ramp(f[2],.035,.085);
    p*=1-.94*mineral*(1-ramp(support,.12,work?.42:.7));
  }
  if (!work && house>.35) p*=.75;
  // Bare earth away from what is built is a field.
  if (!arid) p*=1-.85*Math.max(dryTurf(f),ramp(f[2],.15,.2)*(1-ramp(near,.08,.28)));
  return p;
}
/**
 * Is this lit ground that lives? Where a picture shows little pavement in the sun, the grey it is measured against is half grass, and thin lawns
 * pass for paving. So where that grey looks green itself, the ground's own infrared decides; in shade it says nothing, nor where it is guessed. Pure.
 */
export const sunlitTurf=f=>!f[18] && f[28]>.03 && f[27]>LIVE && f[5]>LIT;
/**
 * 0..1: is this turf that is dormant or worn, or straw? Warm, as gravel and pavement hardly are, and green for its red: as green as the
 * turf of this picture, or greener than soil ever is. Pure.
 */
export function dryTurf(f) {
  return ramp(f[2],.12,.18)*(1-Math.min(ramp((f[25] ?? 0)-f[9],.07,.11),ramp(-f[9],STRAW,STRAW+.04)));
}
// Ninety metres from anything paved or built.
const FAR=Math.exp(-90/12),STRAW=.09,LIVE=.10,LIT=Math.log(.85);
const ramp=(v,a,b)=>Math.max(0,Math.min(1,(v-a)/(b-a)));
/** Weights of MAKES from tone and lightness. Pure. */
export function makeScores(f) {
  const w=f[2],L=f[24] ?? 130;
  return [(1-ramp(L,135,165))*(1-ramp(w,.04,.1)),ramp(L,130,170)*(1-ramp(w,.05,.12)),ramp(w,.03,.09)*(1-ramp(w,.17,.24))*(1-ramp(L,185,215)),ramp(w,.13,.2)];
}
