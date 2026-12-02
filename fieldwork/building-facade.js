import {Color} from '../vendor/three.module.js';

const residential=/^(house|detached|detached_house|semidetached_house|townhouse|terrace|bungalow|cabin|residential|apartments)$/;
const upperGlass=new Color('#526772');
const lowerGlass=new Color('#24292a');
const entryFinish=new Color('#4c4941');
const stairFinish=new Color('#a39b8c');
const paleTrim=new Color('#dedbd0');
const darkTrim=new Color('#4f5250');
const entryGlass=new Color('#465d65');
const profiles={
  house:{bay:3.45,width:1.34,height:1.36,sill:.28,limit:4},
  apartment:{bay:3.15,width:1.59,height:1.49,sill:.27,limit:8},
  business:{bay:3.65,width:2.19,height:1.72,sill:.25,limit:8},
  storefront:{bay:3.35,width:2.46,height:2.55,sill:.12,limit:8},
};

export const hasResidentialUse=footprint=>residential.test(footprint.kind);

// The outline and height come from the caller. The apertures are representative
// even for a mapped house, since the source generally has no facade survey.
export function lowRiseFacade(footprint,area,roof,accessory) {
  if (accessory || footprint.part || footprint.minHeight>.2 || area<45 || area>620) return false;
  if (hasResidentialUse(footprint)) return true;
  return !footprint.kind && Boolean(roof) && area>=70 && area<=280;
}

export function commercialFacade(footprint,area,height) {
  if (footprint.part || footprint.minHeight>.2 || area<70 || area>7000 || height>38 || footprint.outer.length>24) return null;
  if (/^(apartments|hotel)$/.test(footprint.kind)) return 'apartment';
  if (/^(retail|restaurant|supermarket)$/.test(footprint.kind)) return 'storefront';
  if (/^(office|commercial|medical|government|civic|public|school|hospital)$/.test(footprint.kind)) return 'business';
  return null;
}

function windowBays(profile,length,spacingShift,entryClearance) {
  if (entryClearance) {
    const margin=.48, span=length*.5-entryClearance-margin;
    if (span<.85) return [];
    const count=Math.min(Math.ceil(profile.limit*.5),Math.max(1,Math.round(span/profile.bay)));
    const pitch=span/count, width=Math.min(profile.width,pitch*.76);
    const offset=Math.max(-.16,Math.min(.16,spacingShift))*(pitch-width);
    return Array.from({length:count*2},(_,i)=>{
      const base=i<count ? margin : length*.5+entryClearance;
      return [base+(i%count+.5)*pitch+offset,width];
    });
  }
  const width=Math.min(profile.width,length*.29);
  const count=Math.min(profile.limit,Math.max(1,Math.floor((length-1.25)/profile.bay)));
  const pitch=length/(count+1);
  const offset=Math.max(-.21,Math.min(.21,spacingShift))*Math.min(pitch,width);
  return Array.from({length:count},(_,i)=>[pitch*(i+1)+offset,width]);
}

