// Wall and roof finishes of every class, from the palettes. Draws only from the
// building's own finish stream, so near and far shells always agree.
import {hashPoint,hashString,rng,pick,weighted} from '../../core/rng.js';
import {paintOf} from './roofcolour.js';
import {WALLS,ROOFS,ACCENT,rgb,nearest} from './palette.js';
import {WALL,ROOF,mappedWall,mix,luminance,brickColour,stoneColour,stuccoColour,sidingColour,commercialWall,accentColour,houseStyle} from './style.js';

export const finishStream=p=>rng((p.f.seed^0xF1A5)>>>0);
const FLAT=[...ROOFS.membrane,...ROOFS.gravel];

function flatRoof(p,random) {
  // A flat roof with a strong colour all over it is painted metal.
  if (p.tint?.share>.5) return {colour:paintOf(p.tint),code:ROOF.seam};
  const colour=p.seen?nearest(FLAT,p.seen):pick(random,FLAT);
  return {colour,code:luminance(colour)>.3?ROOF.membrane:ROOF.gravel};
}

export function retailPalette(group,random) {
  const brick=random()<(['florida','desert','california'].includes(group)?.08:.45);
  const code=brick?WALL.brick:random()<.72?WALL.eifs:WALL.block;
  const wall=brick?brickColour(random):code===WALL.eifs?(group==='desert' || group==='florida'?stuccoColour(random):commercialWall(random)):commercialWall(random);
  const kind=random(),base=kind<.6?{code:kind<.3?WALL.stone:WALL.brick,colour:kind<.3?stoneColour(random):brickColour(random)}:null;
  return {code,wall,base,accent:accentColour(random),coping:random()<.5?rgb('#4a4742'):mix(wall,rgb('#5d574e'),.6),
    frame:random()<.6?[.05,.048,.045]:[.5,.5,.49],upper:nearest(WALLS.commercial,mix(wall,[1,1,1],.22))};
}
function apartmentFinish(p,random) {
  const g=p.district.group,stuccoLand=['florida','desert','california'].includes(g);
  const lower=stuccoLand?{code:WALL.stucco,colour:stuccoColour(random)}:{code:WALL.brick,colour:brickColour(random)},r=random();
  const upper=stuccoLand?{code:WALL.stucco,colour:r<.5?lower.colour:stuccoColour(random)}:r<.35?lower:r<.68?{code:WALL.lap,colour:sidingColour(random)}:{code:WALL.panel,colour:sidingColour(random)};
  return {lower,upper};
}
/** Towers and offices; all parts of one building share it. */
export function towerFinish(p) {
  const b=p.b,random=rng(hashString(String(b.parentId ?? b.id))^0x77);
  const residential=/apart|residen|dorm|condo/.test(b.kind) || p.f.zone.residential && (p.kind==='midrise' || p.kind==='tower'),height=p.massing.height ?? 20;
  const mat=b.facadeMaterial ?? '';
  let clad,style;
  if (/glass/.test(mat)) style=3;
  if (/brick/.test(mat)) clad=1;else if (/metal/.test(mat)) clad=2;else if (/stone|concrete|marble/.test(mat)) clad=3;
  style??=residential?weighted(random,[[0,5],[8,2],[1,1],[4,height>45?2:.3]]):p.kind==='hotel'?7:
    height>55?weighted(random,[[3,4],[4,3],[1,2.4],[2,1]]):height>24?weighted(random,[[1,3],[2,2],[3,1.6],[4,1.2],[5,.8]]):weighted(random,[[2,3],[1,3],[5,.5],[3,.6]]);
  clad??=residential?weighted(random,[[1,4],[2,2],[3,1.4],[0,1.6]]):weighted(random,[[1,2.6],[2,2.2],[3,3],[0,.8]]);
  const entries=style===3?WALLS.glass:clad===1?[...WALLS.brick,...WALLS.brickTan]:clad===2?WALLS.panel:clad===3?[...WALLS.stone,...WALLS.concrete]:WALLS.commercial;
  const mapped=/^#[\da-f]{6}$/i.test(b.facadeColor ?? '')?rgb(b.facadeColor):null;
  const colour=mapped?nearest(entries,mapped):pick(random,entries);
  return {residential,style,clad,colour,bay:style===3?1.5:style===4?3+random()*1.5:style===2?3+random()*.8:style===5?4.4:style===7?3.9:residential?3.3+random()*.5:2.8+random()*.9,
    floorH:residential || p.kind==='hotel'?3.1:3.75+random()*.25,frame:random()<.6?[.05,.05,.05]:[.4,.4,.4]};
}

