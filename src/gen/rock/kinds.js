// How each kind of rock breaks, lies and weathers: the pieces its faces are laid from. Metres and degrees.
//   bed: middling thickness of a layer, unit: how many of them a pack of layers holds, massive: how many packs are one or two thick beds and
//   not many thin ones, merge: how often two packs lie as one, through: how many beds are cut by cracks that run on through the next, joint: spacing of the upright cracks along and across,
//   persist: packs such a crack runs through, layered: laid down in beds, and tilted where the country is folded (core/folds.js), fresh: how
//   many blocks were bared of late, dip: how far the layers may lie tilted, columns: six-sided columns of this width,
//   blocky: 0 the face is cut smooth through the blocks .. 1 every block stands or is gone, jut: how unevenly they stand out,
//   taper: how steeply a block falls off from its highest point (rock without layers), tilt: how far a block's own face turns, wave: how far layers wander from flat, strata: how much layers differ in tone,
//   stand: the steepest slope (degrees) its loose cover lies at; above it the rock shows,
//   scan: which photographed face (materials.js), foot: stones at its foot per 100 m2, stone: their middling size,
//   tones: weathered faces, linear. The photograph only chooses among them.
const ramp=(v,a,b)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
const tone=(...hex)=>hex.map(h=>[1,3,5].map(i=>{const c=parseInt(h.slice(i,i+2),16)/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;}));
export const ROCKS={
  granite:{taper:1.2,bed:3.2,unit:2,massive:.8,merge:.3,through:.9,joint:[2,2.6],persist:4,fresh:.05,dip:14,blocky:.62,jut:.5,tilt:.2,wave:.3,strata:.05,stand:42,scan:4,foot:5,stone:.75,
    tones:tone('#96979a','#85878a','#a09c96','#717376','#b0b1b1')},
  gneiss:{bed:1.1,unit:3,massive:.4,merge:.3,through:.5,layered:true,joint:[1.7,2.6],persist:2,fresh:.07,dip:42,blocky:.6,jut:.42,tilt:.2,wave:.35,strata:.16,stand:42,scan:4,foot:6,stone:.55,
    tones:tone('#8d8880','#777572','#9c8f7e','#63625f','#a69e92')},
  quartzite:{bed:.9,unit:3.5,massive:.35,merge:.25,through:.45,layered:true,joint:[1.3,1.6],persist:1,fresh:.08,dip:25,blocky:.7,jut:.4,tilt:.14,wave:.15,strata:.12,stand:43,scan:0,foot:7,stone:.5,
    tones:tone('#a88f86','#b8a598','#8d7f7a','#c6b8aa')},
  basalt:{bed:4.5,unit:1,massive:1,merge:.2,through:1,joint:[.95,.95],persist:1,fresh:.05,dip:3,columns:1.05,blocky:.86,jut:.34,tilt:.1,wave:.3,strata:.1,stand:42,scan:2,foot:9,stone:.45,
    tones:tone('#565452','#66605a','#75695e','#474749','#7c756d')},
  // Old lava and the dark rock that never reached the surface: heavy slanting blocks, not columns.
  trap:{bed:2.4,unit:1.7,massive:.7,merge:.3,through:.6,joint:[1.9,2.5],persist:2,fresh:.06,dip:24,blocky:.55,jut:.42,tilt:.26,wave:.4,strata:.06,stand:42,scan:4,foot:6,stone:.6,
    tones:tone('#5e5e5d','#6c6965','#54565a','#777068')},
  rhyolite:{bed:2.2,unit:1.7,massive:.6,merge:.3,through:.7,joint:[1.3,1.6],persist:2,fresh:.07,dip:10,blocky:.68,jut:.42,tilt:.18,wave:.3,strata:.12,stand:41,scan:2,foot:7,stone:.5,
    tones:tone('#a18a7b','#b49d87','#8a7a72','#9c7466')},
  limestone:{bed:.75,unit:4.5,massive:.4,merge:.2,through:.35,layered:true,joint:[1.5,2.1],persist:1,fresh:.08,dip:9,blocky:.74,jut:.34,tilt:.08,wave:.1,strata:.2,stand:43,scan:1,foot:6,stone:.5,
    tones:tone('#b5ad9d','#9b968c','#c4b89f','#86827b','#a99a80')},
  sandstone:{bed:1.2,unit:4,massive:.42,merge:.25,through:.4,layered:true,joint:[2.6,3.5],persist:1,fresh:.09,dip:7,blocky:.6,jut:.36,tilt:.1,wave:.16,strata:.24,stand:42,scan:1,foot:4,stone:.7,
    tones:tone('#b0744f','#c39a6c','#a45a3e','#c9b088','#8f6f55','#b98a66','#8d8474','#a59a86')},
  shale:{bed:.4,unit:5,massive:.15,merge:.2,through:.2,layered:true,joint:[.8,1.1],persist:1,fresh:.1,dip:12,blocky:.6,jut:.2,tilt:.1,wave:.12,strata:.3,stand:46,scan:3,foot:8,stone:.22,
    tones:tone('#7e776d','#8f8371','#6a6661','#97806a','#a09684')},
};
/** Shares of red and blue; air and glare bleach red rock most. */
const unbleached=(r,g,b)=>{const sum=r+g+b,more=1+.9*ramp(r/sum,.38,.47);return [1/3+(r/sum-1/3)*more,1/3+(b/sum-1/3)*more];};
/** Which of a kind's own tones comes nearest to a colour seen (linear). The colour itself goes no further. */
export function toneOf(rock,r,g,b) {
  const [pr,pb]=unbleached(r,g,b),light=(r+g+b)/3;
  let least=Infinity,best=rock.tones[0];
  for (const q of rock.tones) {
    const s=q[0]+q[1]+q[2],d=Math.abs(q[0]/s-pr)*2+Math.abs(q[2]/s-pb)*2+Math.abs(Math.log((s/3)/light))*.12;
    if (d<least) {least=d;best=q;}
  }
  return best;
}
/** All of a kind's tones as one, those nearest a colour seen (linear) weighing most: for ground so far off that single blocks are lost in it. */
export function tonesOf(rock,r,g,b,out=[0,0,0]) {
  const sum=r+g+b,[pr,pb]=unbleached(r,g,b);
  let all=0;out[0]=out[1]=out[2]=0;
  for (const q of rock.tones) {
    const s=q[0]+q[1]+q[2],k=Math.exp(-(Math.abs(q[0]/s-pr)*2+Math.abs(q[2]/s-pb)*2+Math.abs(Math.log((s/3)/(sum/3)))*.12)*20);
    for (let c=0;c<3;c++) out[c]+=q[c]*k;
    all+=k;
  }
  for (let c=0;c<3;c++) out[c]/=all;
  return out;
}
export const SCANS=['blocky','bedded','columned','shattered','massive'];
