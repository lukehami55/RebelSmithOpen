// Who is on the street and what they put on this morning: twelve grown bodies in about the shares of the country's own census, two
// children, and for each the garments built for it (bench/game-assets/wardrobe.py). An outfit follows the temperature, rain or snow, the
// hour, and where they are; the colours are the plain ones people mostly buy.
import {Color} from 'three';

/** share: of the grown people (weights). age: gait and hair. garments by kind, as people-2.glb names them. */
export const BODIES={
  man1:{share:6.5,age:28,tops:['tee','hoodie','shirt'],coats:['puffer'],legs:['jeans'],shorts:['shorts'],shoes:['runners','boots'],hats:['beanie','cap'],hair:[],hues:['black']},
  man2:{share:4,age:29,tops:['tee','sweater','shirt'],coats:['coat'],legs:['trousers'],shorts:['shorts'],shoes:['sneakers','boots'],shades:true,hair:['short02'],hues:['black','black','ink']},
  man3:{share:11,age:46,heavy:true,tops:['tee','longsleeve','shirt'],coats:['jacket'],legs:['jeans'],shorts:['shorts'],shoes:['boots','runners'],hats:['cap','beanie'],vest:true,hair:['short04'],hues:['brown','pepper','pepper','sand']},
  man4:{share:9,age:26,tops:['tee','hoodie'],coats:['jacket'],legs:['jeans'],shorts:['shorts'],shoes:['runners'],hats:['cap'],suit:'oxfords',hair:['short02'],hues:['brown','light','ink','sand','rust']},
  man5:{share:10,age:39,heavy:true,tops:['longsleeve','polo','hoodie'],coats:['puffer'],legs:['jeans','trousers'],shorts:[],shoes:['boots','sneakers'],hats:['cap','beanie'],vest:true,hair:['short04'],hues:['black','ink']},
  man6:{share:9,age:70,tops:['shirt','sweater','polo'],coats:['coat'],legs:['trousers'],shorts:['shorts'],shoes:['sneakers','oxfords'],hats:['cap'],shades:true,hair:['short04'],hues:['white','grey','pepper']},
  woman1:{share:9.5,age:25,woman:true,tops:['wtee','hoodie','wsweater'],coats:['puffer'],legs:['slimjeans','leggings'],shorts:['wshorts'],dress:['sundress'],shoes:['runners','wboots'],hats:['beanie'],hair:['ponytail01','long01'],hues:['light','sand','blonde','brown','rust']},
  woman2:{share:7,age:33,woman:true,heavy:true,tops:['wtee','wsweater'],coats:['puffer'],legs:['slimjeans','leggings'],shorts:['skirt'],dress:['dress'],shoes:['sneakers'],dressy:'flats',hats:['beanie'],hair:['ponytail01','afro01'],hues:['black','ink']},
  woman3:{share:10,age:31,woman:true,tops:['wtee','hoodie','blouse'],coats:['coat'],legs:['slimjeans','trousers'],shorts:[],dress:['sundress'],shoes:['runners','flats'],dressy:'flats',hats:['beanie'],hair:['long01','ponytail01'],hues:['ink','black','brown']},
  woman4:{share:10,age:50,woman:true,heavy:true,tops:['wtee','wsweater','blouse'],coats:['puffer'],legs:['slimjeans','trousers'],shorts:[],shoes:['wboots','sneakers'],hats:['beanie'],shades:true,hair:['toigo_curled_under_bob'],hues:['sand','light','brown','rust','blonde']},
  woman5:{share:4,age:28,woman:true,tops:['wtee','wsweater'],coats:['coat'],legs:['slimjeans'],shorts:['skirt'],dress:['dress'],shoes:['sneakers','wboots'],hats:['beanie'],shades:true,hair:['toigo_blunt_bob'],hues:['black','black','ink']},
  woman6:{share:9,age:73,woman:true,tops:['blouse','wsweater','wtee'],coats:['coat'],legs:['trousers','slimjeans'],shorts:[],shoes:['sneakers','wboots'],shades:true,hair:['toigo_curled_under_bob'],hues:['white','grey','white']},
  boy1:{child:true,age:10,tops:['tee','hoodie'],coats:['puffer'],legs:['jeans'],shorts:['shorts'],shoes:['runners'],hats:['beanie','cap'],hair:['short02'],hues:['brown','ink','light','sand']},
  girl1:{child:true,age:7,woman:true,tops:['wtee','hoodie'],coats:['puffer'],legs:['slimjeans','leggings'],shorts:[],shoes:['runners'],hats:['beanie'],hair:['ponytail01'],hues:['light','brown','sand','ink']},
};
export const PEOPLE=Object.keys(BODIES).filter(k=>!BODIES[k].child),CHILDREN=Object.keys(BODIES).filter(k=>BODIES[k].child);
const SHORT=new Set(['tee','wtee','polo','sundress']),BARE=new Set(['shorts','wshorts','skirt','sundress','dress']);
const total=PEOPLE.reduce((n,k)=>n+BODIES[k].share,0);
/** One of the grown bodies, by its share; ok refuses some. */
export function someone(R,ok=null) {
  for (let tries=0;tries<12;tries++) {
    let r=R()*total;
    for (const k of PEOPLE) if ((r-=BODIES[k].share)<=0) {if (!ok || ok(k)) return k;break;}
  }
  return PEOPLE.filter(k=>!ok || ok(k))[0] ?? PEOPLE[Math.floor(R()*PEOPLE.length)];
}