/** -> {style (house finishes, all classes), finish (class specific), roof:{colour,code}} */
export function finishOf(p) {
  const random=finishStream(p),g=p.district.group,kind=p.kind;
  const style=houseStyle(p.district,p.model,random,{storeys:p.massing.storeys,roofSeen:p.seen,mapped:mappedWall(p.b),painted:p.tint?.share>.45 && p.tint.cool?paintOf(p.tint):null});
  let finish={};
  switch (kind) {
    case 'strip': case 'retail': case 'bigbox': case 'pad': case 'mainstreet': {
      const pal=retailPalette(g,random);
      finish={pal,roof:flatRoof(p,random),tall:random()<.5};
      if (kind==='mainstreet') {
        const brick=pal.code===WALL.brick || random()<.65;
        finish.front={brick,code:brick?WALL.brick:pal.code,colour:brick?brickColour(random):pal.wall};
      }
      break;
    }
    case 'apartment': finish={pal:apartmentFinish(p,random),roof:flatRoof(p,random),flatChance:random(),hip:random()<p.district.hip+.15};break;
    case 'warehouse': case 'barn': {
      const metal=p.f.area<2600?random()<.65:random()<.25,barnMetal=random()<.6;
      const code=kind==='barn'?(barnMetal?WALL.metal:WALL.batten):metal?WALL.metal:random()<.6?WALL.tilt:WALL.block;
      const colour=code===WALL.metal?pick(random,WALLS.metal):code===WALL.batten?pick(random,WALLS.barn):commercialWall(random);
      finish={code,colour,metal:code===WALL.metal,pal:{...retailPalette(g,random),code,wall:colour,base:null},roof:flatRoof(p,random),
        seam:p.tint?.share>.35?paintOf(p.tint):p.seen?nearest(ROOFS.seam,p.seen):pick(random,ROOFS.seam),band:random()<.4};
      break;
    }
    case 'school': case 'civic': case 'church': {
      const south=['florida','desert','california'].includes(g),code=south && random()<.6?WALL.stucco:random()<.82?WALL.brick:WALL.block;
      const white=random();
      // A strongly coloured roof over the whole block is sloped metal unless the survey says it is flat.
      const painted=p.tint?.share>(p.tint?.cool?.22:.4)?paintOf(p.tint):null;
      finish={painted,code,colour:code===WALL.brick?brickColour(random):commercialWall(random),trim:mix(stoneColour(random),[.6,.58,.53],.5),roof:flatRoof(p,random),
        church:white<.6?{code:WALL.brick,colour:brickColour(random)}:white<.8?{code:WALL.lap,colour:WALLS.siding[0]}:{code:WALL.stone,colour:stoneColour(random)}};
      break;
    }
    case 'parking': finish={colour:random()<.25?brickColour(random):pick(random,WALLS.concrete),roof:{colour:ROOFS.gravel[0],code:ROOF.membrane}};break;
    case 'tower': case 'midrise': case 'office': case 'hotel': {
      const t=towerFinish(p),code=[WALL.eifs,WALL.brick,WALL.panel,WALL.concrete][t.clad],same=random()<.5;
      finish={...t,code,baseCode:same?code:WALL.concrete,baseColour:same?t.colour:stoneColour(random),roof:flatRoof(p,random)};
      break;
    }
    case 'canopy': finish={roof:{colour:p.fuel?ROOFS.membrane[1]:ROOFS.gravel[1],code:p.fuel?ROOF.membrane:ROOF.seam},band:pick(random,ACCENT)};break;
    default: {
      // Rows are built together: one brick, one cornice.
      const row=kind==='rowhouse',together=rng(hashPoint(Math.floor(p.f.x/60),Math.floor(p.f.z/60),17)),rowBrick=brickColour(together),rowTrim=together()<.5;
      const flatHouse=p.flat && !row && kind!=='tripledecker',brick=row && random()<.8;
      const sunny=['desert','california','florida'].includes(g),code=flatHouse && sunny?WALL.stucco:brick?WALL.brick:style.code;
      const colour=flatHouse && sunny && style.code!==WALL.stucco?stuccoColour(random):brick?(random()<.8?rowBrick:style.code===WALL.brick?style.wall:brickColour(random)):style.wall;
      finish={code,colour,rowTrim,roof:flatRoof(p,random)};
    }
  }
  // How sure each choice is, for whoever needs to know: a stated colour, a seen roof, or the habits of the region.
  const stated=mappedWall(p.b),certain={wall:stated?.colour?.length?.9:stated?.clad?.6:p.seen?.35:.25,roof:p.b.roofColor?.85:p.seen?.75:.2};
  return {style,finish,certain};
}
