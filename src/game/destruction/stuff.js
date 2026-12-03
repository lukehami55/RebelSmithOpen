// What a building is made of inside, as loose pieces: studs, boards, sheets of drywall, shingles, bricks singly and in
// lumps, blocks of concrete with bars sticking out, corrugated sheet, glass. Plain boxes with colours. Pure.

const shade=(c,k)=>c.map(v=>Math.max(0,Math.min(1,v*k)));
// [shape name, weight, [length],[width],[thickness], colour(s)]
const RAW=[.47,.35,.21],PLY=[.42,.31,.19],PAPER=[.4,.375,.33],GYPSUM=[.47,.46,.43],PINK=[.5,.24,.25],YELLOW=[.45,.36,.13],MORTAR=[.45,.43,.39],CEMENT=[.43,.42,.4],RUST=[.22,.11,.07],STEEL=[.33,.34,.35],DARK=[.1,.095,.09];
export const STUFF={
  wood:[['stud',22,[.5,2.4],[.085,.095],[.038,.042],[RAW,shade(RAW,.85)]],['board',12,[.4,1.5],[.12,.3],[.012,.018],['wall','wall',PLY]],['sheet',9,[.4,1.3],[.3,1.1],[.013,.02],[GYPSUM,PAPER,PLY]],['shingle',15,[.25,.95],[.2,.33],[.012,.022],['roof',['roof',.8]]],['batt',2,[.3,.9],[.3,.4],[.09,.14],[PINK,YELLOW]],['lump',8,[.1,.34],[.08,.26],[.05,.14],[GYPSUM,PLY,DARK]],['brick',3,[.19,.2],[.09,.1],[.057,.06],[[.34,.15,.1]]]],
  brick:[['brick',34,[.19,.21],[.09,.1],[.057,.062],['wall',['wall',.8],['wall',1.15]]],['bricks',12,[.32,.7],[.22,.45],[.1,.11],['wall',['wall',.85]]],['stud',7,[.6,2.2],[.09,.15],[.04,.06],[RAW]],['sheet',5,[.3,.9],[.3,.8],[.014,.03],[PAPER,GYPSUM]],['lump',10,[.08,.3],[.07,.24],[.05,.16],[MORTAR,'wall']],['board',3,[.5,1.6],[.2,.4],[.02,.03],['roof',DARK]]],
  concrete:[['block',20,[.25,.95],[.2,.7],[.12,.32],[CEMENT,shade(CEMENT,.8),['wall',.8]]],['lump',22,[.1,.4],[.09,.32],[.07,.22],[CEMENT,shade(CEMENT,.75)]],['bar',9,[.6,2.1],[.016,.022],[.016,.022],[RUST]],['slab',6,[.8,1.9],[.6,1.3],[.14,.2],[shade(CEMENT,.9)]],['duct',3,[.4,1.5],[.25,.4],[.2,.3],[STEEL]],['sheet',4,[.4,1.2],[.4,1],[.015,.03],[GYPSUM,DARK]]],
  metal:[['corrugated',18,[.7,2.4],[.5,.9],[.02,.035],['wall',['wall',.8],STEEL]],['purlin',10,[.8,2.6],[.14,.2],[.06,.08],[STEEL,RUST]],['batt',4,[.4,1.2],[.4,.8],[.08,.12],[YELLOW,[.55,.55,.52]]],['lump',6,[.1,.35],[.08,.25],[.05,.14],[CEMENT,DARK]],['bar',4,[.5,1.6],[.02,.04],[.02,.04],[STEEL]]],
  glass:[['pane',16,[.25,.9],[.2,.6],[.008,.012],[[.3,.4,.42],[.24,.33,.35]]],['purlin',8,[.6,2.2],[.06,.12],[.05,.09],[STEEL]],['block',9,[.25,.8],[.2,.6],[.12,.28],[CEMENT]],['lump',9,[.1,.35],[.08,.25],[.06,.18],[CEMENT,GYPSUM]],['sheet',6,[.4,1.2],[.4,1],[.015,.03],[GYPSUM]],['duct',3,[.4,1.4],[.25,.4],[.2,.3],[STEEL]]],
};
// What shows on the back of a wall panel, its broken edge, and how thick it is.
export const CORE={
  wood:{back:[.36,.33,.28],rim:[.3,.22,.14],thick:.075,ribs:.41,rib:[.038,.085,RAW],roof:{back:PLY,rim:RAW,thick:.05,ribs:.6,rib:[.038,.14,RAW]}},
  brick:{back:[.5,.47,.42],rim:[.3,.14,.1],thick:.21,ribs:0,roof:{back:PLY,rim:DARK,thick:.07,ribs:.6,rib:[.045,.15,RAW]}},
  concrete:{back:shade(CEMENT,.85),rim:CEMENT,thick:.2,ribs:0,bars:true,roof:{back:shade(CEMENT,.8),rim:CEMENT,thick:.16,ribs:0,bars:true}},
  metal:{back:[.5,.49,.46],rim:STEEL,thick:.06,ribs:1.1,rib:[.06,.14,STEEL],roof:{back:[.5,.49,.46],rim:STEEL,thick:.06,ribs:1.2,rib:[.06,.16,STEEL]}},
  glass:{back:[.2,.21,.22],rim:STEEL,thick:.07,ribs:1.2,rib:[.05,.1,STEEL],roof:{back:shade(CEMENT,.8),rim:CEMENT,thick:.16,ribs:0,bars:true}},
};
export const bulkOf={wood:.2,brick:.3,concrete:.33,metal:.11,glass:.26};