const hex=(...list)=>list.map(h=>{const c=new Color(h);return [c.r,c.g,c.b];});
const TOPS=hex(0xe6e3dc,0xe6e3dc,0x29292c,0x2d2d31,0x44464b,0x8b8d90,0xa9abad,0x222b45,0x222b45,0x4a4c38,0x5b2028,0x2c4537,0x9db3cc,0x54708f,0xb09a7b,0xd6cab4,0x86472f,0xc49a9a,0x2f585e);
const SHIRTS=hex(0xe9e8e4,0xe9e8e4,0xa9bcd2,0x7f99b8,0x3c4a63,0x5a6070,0xc9b9a0,0x6b2d33),COATS=hex(0x292a2d,0x303236,0x3b3e44,0x28344e,0x303c56,0x3a3f2f,0x4c1f27,0x3f434a,0x6f6a60,0x234148);
const WOOL=hex(0x29292c,0x3a3b40,0x55565a,0x846a4f,0x28324c,0x4a3f3b),CANVAS=hex(0x55553e,0x3a3d41,0x6a5138,0x2e3951,0x6e6148,0x3c4338);
const JEANS=hex(0x2a3850,0x35496a,0x4b6488,0x67809c,0x252b3a,0x29292d),TROUSERS=hex(0x8f7c60,0x3b3d43,0x293247,0x29292c,0x6a6c70,0x5a4c3c),SHORTS=hex(0x8f7c60,0x2a3145,0x55585c,0x1d1e22,0x5a5d45,0x6f86a0);
const SPORT=hex(0x27282c,0x27282c,0x22304a,0x3f4348,0x5a2433),DRESSES=hex(0x1d2030,0x24304c,0x5c232c,0x7d8f80,0xd9cfbd,0x8b5a4c,0x38424d),SUITS=hex(0x1c2233,0x26282d,0x3b3e45,0x4b4f58);
const TRAINERS=hex(0xdedcd6,0xdedcd6,0x9a9c9e,0x26272b,0x2c3850),LEATHER=hex(0x3f2a1d,0x17130f,0x5a4028,0x221a15),HATS=hex(0x2a2b2e,0x34363b,0x222b45,0x55202a,0x86888b,0xcdc3b0,0x3b4a35);
const JOGGING=hex(0xd84b2a,0x2b6cb0,0x1d1d20,0xe6e3dc,0x5d6a72,0xc7d22d,0x20384f);
const HAIR=Object.fromEntries(Object.entries({black:0x14100e,ink:0x241812,brown:0x452d1e,light:0x6c4b32,sand:0x8c6c48,blonde:0xb5945f,rust:0x5c3524,pepper:0x5d564f,grey:0x8d8983,white:0xcac6bf}).map(([k,v])=>[k,hex(v)[0]]));
const WHITE=[1,1,1];
const pick=(R,list)=>list[Math.floor(R()*list.length)];
const vary=(R,c,k=.14)=>{const s=1-k+R()*2*k;return c.map(v=>Math.min(1,v*s));};

/**
 * One person's clothes for the day: {wear:[garments], top,bottom,shoes,hair,skin,coat,hat: colours (linear)}.
 * temp in C; wet, snow 0..1; hour 0..24; setting 0 country .. 3 downtown; jog: out for a run; office, labour: on a working day.
 */
