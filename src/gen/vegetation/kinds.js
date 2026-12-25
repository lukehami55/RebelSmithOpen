// What makes each kind of tree known from across a street: its outline, how its limbs leave the trunk, how open it is, how its leaves sit
// on the twigs, its bark. Plain numbers read by skeleton.js (growth) and model.js (what is drawn). Sizes are metres of the nominal tree
// (species.js FORM_SIZE); angles are from the vertical, in degrees.
import {smooth} from './shape.js';

// Crown outlines: share of the full radius at a share t of the crown's height.
const round=t=>Math.sin(Math.PI*(.1+.8*t**.86))**.6;
const dome=t=>Math.sin(Math.PI*(.2+.72*t**.9))**.62;
const wide=t=>Math.sin(Math.PI*(.18+.7*t**.8))**.5;
const egg=t=>Math.sin(Math.PI*(.14+.82*t**.7))**.72;
const vase=t=>(.26+.74*smooth(0,.66,t))*(1-.62*smooth(.74,1,t)**1.6);
const spire=t=>(1-t)**.72*(.74+.26*smooth(0,.14,t))+.05;
const drop=t=>Math.sin(Math.PI*(.2+.77*t**.62))**.8;
const tall=t=>Math.sin(Math.PI*(.12+.82*t**.9))**.58*(.8+.2*smooth(0,.4,t));
const slim=t=>Math.sin(Math.PI*(.12+.84*t**.74))**.8;
const crownTop=t=>(.4+.6*smooth(0,.36,t))*(1-.7*smooth(.6,1,t));
// A pine carries its needles in plates, one above another with sky between, wide and narrow by turns: never one closed ball.
const plates=t=>crownTop(t)*(.7+.3*Math.sin(t*17+.6))*(1-.16*smooth(.3,.9,t));

/**
 * make: 'broad' (limbs, then twigs that grow towards light: space colonisation) or 'whorl' (boughs in rings on one stem).
 * trunk: radius at breast height; base: foot of the crown, share of the height; stem: share of the height one trunk runs through
 * (above it, it forks into its limbs); stems: more than one from the ground; limbs: how many, their angle at the crown's foot and top, how
 * they curve (+ up, - down) and how far along they are bare; up: pull of the light on twigs; stiff: how straight twigs run; points: twigs
 * asked for; gaps: share of the crown left to the sky; lump: how uneven the outline; leaves: sprays; spray: their length; droop; face: how
 * flat to the sky they lie; leaf, bark: textures; far: branch cards of the thinned tree; variants: individuals on the high setting.
 */
const base={make:'broad',base:.2,stem:.6,stems:1,limbs:9,angle:[62,28],curve:.05,up:.16,stiff:.5,points:640,gaps:.14,lump:.16,leaves:1500,spray:.86,wideness:.92,droop:-.05,face:.35,
  leaf:'maple',bark:'barkRidge',tile:1.1,wander:.02,far:130,variants:4,leafy:1.5,shy:0,dead:.03};