export function emitWindowRow(buffer,windowsMesh,{
  start,end,sign,sill,height,floors,wallColor,spacingShift,ground=null,front=false,style='house',
  detailedFloors=floors,
}) {
  const dx=end[0]-start[0], dz=end[1]-start[1];
  const length=Math.hypot(dx,dz);
  const floorHeight=height/floors;
  if (length<2.7 || floorHeight<1.85) return {windows:0,entry:false};

  const alongX=dx/length, alongZ=dz/length;
  const facingX=sign*alongZ, facingZ=-sign*alongX;
  const point=(distance,y,offset)=>[
    start[0]+alongX*distance+facingX*offset,
    y,
    start[1]+alongZ*distance+facingZ*offset,
  ];
  const trim=style==='storefront' || style==='business' ? wallColor.clone().lerp(darkTrim,.78) : wallColor.clone().lerp(paleTrim,.72);
  const jamb=trim.clone().multiplyScalar(.59);
  const ledge=trim.clone().multiplyScalar(.83);
  const inset=.065;

  let windows=0, entry=false, entryPoint;
  const doorCenter=length*.5;
  const doorHalf=style==='house'?.49:.69;
  if (front && ground && floorHeight>=2.31) {
    const left=doorCenter-doorHalf,right=doorCenter+doorHalf;
    const [x,,z]=point(doorCenter,0,.46);
    const elevation=ground(x,z);
    const bottom=Math.max(sill-.02,elevation+.08);
    const top=bottom+2.07;
    if (bottom-elevation<=.54 && top<sill+floorHeight-.07) {
      entry=true;
      entryPoint=point(doorCenter,bottom,.082);
      const band=(a,b,lo,hi,offset,color)=>buffer.quad(point(a,lo,offset),point(b,lo,offset),
        point(b,hi,offset),point(a,hi,offset),color);
      for (const [a,b] of [[left-.068,left],[right,right+.068]]) band(a,b,bottom,top+.063,.094,trim);
      band(left,right,top,top+.063,.094,trim);
      for (const edge of [left,right]) buffer.quad(point(edge,bottom,.026),point(edge,bottom,.094),
        point(edge,top,.094),point(edge,top,.026),jamb);
      band(left,right,bottom,top,.028,style==='house'?entryFinish:entryGlass);
      band(left,right,bottom,bottom+.18,.032,style==='house'?entryFinish:ledge);
      if (style==='house') {
        band(left+.125,right-.125,top-.69,top-.17,.033,entryGlass);
        band(left+.13,right-.13,top-.43,top-.387,.038,entryFinish);
      } else band(doorCenter-.023,doorCenter+.023,bottom,top,.05,trim);
      band(right-.17,right-.135,bottom+.91,bottom+1.075,.062,paleTrim);
      const treads=Math.max(1,Math.ceil((bottom-elevation)/.18));
      for (let i=0;i<treads;i++) {
        const height=bottom-i*(bottom-elevation)/treads;
        const back=.03+i*.27, front=back+.27;
        const a=left-.10,b=right+.10;
        buffer.quad(point(a,height,front),point(b,height,front),point(b,height,back),point(a,height,back),stairFinish);
        const next=bottom-(i+1)*(bottom-elevation)/treads;
        buffer.quad(point(a,next,front),point(b,next,front),point(b,height,front),point(a,height,front),stairFinish);
        for (const edge of [a,b]) {
          const [x,,z]=point(edge,0,front), [j,,k]=point(edge,0,back);
          buffer.quad(point(edge,Math.min(height,ground(x,z))-.03,front),
            point(edge,Math.min(height,ground(j,k))-.03,back),point(edge,height,back),point(edge,height,front),stairFinish);
        }
      }
    }
  }
  for (let floor=0;floor<detailedFloors;floor++) {
    const kind=style==='storefront' && (!front || floor>0) ? 'business' : style;
    const profile=profiles[kind];
    const entryClearance=entry && floor===0?doorHalf+.32:0;
    for (const [center,width] of windowBays(profile,length,spacingShift,entryClearance)) {
      const left=center-width/2, right=center+width/2;
      const bottom=sill+floorHeight*floor+Math.max(.22,floorHeight*profile.sill);
      if (ground && [left,center,right].some(distance=>{
        const [x,,z]=point(distance,0,.1);
        return bottom<ground(x,z)+.13;
      })) continue;
      windows++;
      const top=bottom+Math.min(profile.height,floorHeight*(kind==='storefront'?.73:.56));
      const outline=[point(left,bottom,.067),point(right,bottom,.067),
        point(right,top,.067),point(left,top,.067)];
      const glazing=[point(left+inset,bottom+inset,.014),point(right-inset,bottom+inset,.014),
        point(right-inset,top-inset,.014),point(left+inset,top-inset,.014)];
      for (let edge=0;edge<4;edge++) {
        const next=(edge+1)%4;
        windowsMesh.quad(outline[edge],outline[next],glazing[next],glazing[edge],edge===2?jamb:trim);
      }
      const [a,b,c,d]=glazing;
      windowsMesh.quad(a,b,c,d,[lowerGlass,lowerGlass,upperGlass,upperGlass],true);
      if (kind==='storefront' || kind==='business') {
        windowsMesh.quad(point(center-.025,bottom,.034),point(center+.025,bottom,.034),
          point(center+.025,top,.034),point(center-.025,top,.034),trim);
      } else {
        const mid=(bottom+top)*.5;
        windowsMesh.quad(point(left,mid-.018,.037),point(right,mid-.018,.037),
          point(right,mid+.018,.037),point(left,mid+.018,.037),trim);
      }
      windowsMesh.quad(point(left-.028,bottom,.071),point(right+.028,bottom,.071),
        point(right+.028,bottom-.048,.071),point(left-.028,bottom-.048,.071),ledge);
    }
  }
  return {windows,entry,entryPoint};
}