export function dressFor(type,{temp=20,wet=0,snow=0,hour=12,weekend=false,setting=1,jog=false,R=Math.random}={}) {
  const b=BODIES[type],wear=[],out={type,wear},felt=temp-(wet>.4?3:0)+(R()-.5)*3,work=!weekend && hour>=6.5 && hour<18.5;
  const chance=k=>R()<k,has=n=>[...b.tops,...b.shoes,...b.legs,...(b.shorts ?? [])].includes(n);
  out.skin=vary(R,WHITE,type==='man1' || type==='woman2'?.24:.09);out.hair=vary(R,HAIR[pick(R,b.hues)],.2);out.coat=pick(R,COATS);out.hat=pick(R,HATS);out.shoes=pick(R,TRAINERS);
  const hair=b.hair.length?pick(R,b.hair):null;
  const sleeves=b.tops.filter(t=>!SHORT.has(t)),tees=b.tops.filter(t=>SHORT.has(t));
  if (jog) {
    // Runners wear little even in the cold: a layer at the top, bare legs till it freezes.
    const cold=temp<6 && sleeves.length,top=cold?has('longsleeve')?'longsleeve':has('hoodie')?'hoodie':sleeves[0]:tees[0] ?? b.tops[0];
    wear.push(top,b.legs.includes('leggings')?'leggings':b.shorts[0] ?? b.legs[0],has('runners')?'runners':b.shoes[0]);
    out.top=pick(R,JOGGING);out.bottom=pick(R,SPORT);out.shoes=pick(R,[...TRAINERS,...JOGGING.slice(0,3)]);
    if (temp<4 && b.hats?.includes('beanie')) wear.push('beanie');else if (temp>16 && b.hats?.includes('cap') && chance(.3)) wear.push('cap');
    if (hair) wear.push(b.woman && b.hair.includes('ponytail01')?'ponytail01':hair);
    return out;
  }
  const suit=b.suit && work && felt>2 && chance([.01,.03,.14,.34][setting]);
  const labour=b.vest && work && hour<17 && chance(.1),coat=!suit && !labour && (felt<8?true:felt<14?chance(.55):felt<18 && wet>.35 && chance(.4));
  if (suit) {wear.push('suit',b.suit);out.top=pick(R,SUITS);out.bottom=out.top;out.shoes=pick(R,LEATHER);if (hair) wear.push(hair);return out;}
  const dress=b.dress && felt>(b.dress[0]==='sundress'?21:15) && chance(b.dress[0]==='sundress'?.3:.32);
  if (labour) {
    wear.push(sleeves.includes('longsleeve')?'longsleeve':b.tops[0],'vest','jeans','boots');
    if (felt>24 && tees.length) wear[0]=tees[0];
    out.top=pick(R,[TOPS[2],TOPS[4],TOPS[7],TOPS[9]]);out.bottom=pick(R,JEANS);out.shoes=LEATHER[2];
  } else if (dress) {
    wear.push(b.dress[0],b.dressy ?? b.shoes[0]);
    out.top=pick(R,DRESSES);out.bottom=out.top;out.shoes=b.dressy?pick(R,LEATHER):TRAINERS[0];
  } else {
    // Under a coat a jumper or a shirt; a hooded top goes over nothing and under nothing.
    const warm=coat?sleeves.filter(t=>t!=='hoodie'):sleeves,short=tees.length && (coat?felt>4 && chance(.35) || !warm.length:felt>=10 && chance(Math.min(.95,Math.max(.06,(felt-12)/10))) || !warm.length);
    // Nobody in a jumper in the heat.
    const top=short || felt>21 && tees.length?pick(R,tees):pick(R,warm.length?warm:sleeves);
    // Skin stays covered in the cold whatever the luck of the draw.
    wear.push(!coat && temp<10 && SHORT.has(top) && sleeves.length?sleeves[0]:top);
    const legs=felt>17 && b.shorts?.length && chance(Math.min(.62,(felt-16)/(work && setting>1?30:13)))?pick(R,b.shorts):pick(R,b.legs);
    wear.push(legs);
    out.top=vary(R,pick(R,wear[0]==='shirt' || wear[0]==='blouse' || wear[0]==='polo'?SHIRTS:TOPS));
    out.bottom=vary(R,pick(R,legs==='trousers' || legs==='skirt'?TROUSERS:legs==='leggings'?SPORT:legs==='shorts'?SHORTS:JEANS));
    const boot=b.shoes.find(s=>/boots/.test(s)),shoe=boot && !BARE.has(legs) && (snow>.15 || felt<4 && chance(.6) || chance(.18))?boot:legs==='trousers' && b.shoes.includes('oxfords') && chance(.5)?'oxfords':pick(R,b.shoes.filter(s=>s!==boot || b.shoes.length===1));
    wear.push(shoe);
    if (/boots|oxfords|flats/.test(shoe)) out.shoes=pick(R,LEATHER);
    if (coat) {
      const c=pick(R,b.coats);wear.push(c);
      out.coat=pick(R,c==='coat'?WOOL:c==='jacket'?CANVAS:COATS);
    }
  }
  const beanie=b.hats?.includes('beanie') && hair!=='afro01',cap=b.hats?.includes('cap');
  if (beanie && felt<9 && chance(felt<0?.75:felt<5?.5:.25)) wear.push('beanie');
  else if (cap && !dress && (labour || chance(felt<5?.12:.24))) {wear.push('cap');if (labour) out.hat=TOPS[2];}
  if (b.shades && wet<.2 && hour>8.5 && hour<17.5 && chance(felt>16?.3:.12)) wear.push('glasses');
  if (hair) wear.push(hair);
  return out;
}

