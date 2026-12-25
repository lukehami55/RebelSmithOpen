// How each kind of rock breaks, lies and weathers: the pieces its faces are laid from. Metres and degrees.
//   bed: mean thickness of a layer, merge: how often two lie as one, joint: spacing of the upright cracks along and across,
//   persist: layers a crack runs through, dip: how far the layers may lie tilted, columns: six-sided columns of this width,
//   blocky: 0 the face is cut smooth through the blocks .. 1 every block stands or is gone, jut: how unevenly they stand out,
//   tilt: how far a block's own face turns, wave: how far layers wander from flat, strata: how much layers differ in tone,
//   stand: the steepest slope (degrees) its loose cover lies at; above it the rock shows,
//   scan: which photographed face (materials.js), foot: stones at its foot per 100 m2, stone: their middling size,
//   tones: weathered faces, linear. The photograph only chooses among them.
const tone=(...hex)=>hex.map(h=>[1,3,5].map(i=>{const c=parseInt(h.slice(i,i+2),16)/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;}));
export const ROCKS={
  granite:{bed:2.6,merge:.35,joint:[2.4,2.9],persist:3,dip:14,blocky:.62,jut:.5,tilt:.2,wave:.3,strata:.05,stand:42,scan:4,foot:5,stone:.75,
    tones:tone('#a59c90','#8f8b85','#b3a08a','#7b7773','#bdb4a8')},
  gneiss:{bed:1.1,merge:.4,joint:[1.7,2.6],persist:3,dip:42,blocky:.6,jut:.42,tilt:.2,wave:.35,strata:.16,stand:42,scan:4,foot:6,stone:.55,
    tones:tone('#8d8880','#777572','#9c8f7e','#63625f','#a69e92')},
  quartzite:{bed:.9,merge:.35,joint:[1.3,1.6],persist:2,dip:25,blocky:.7,jut:.4,tilt:.14,wave:.15,strata:.12,stand:43,scan:0,foot:7,stone:.5,
    tones:tone('#a88f86','#b8a598','#8d7f7a','#c6b8aa')},
  basalt:{bed:4.5,merge:.2,joint:[.95,.95],persist:1,dip:3,columns:1.05,blocky:.86,jut:.34,tilt:.1,wave:.3,strata:.1,stand:42,scan:2,foot:9,stone:.45,
    tones:tone('#565452','#66605a','#75695e','#474749','#7c756d')},
  // Old lava and the dark rock that never reached the surface: heavy slanting blocks, not columns.
  trap:{bed:2.4,merge:.4,joint:[1.9,2.5],persist:3,dip:24,blocky:.55,jut:.42,tilt:.26,wave:.4,strata:.06,stand:42,scan:4,foot:6,stone:.6,
    tones:tone('#5e5e5d','#6c6965','#54565a','#777068')},
  rhyolite:{bed:2.2,merge:.3,joint:[1.3,1.6],persist:2,dip:10,blocky:.68,jut:.42,tilt:.18,wave:.3,strata:.12,stand:41,scan:2,foot:7,stone:.5,
    tones:tone('#a18a7b','#b49d87','#8a7a72','#9c7466')},
  limestone:{bed:.75,merge:.45,joint:[1.5,2.1],persist:2,dip:9,blocky:.74,jut:.34,tilt:.08,wave:.1,strata:.2,stand:43,scan:1,foot:6,stone:.5,
    tones:tone('#b5ad9d','#9b968c','#c4b89f','#86827b','#a99a80')},
  sandstone:{bed:1.5,merge:.4,joint:[3.2,4.2],persist:2,dip:7,blocky:.6,jut:.36,tilt:.1,wave:.16,strata:.24,stand:42,scan:1,foot:4,stone:.7,
    tones:tone('#b0744f','#c39a6c','#a45a3e','#c9b088','#8f6f55','#b98a66','#8d8474','#a59a86')},
  shale:{bed:.38,merge:.4,joint:[.8,1.1],persist:1,dip:12,blocky:.6,jut:.2,tilt:.1,wave:.12,strata:.3,stand:46,scan:3,foot:8,stone:.22,
    tones:tone('#7e776d','#8f8371','#6a6661','#97806a','#a09684')},
};
export const SCANS=['blocky','bedded','columned','shattered','massive'];