export const KINDS={
  maple:{...base,droop:-.2,spray:1.12,base:.11,profile:round,limbs:11,angle:[58,24],curve:.07,points:820,gaps:.03,lump:.12,leaves:1400,leaf:'maple',trunk:.23,variants:5,seed:11},
  redmaple:{...base,droop:-.16,base:.12,profile:egg,limbs:12,angle:[50,20],curve:.05,stem:.72,points:780,gaps:.04,lump:.15,leaves:1350,spray:1.08,leaf:'redmaple',bark:'barkSkin',trunk:.2,variants:5,seed:211},
  silvermaple:{...base,profile:vase,base:.13,stem:.24,limbs:6,angle:[40,16],curve:-.035,up:.02,points:720,gaps:.09,lump:.2,leaves:1400,spray:1.22,droop:-.28,leaf:'silver',bark:'barkRidge',trunk:.36,variants:5,seed:223},
  oak:{...base,droop:-.16,profile:wide,base:.12,stem:.46,limbs:11,angle:[80,34],curve:.02,up:.08,stiff:.34,points:820,gaps:.06,lump:.22,leaves:1420,spray:1.2,leaf:'oak',bark:'barkFurrow',trunk:.31,wander:.03,variants:5,seed:23,dead:.05},
  redoak:{...base,droop:-.18,profile:dome,base:.15,stem:.62,limbs:11,angle:[64,30],curve:.04,points:780,gaps:.06,lump:.18,leaves:1420,spray:1.2,leaf:'redoak',bark:'barkFurrow',trunk:.28,variants:5,seed:233,dead:.05},
  pinoak:{...base,droop:-.2,profile:spire,base:.09,stem:.96,limbs:26,angle:[108,34],curve:-.015,up:.02,stiff:.62,points:720,gaps:.06,lump:.1,leaves:1450,spray:1.05,leaf:'redoak',bark:'barkSkin',trunk:.21,variants:5,seed:239,dead:.05},
  elm:{...base,profile:vase,base:.2,stem:.3,limbs:7,angle:[38,14],curve:-.07,up:-.06,stiff:.55,points:760,gaps:.07,lump:.16,leaves:1450,spray:1.12,droop:-.34,leaf:'elm',bark:'barkFurrow',trunk:.26,variants:5,seed:31},
  ash:{...base,droop:-.14,profile:egg,base:.15,stem:.66,limbs:10,angle:[48,22],curve:.08,up:.24,stiff:.62,points:700,gaps:.08,lump:.17,leaves:1350,spray:1.2,leaf:'ash',bark:'barkFurrow',trunk:.2,variants:5,seed:251},
  linden:{...base,profile:drop,base:.09,stem:.9,limbs:20,angle:[74,26],curve:.05,points:740,gaps:.03,lump:.09,leaves:1400,spray:.92,droop:-.16,leaf:'heart',bark:'barkRidge',trunk:.17,variants:5,seed:43},
  locust:{...base,profile:vase,base:.17,stem:.42,limbs:8,angle:[58,24],curve:.0,up:.04,stiff:.4,points:520,gaps:.18,lump:.24,leaves:1050,spray:1.1,droop:-.22,face:.7,leaf:'locust',bark:'barkRidge',trunk:.17,variants:5,seed:257},
  pear:{...base,profile:drop,base:.09,stem:.4,limbs:16,angle:[42,8],curve:.05,up:.34,stiff:.72,points:620,gaps:.03,lump:.09,leaves:1300,spray:.78,leaf:'gloss',bark:'barkSkin',trunk:.13,variants:5,seed:263,dead:0},
  crepe:{...base,profile:vase,base:.34,stems:5,stem:.4,limbs:5,angle:[30,12],curve:.02,up:.16,points:420,gaps:.14,lump:.24,leaves:1200,spray:.46,leaf:'small',bark:'barkSkin',trunk:.055,variants:5,seed:269,dead:0},
  ornamental:{...base,profile:round,base:.15,stem:.28,limbs:7,angle:[64,26],curve:.02,up:.1,points:480,gaps:.07,lump:.22,leaves:1100,spray:.66,leaf:'elm',bark:'barkSkin',trunk:.1,variants:4,seed:71},
  sycamore:{...base,droop:-.2,profile:tall,base:.15,stem:.66,limbs:11,angle:[66,28],curve:.03,stiff:.36,points:680,gaps:.1,lump:.26,leaves:1450,spray:1.35,leaf:'plane',bark:'barkPlane',tile:1.5,trunk:.4,wander:.026,variants:5,seed:277},
  sweetgum:{...base,droop:-.14,profile:spire,base:.1,stem:.94,limbs:22,angle:[70,30],curve:.05,points:640,gaps:.04,lump:.12,leaves:1450,spray:1.08,leaf:'star',bark:'barkFurrow',trunk:.22,seed:281},
  birch:{...base,profile:slim,base:.15,stem:.92,limbs:18,angle:[52,24],curve:-.03,up:-.02,stiff:.5,points:600,gaps:.09,lump:.18,leaves:1300,spray:1.02,droop:-.55,leaf:'birch',bark:'barkBirch',tile:.7,trunk:.11,variants:5,seed:53},
  cottonwood:{...base,profile:tall,base:.14,stem:.58,limbs:10,angle:[54,24],curve:.05,points:680,gaps:.1,lump:.26,leaves:1450,spray:1.45,droop:-.2,leaf:'birch',bark:'barkFurrow',tile:1.5,trunk:.38,seed:61,dead:.06},
  liveoak:{...base,profile:dome,base:.13,stem:.26,limbs:9,angle:[82,40],curve:.045,up:.1,stiff:.3,points:820,gaps:.05,lump:.2,leaves:1650,spray:1.35,leaf:'small',bark:'barkFurrow',trunk:.4,wander:.04,seed:83,dead:.04},
  eucalyptus:{...base,profile:tall,base:.32,stem:.6,limbs:9,angle:[44,22],curve:.02,points:540,gaps:.24,lump:.32,leaves:1450,spray:1.2,droop:-.6,face:0,leaf:'narrow',bark:'barkSkin',trunk:.27,wander:.035,variants:3,seed:97},
  mesquite:{...base,profile:dome,base:.2,stems:3,stem:.22,limbs:6,angle:[60,30],curve:-.02,up:.05,stiff:.26,points:440,gaps:.2,lump:.28,leaves:1300,spray:.68,droop:-.15,leaf:'pinnate',bark:'barkRough',tile:.7,trunk:.11,wander:.06,variants:3,seed:101},
  pine:{...base,profile:plates,base:.29,stem:.95,limbs:20,angle:[92,46],curve:.09,up:.3,stiff:.4,points:430,gaps:.26,lump:.42,leaves:1150,spray:1,wideness:1,droop:.25,face:0,leaf:'longpine',bark:'barkPine',trunk:.23,wander:.012,variants:5,leafy:.9,seed:113,dead:.1},
  tallpine:{...base,profile:plates,base:.46,stem:.97,limbs:16,angle:[92,44],curve:.09,up:.3,stiff:.4,points:430,gaps:.26,lump:.44,leaves:1150,spray:1,wideness:1,droop:.25,face:0,leaf:'longpine',bark:'barkPine',trunk:.2,wander:.012,leafy:.9,seed:127,dead:.14},
  ponderosa:{...base,profile:t=>spire(t)*.5+crownTop(t)*.55,base:.24,stem:.97,limbs:30,angle:[96,46],curve:.07,up:.24,stiff:.42,points:430,gaps:.16,lump:.24,leaves:1350,spray:.98,wideness:1,droop:.2,face:0,leaf:'longpine',bark:'barkPlate',tile:1.5,trunk:.29,wander:.008,leafy:.8,variants:5,seed:293,dead:.08},
  whitepine:{...base,make:'whorl',profile:t=>(1-t)**.8*(.66+.34*smooth(0,.2,t))+.04,base:.13,whorls:16,per:5,angle:[92,58],lift:.3,side:.5,plate:1,gaps:.08,lump:.32,leaves:1600,spray:1.06,wideness:1,droop:.12,face:.55,leaf:'softpine',bark:'barkRidge',trunk:.25,variants:5,seed:307,dead:.05},
  spruce:{...base,make:'whorl',profile:t=>(1-t)**.92*(.86+.14*smooth(0,.12,t))+.03,base:.03,whorls:24,per:7,angle:[104,58],lift:.34,side:.44,plate:.55,gaps:0,lump:.09,leaves:1750,spray:.94,wideness:.84,droop:-.42,face:.25,wander:.004,leaf:'spruce',bark:'barkRough',trunk:.17,variants:5,seed:131,dead:0},
  fir:{...base,make:'whorl',profile:t=>(1-t)**.8*(.84+.16*smooth(0,.16,t))+.03,base:.12,whorls:25,per:5,angle:[108,64],lift:.2,side:.46,plate:.7,gaps:.04,lump:.16,leaves:1600,spray:1.36,wideness:.84,droop:-.5,face:.3,wander:.004,leaf:'fir',bark:'barkFurrow',tile:1.6,trunk:.42,variants:4,seed:149,dead:0},
  cypress:{...base,make:'whorl',profile:t=>Math.sin(Math.PI*(.2+.77*t**.74))**.7,base:.02,whorls:30,per:6,angle:[42,16],lift:.1,side:.4,plate:.2,gaps:.02,lump:.2,leaves:1750,spray:.39,wideness:1,droop:.4,face:0,leaf:'juniper',bark:'barkRough',tile:.8,trunk:.09,variants:4,seed:163,dead:0},
};
export const GROWN=Object.keys(KINDS);
/** Individuals per kind on each setting. */
export const variantsOf=(kind,quality)=>quality==='high'?KINDS[kind].variants:quality==='low'?2:Math.min(3,KINDS[kind].variants);
/** Every individual the setting keeps: [{form,variant}], in a fixed order. */
export const roster=quality=>GROWN.flatMap(form=>Array.from({length:variantsOf(form,quality)},(_,variant)=>({form,variant})));