/** The same clothes, plain and by number, for modes that only give a shirt and a hair colour. */
export function plainDress(type,{shirt=[.4,.4,.4],hair=null,id=0}={}) {
  const b=BODIES[type],k=Math.abs(Math.floor(id)),long=b.tops.filter(t=>!SHORT.has(t) && t!=='hoodie'),top=long.length?long[k%long.length]:b.tops[0];
  return {type,wear:[top,b.legs[(k>>2)%b.legs.length],b.shoes[(k>>1)%b.shoes.length],...(b.hair.length?[b.hair[k%b.hair.length]]:[])],top:shirt,
    bottom:JEANS[k%JEANS.length],shoes:LEATHER[k%LEATHER.length],hair:hair?HAIR[b.hues[k%b.hues.length]].map((v,i)=>v*Math.min(1.3,hair[i]+.25)):HAIR[b.hues[0]],skin:WHITE,coat:COATS[k%COATS.length],hat:HATS[k%HATS.length]};
}
/** What two people must not share if they are not to look like twins. */
export const looksLike=d=>{const outer=d.wear.find(g=>BODIES[d.type].coats.includes(g)),c=outer?d.coat:d.top;return d.type+(outer ?? d.wear[0])+c.map(v=>Math.round(v*24)).join();};

const COAT=new Set(Object.values(BODIES).flatMap(b=>b.coats));
/** Which of a body's groups of triangles show in an outfit, one bit each. groups: [name, kind, covered by (1 coat, 2 knit hat, 4 cap), hides]. */
export function shown(groups,wear) {
  let mask=0;
  const over=(wear.some(g=>COAT.has(g))?1:0)|(wear.includes('beanie')?2:0)|(wear.includes('cap')?4:0);
  const hides=new Set(groups.filter(g=>wear.includes(g[0])).flatMap(g=>g[3].split(',')));
  groups.forEach(([name,kind,cover],i)=>{if (kind==='skin'?name==='skin' || !hides.has(name):wear.includes(name) && !(cover&over)) mask+=2**i;});
  return mask;
}
/** An outfit on somebody else's body: the same garments where they have them, else the nearest thing. For shadows. */
export function onto(type,wear) {
  const b=BODIES[type],from=wear.filter(g=>[...b.tops,...b.legs,...b.shorts,...b.coats,...(b.dress ?? []),...b.shoes,...b.hair,...(b.hats ?? [])].includes(g)),any=list=>list.some(g=>from.includes(g));
  const coat=wear.some(g=>COAT.has(g)),bare=wear.some(g=>BARE.has(g));
  if (!any([...b.tops,...(b.dress ?? [])])) from.push(b.tops[0]);
  if (!any([...b.legs,...b.shorts,...(b.dress ?? [])])) from.push(bare && b.shorts.length?b.shorts[0]:b.legs[0]);
  if (!any(b.shoes)) from.push(b.shoes[0]);
  if (coat && !any(b.coats)) from.push(b.coats[0]);
  if (b.hair.length && !any(b.hair)) from.push(b.hair[0]);
  return from;
}
const byte=v=>Math.round(Math.sqrt(Math.max(0,Math.min(1,v)))*255);
/** A colour in one float: square roots of linear, eight bits each (the crowd's vertex shader takes it apart). */
export const packed=c=>byte(c[0])*65536+byte(c[1])*256+byte(c[2]);