/** One loose piece: {shape, half [l,w,t], boxes:[[cx,cy,cz,hl,hw,ht,colour]]} in its own frame (long, wide, thin). */
export function loosePiece(material,random,tones={}) {
  const list=STUFF[material] ?? STUFF.concrete,total=list.reduce((s,q)=>s+q[1],0);
  let r=random()*total,pick=list[0];
  for (const q of list) {r-=q[1];if (r<=0) {pick=q;break;}}
  const [shape,,L,W,T,colours]=pick,range=([a,b],p=1)=>a+(b-a)*Math.pow(random(),p);
  // Most pieces are small, a few are large.
  const l=range(L,1.7)/2,w=range(W,1.3)/2,t=range(T)/2;
  let c=colours[random()*colours.length|0],k=1;
  if (Array.isArray(c) && typeof c[0]==='string') [c,k]=c;
  if (typeof c==='string') c=tones[c] ?? PLY;
  const tone=shade(c,k*(.72+random()*.5)),boxes=[];
  if (shape==='bricks') { // a lump still held by its mortar
    const rows=Math.max(2,Math.round(w*2/.07)),cols=Math.max(1,Math.round(l*2/.2));
    for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
      if ((j===0 || j===rows-1) && random()<.45) continue;
      const off=(j%2?.05:-.05);
      boxes.push([(i+.5)*.2-cols*.1+off,(j+.5)*.07-rows*.035,0,.094,.03,t,shade(tone,.8+random()*.4)]);
    }
    boxes.push([0,0,0,l*.86,w*.86,t*.86,MORTAR]);
  } else if (shape==='block' || shape==='slab') {
    boxes.push([0,0,0,l,w,t,tone]);
    const bars=1+(random()*3|0);
    for (let i=0;i<bars;i++) {const out=.1+random()*.4;boxes.push([l*(random()<.5?1:-1)+(random()-.5)*.1,(random()-.5)*w*1.6,(random()-.5)*t,out*.6,.008,.008,RUST]);}
  } else if (shape==='corrugated') {
    const n=Math.max(3,Math.round(w*2/.12));
    for (let i=0;i<n;i++) boxes.push([0,(i+.5)/n*w*2-w,(i%2?1:-1)*t*.45,l,w/n*1.02,.005,shade(tone,i%2?1:.86)]);
  } else if (shape==='purlin') {
    boxes.push([0,0,-t,l,w,.005,tone],[0,w,0,l,.005,t,shade(tone,.8)],[0,-w,0,l,.005,t,shade(tone,.9)]);
  } else if (shape==='duct') {
    boxes.push([0,w,0,l,.006,t,tone],[0,-w,0,l,.006,t,shade(tone,.85)],[0,0,t,l,w,.006,tone],[0,0,-t,l,w,.006,shade(tone,.8)]);
  } else if (shape==='sheet') { // paper one side, a broken corner
    boxes.push([0,0,0,l,w,t,tone]);
    if (random()<.6) boxes.push([l*.9,w*(random()-.5),0,l*.35,w*.45,t*.98,shade(tone,.94)]);
  } else boxes.push([0,0,0,l,w,t,tone]);
  return {shape,half:[l,w,Math.max(t,.012)],boxes};
}
