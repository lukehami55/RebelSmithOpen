// Shader pieces shared by every vegetation material, so all tiers are lit, tinted
// and faded by exactly the same code.
import {look,tone} from '../../core/look.js';
/** What a leaf gives back under the street camera (core/look.js TONES). */
const LEAF_TONE=tone.leaf===1?'':`*mix(1.,${tone.leaf.toFixed(3)},vegLeaf)`;

// Used to recover nominal height from the fitted atlas extents for seasonal exposure.
export const TREE_REFERENCE=12;
/** Metres along the ground from the eye to where a bush of this height throws its whole shadow; at FAINTER times as many it throws none. */
export const shrubWhole=height=>80+45*Math.min(3,height),FAINTER=1.6;
/** Of the cards of a bare plant, those whose hash is under this (less a little, for the fade) stay, for their twigs; and grow this much
 *  inward from the crown's edge, so that every spray springs from the end of its limb. */
export const BARE_KEEP='.65';
/** (Cards already grown to stand for others reach as far as they need.) */
export const BARE_GROWN='float vegBareGrown(float s) {return max(s,min(s*1.65,1.75));}\n';
// How much of a texel twigs must fill to be cut out, near by, and the side of their mask (textures.js).
const TWIG_CUT='.3',TWIG_SIDE=256;
export const TWIG_COVER=`
#ifndef TWIG_FILL
#define TWIG_FILL 1.15
#endif
/** Texels of the twig mask across one pixel. */
float vegFoot(vec2 uv) {return max(length(dFdx(uv)),length(dFdy(uv)))*${TWIG_SIDE}.;}
/** How much of a pixel twigs cover: cut from the mask near by, further off the share of the pixel they fill, for they are thinner than it. */
float vegTwigCover(float twigs,float foot) {
  float c=min(1.,twigs*TWIG_FILL),far=c;
  return mix(clamp((twigs-${TWIG_CUT})/max(.45*foot,.06)+.5,0.,1.),far,smoothstep(.6,1.5,foot));
}
`;
/** Of the sprays (sprays.js) every twig is there: they hide just what they fill. Defined before TWIG_COVER. */
export const TWIG_FILL='#define TWIG_FILL 1.\n';
/** How a bare grown tree is drawn. Its twigs are finer than a pixel from ten metres on: cut out or thrown as a grain of dots they are blue
 *  specks that crawl. So they are laid over what is behind them, each card by the share it hides, near model and far quad alike, after all that
 *  is solid, and leave no depth. In any order it comes to the same: one twig is as brown as the next. Of its leaf cards this share stands. */
export const BARE_SHARE='.95';
/** Wood thinner than a pixel is drawn a pixel wide and as faint as it is thin. px: a pixel, r: half the width there is. -> half the width drawn, its share. */
export const WIRE='vec2 vegWire(float r,float px) {float w=max(r,.62*px);return vec2(w,r/w);}\n';

// Instances are read straight from InstancePacket rows (STRIDE 12).
export const INSTANCE=`
attribute vec4 iPlace;
attribute vec4 iScale;
attribute vec4 iTint;
`;

// Tier visibility. Distances are stretched for tall plants and shortened for small
// ones; lod.js computes the same number when it fills the instance lists.
export const FADE_VERTEX=`
uniform vec3 uEye;
uniform vec4 uRange;
uniform vec2 uSize;
float vegStretch(float scaleY) {return clamp(uSize.x*scaleY/uSize.y,.5,1.3);}
// The leaves of a small plant are as large as a tall one's: its cards leave no sooner (lod.js picks by the same).
float vegReach(float scaleY) {return max(1.,vegStretch(scaleY));}
vec2 vegFade(float d) {
  return vec2(uRange.y>0.?smoothstep(uRange.x,uRange.y,d):1.,uRange.w>0.?1.-smoothstep(uRange.z,uRange.w,d):1.);
}
`;

// Detail by distance. Every plant is one model whose cards leave in order of rank (shape.js) as it recedes; the cards that stay grow
// (uDetail.z) to keep its leaf mass, and the outline, the light and the sway are those of the near model at every distance. Leaving, a card
// folds into the point it grows from over its own share of distance, so in no frame does more than a sliver change.
// uDetail: (distance of full detail, how fast it thins, how much the rest grows, least share kept); x 0: a model of fixed detail.
export const FOLD=BARE_GROWN+`
attribute vec4 vegRoot;
attribute float vegRank;
uniform vec4 uDetail;
float vegKeep(float d) {return uDetail.x>0.?clamp(pow(uDetail.x/max(d,uDetail.x),uDetail.y),uDetail.w,1.):1.;}
float vegGrown(vec2 fade,float keep,float scaleY,float limb,float leaf) {
  float k=keep*1.28,s=smoothstep(0.,1.,(k-vegRank)/(k*.22+.002));
  if (leaf>0.) {
    s*=pow(keep,-uDetail.z);
    if (fade.x<1. || fade.y<1.) {
      float r=fract(sin(dot(vegRoot.xyz,vec3(12.9898,78.233,37.719)))*43758.5453);
      s*=smoothstep(0.,1.,(fade.x*1.6-r)/.6)*smoothstep(0.,1.,(fade.y*1.6-(1.-r))/.6);
    }
  }
  // Wood: the impostor's trunk stands where this one is; this one thins to nothing within it.
  else s*=fade.y;
  // Over a walk or a lane the low clumps are pruned, with the limbs that bore them.
  if (limb>0. && vegRoot.w>=2.) s*=smoothstep(-.35,.15,(vegRoot.w-2.)*scaleY-limb);
  return s;
}
`;

// The season of one plant, from the shared env uniforms (render/season.js) and its instance seed (species.js seasonSeed: class + random):
// x the share of its leaves still on, y how far they have turned. Each plant keeps its own place in the turn and the fall; evergreens never move.
export const SEASON=`
uniform float uAutumn;
uniform float uLeaf;
uniform float uBloom;
vec2 vegSeason(float code,float height) {
  float c=floor(code),r=fract(code);
  if (c<.5) return vec2(1.,0.);
  // One tree in a dozen, an ash, a sick one, one on a dry spot, is weeks ahead and stands bare beside full ones.
  r-=.35*(1.-smoothstep(0.,.1,r));
  // Exposed tall crowns turn earlier. Preserve the summer and winter
  // endpoints across the colour, depth and shadow passes.
  float exposure=smoothstep(6.,22.,height)-.5;
  // uAutumn and uLeaf are how far all the trees of the place have got; one tree goes through its own turn in a third of that way. Oaks are
  // the last to turn and to drop. Each kind's place as the leaf records have it (render/season-climate.js).
  float turn=clamp(r-exposure*.12+(c==4.?.2:c==5.?.04:c==6.?0.:c==7.?.1:-.05),0.,1.)*.66;
  float turned=smoothstep(turn,turn+.34,uAutumn);
  float shed=clamp(r-exposure*.09+(c==4.?.155:c==6.?-.04:0.),0.,1.)*.66;
  // (The first to drop keep a few until the others go too.)
  float leaf=max(1.-smoothstep(shed,shed+.34,1.-uLeaf),.2*smoothstep(.3,.7,uLeaf));
  // Young oaks (and beeches) hold some dead leaves all winter, old ones hardly ever; desert leaflets drop only half.
  if (c==4.) leaf=max(leaf,.42*smoothstep(.7,.8,r-.2*smoothstep(7.,15.,height))*smoothstep(.6,1.,uAutumn));
  if (c==7.) leaf=max(leaf,.45);
  // Grasses go to straw and stand all winter, a little thinner.
  if (c==8.) leaf=max(leaf,.94-.3*r);
  // Pears, cherries and crabapples flower on bare wood before they leaf.
  if (c==5. || c==6.) leaf=max(leaf,uBloom*.85);
  return vec2(leaf,turned);
}
// No crown turns or drops all at once. ahead: how much further a part of it is than the whole (0 as far; in full leaf or bare all agree).
vec2 vegWithin(vec2 s,float ahead) {return clamp(s+4.*s*(1.-s)*vec2(-ahead,ahead),0.,1.);}
// The top has the wind and the first frosts; then it goes by boughs (patchy, -1..1) and by sprays (own, 0..1).
float vegAhead(float up,float patchy,float own) {return .75*(up-.62)+.2*patchy+.45*(own-.5);}
// How much of what lies on open ground a crown still has. Wind and sun clear one within a day or two of a fall, the ground takes weeks:
// most days with snow about the woods stand dark over it, patches left on evergreen boughs and next to none on bare twigs.
// fresh: snow of this hour lies on every twig until wind and sun have had it.
float vegSnowHold(float code,float leaf,float fresh) {return mix(code<1.?.47:mix(.12,.27,1.-leaf),code<1.?.72:mix(.34,.68,1.-leaf),fresh);}
// Needles show beneath snowy boughs. Thin bare sprays hold a dusting,
// with bark visible even when the open ground is completely white.
float vegSnowRetention(float code,float ao,float up,float fresh) {
  float openSky=smoothstep(.32,.94,ao)*smoothstep(.0,.72,up);
  return mix(code<1.?mix(.24,.86,openSky):mix(.18,.62,openSky),code<1.?mix(.4,.97,openSky):mix(.55,.93,openSky),fresh);
}
`;
// Leaves dropping in patches of a few, card by card; what is left of a card is its twigs (the surface texture's alpha, paint.js).
// -> (leaf cover, twig cover) of a texel. Shared by the colour and the depth pass, so they never disagree.
// foot = vegFoot(uv), taken by the caller before any branch: a derivative inside one makes the compiler run every branch for every pixel.
export const SHED=`
float vegShedHash(vec2 p) {p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vegShedNoise(vec2 p) {vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(vegShedHash(i),vegShedHash(i+vec2(1.,0.)),f.x),mix(vegShedHash(i+vec2(0.,1.)),vegShedHash(i+1.),f.x),f.y);}
${TWIG_COVER}vec2 vegShed(float leafCover,float twigs,float foot,vec2 uv,float on,float card) {
  if (on>=.999) return vec2(leafCover,0.);
  // From the tip inwards (v: 1 at the foot): what is left hangs by the bough. A patch at the tip of a bare one, whose twigs are finer than a
  // pixel, hung free in the sky.
  uv.y-=floor(uv.y*.9999);// (each of the tufts of a bush by itself, model.js boughs)
  float n=mix(vegShedNoise(uv*4.+card*37.),1.-uv.y,.7),kept=smoothstep(n-.08,n+.08,on*1.16-.08);
  return vec2(leafCover*kept,vegTwigCover(twigs,foot)*(1.-kept));
}
`;
// Bare twigs by class: grey-brown, red maples and the flowering trees redder. The light comes through a bare crown: little of it is shaded.
export const TWIG=`
uniform float uMoss;
// Moss and lichen on the bark of the rainy Northwest, seen once the leaves are down.
vec3 vegMossy(vec3 bark) {return mix(bark,vec3(1.02,1.12,.5)*(.02+dot(bark,vec3(.3,.6,.1))),uMoss*.48);}
vec3 vegTwigTone(float code) {float c=floor(code);return vegMossy((c==2.?vec3(.053,.0465,.0378):c==5.||c==6.?vec3(.0484,.044,.0347):vec3(.0515,.049,.041))*(.8+.4*fract(code)));}
float vegBareAo(float ao,float twig) {return mix(ao,.45+.55*ao,twig);}
`;
// Autumn colour by class: the leaf's own light, turned to its palette; as they fall the last ones brown. Spring leaves come out pale.
export const TURN=`
vec3 vegTurn(vec3 leafy,float code,vec2 s,float patchy,float own,float ao) {
  float c=floor(code),r=fract(code);
  // Not turned, in full leaf, no blossom: every step below gives back the leaf as it is.
  if (c<.5 || s.y<=0. && s.x>=.9 && uBloom<=0. && uLeaf>=1.) return leafy;
  float flush=clamp(.65*patchy+.95*(ao-.68),-1.,1.);
  // Dull, as a whole crown is: beside the bright leaves of a close-up it holds shade, brown edges and leaves still green. Every tree has its
  // own place between the three tones of its kind, and its sprays lie about it, the sunny ones further on: maple gold to orange to red, red
  // maple orange to scarlet to wine, the yellow kinds lemon to gold to rust, oak tan to russet to brown.
  float tone=clamp(fract(r*7.31)*.8+.1+.95*(own-.5)+.2*flush,0.,1.)*2.;
  vec3 hue=c<1.5?mix(mix(vec3(.74,.55,.15),vec3(.74,.36,.11),min(tone,1.)),vec3(.55,.18,.095),max(tone-1.,0.))
    :c<2.5?mix(mix(vec3(.7,.43,.13),vec3(.62,.19,.095),min(tone,1.)),vec3(.42,.105,.09),max(tone-1.,0.))
    :c<3.5?mix(mix(vec3(.62,.57,.17),vec3(.7,.49,.13),min(tone,1.)),vec3(.47,.28,.115),max(tone-1.,0.))
    :c<4.5?mix(mix(vec3(.48,.34,.14),vec3(.42,.23,.105),min(tone,1.)),vec3(.31,.185,.095),max(tone-1.,0.)):c<5.5?mix(vec3(.5,.15,.11),vec3(.36,.12,.14),r):c<6.5?vec3(.7,.45,.13):c<7.5?vec3(.5,.5,.18):c<8.5?mix(vec3(.66,.5,.27),vec3(.56,.38,.19),r)
    // Brush: olive, dull gold and leather, one in ten a rusty red.
    :r>.9?vec3(.4,.19,.12):mix(mix(vec3(.42,.42,.16),vec3(.58,.44,.14),min(tone,1.)),vec3(.46,.31,.12),max(tone-1.,0.));
  if (c!=8.) hue=mix(hue,vec3(.3,.19,.095),(1.-s.x)*.45);
#ifdef VEG_GROWN
  // The light on them and their shine are added apart (LIGHT): the leaf itself is a little deeper.
  // Photographs of autumn, tone by tone: gold and olive as strong as they come, orange and red duller than one takes them for.
  hue=mix(vec3(dot(hue,vec3(.2126,.7152,.0722))),hue,mix(1.22,.98,smoothstep(1.4,2.6,hue.r/max(hue.g,.01))))*.95;
#endif
  float light=dot(leafy,vec3(.2126,.7152,.0722))*3.05*(1.+flush*.15);
  // Not all at once inside one crown: the outer, sunnier leaves first.
  vec3 turned=mix(leafy,hue*light,smoothstep(.18,.82,s.y+flush*.17));
  // What an oak or a beech still holds by midwinter the weather has bleached to straw and buff.
  if (c==4.) turned=mix(turned,vec3(.45,.27,.15)*light*1.15,(1.-uLeaf)*(1.-s.x)*.9);
  // Young leaves are thin and yellow-green, on every tree of the place until weeks after it is full, on the early ones first.
  float young=(1.-step(.05,uAutumn))*max(1.-smoothstep(.2,.9,s.x),smoothstep(1.,.955,uLeaf)*(.6+.4*r));
  turned*=mix(vec3(1.),vec3(1.05,1.04,.73),young);
  if ((c==5. || c==6.) && uBloom>0.) turned=mix(turned,(c==6.?vec3(.78,.46,.56):vec3(.8,.8,.74))*(.72+.27*flush),uBloom*smoothstep(-.2,.5,flush+.3));
  return turned;
}
`;

// Sprays seen edge-on are streaks, not leaves: they thin out as they turn. The outline is read as coverage, not cut.
export const SPRAY=`
float vegCover(float a,vec2 uv,float square) {
  vec2 x=dFdx(uv),y=dFdy(uv);
  float turned=2.*abs(x.x*y.y-x.y*y.x)/max(dot(x,x)+dot(y,y),1e-12);
  float cut=.5+square*.7*smoothstep(.78,.36,turned);
  return clamp((a-cut)/max(fwidth(a),.02)+.5,0.,1.);
}
`;

/** The same for the sprays of a grown tree, whose mips keep their true alphas. Leaves larger than a pixel are cut out; finer ones, and needles
 *  sooner, cover the share of it they fill. salt: each card's own; with it goes a grain of the card's own, or cards behind one another would
 *  fill the same samples and the sky would show between them in dots. */
export const LEAF_COVER=`
// (Texels of the picture across one pixel.)
float vegSpan(vec2 uv) {float foot=sqrt(max(dot(dFdx(uv),dFdx(uv)),dot(dFdy(uv),dFdy(uv))))*512.;return foot;}
// It lies on the card, in grains of a pixel or two, and goes along with it: one that stayed on the screen was thrown anew at every step. Each
// card comes to the next size of grain at a distance of its own.
float vegGrain(vec2 uv,float salt) {
  vec2 q=fract((floor(uv*512.*exp2(-floor(log2(max(vegSpan(uv),1.))+salt+.5)))+salt*197.)*vec2(.1031,.1030));
  q+=dot(q,q.yx+33.33);return fract((q.x+q.y)*q.x)-.5;
}
float vegFine(vec2 uv,float needles) {
  float foot=vegSpan(uv);
  return mix(smoothstep(8.,40.,foot)*.75,smoothstep(1.5,8.,foot),needles);
}
// Seen at a steep slant a card's leaves are drawn out into strokes, and edge-on it is a streak: it goes, over some six degrees, which are metres
// of anybody's way. (The other half of it, bent the other way, stands.) Not evenly, or its leaves would hang there like glass: from the tip in.
float vegEdge(vec2 uv,float salt) {
  vec2 x=dFdx(uv),y=dFdy(uv);
  float on=clamp((2.*abs(x.x*y.y-x.y*y.x)/max(dot(x,x)+dot(y,y),1e-12)-.56-.14*salt)*7.+.5,0.,1.);
  return clamp((on*1.4-1.2+uv.y-floor(uv.y*.9999)-.1*sin(uv.x*31.+salt*19.))*6.+.5,0.,1.);
}
float vegLeafCover(float a,vec2 uv,float square,float needles,float salt) {
  float fine=vegFine(uv,needles);
  return mix(vegCover(a,uv,0.),clamp((a*(1.2+.2*needles)+((salt-.5)*.3+vegGrain(uv,salt)*.2)*smoothstep(.04,.3,a)-.5)*mix(1.6,1.1,needles)+.5,0.,1.),fine)*mix(1.,vegEdge(uv,salt),square);
}
`;

// Sky light as six directions measured once from scene.environment (ambient.js):
// per-pixel environment lookups cost a third of the foliage pass on integrated graphics.
export const AMBIENT=`
uniform vec3 uSky[6];
vec3 vegSky(vec3 n) {
  vec3 q=n*n;
  return q.x*(n.x<0.?uSky[1]:uSky[0])+q.y*(n.y<0.?uSky[3]:uSky[2])+q.z*(n.z<0.?uSky[5]:uSky[4]);
}
`;

// Leaf lighting: wrapped diffuse on a bent normal, light through the leaf toward
// the viewer, occlusion by depth in the crown, and a floor so nothing goes black.
/** How light the leaves of trees and bushes are, near and far alike: the one number to set when the camera's exposure changes. It scales all
 *  they send to the eye, so colour, glints and the depth of a crown stay as they are. */
export const LEAF_LIGHT=1;
/** A fresh green leaf: how much paler it is than its colour, in the light of the sky and in the sun, and how much lighter than leaves that are not. */
const FRESH=['.05','.0','1.19'];
export const LIGHT=`
vec3 vegThrough=vec3(0.);
// Whether a leaf is fresh and green (1), or turning, dry, silver, or of a country where what nobody waters is straw (0). Needles, waxy and set close: half.
uniform vec4 uRest;
float vegNeedly=0.,vegIsFresh=0.;
// What comes through a leaf against what comes off it; asked once a pixel, when its colour is known.
vec3 vegFilter(vec3 c) {
#ifdef VEG_GROWN
  vegIsFresh=clamp((c.g-max(c.r,c.b))/max(c.g,1e-4)*7.-.84,0.,1.)*(1.-.5*vegNeedly)*(1.-smoothstep(.5,1.,uRest.w));
  // (Fresh: as measured on 850 summer leaves of broad-leaved trees, rather more red and green and hardly any blue.)
  return mix(vec3(.81,.86,.54),vec3(1.22,1.29,.2),vegIsFresh);
#else
  return vec3(1.34,1.16,.58);
#endif
}
float vegAo=1.;
float vegLeaf=0.;
// Of grown trees: how deep a leaf lies among those about it (0 the first the light comes to, 1 the last), how it lies to the eye, and how far
// leaves are finer than the pixel (1: nothing to be told apart).
float vegBury=.5;
vec3 vegFace=vec3(0.,0.,1.);
float vegFine_=1.;
// How far one card stands for many twigs, whose leaves lie every way (1: altogether).
float vegMany=1.;
// Which leaves of it catch the light: nine or none, one in the mean.
float vegGlint=1.;
// How far its skin shines: a leaf 1, a needle less, for it is round and thin.
float vegGloss=1.;
// How far the sun gets down to this place of a bark.
float vegSunny=1.;
// Of a far picture: how much of the sun this leaf has, against the leaves about it.
float vegShine=1.;
// How much more a crown lets through right before the sun.
float vegGlow=4.;
// The share of the pixel that is bare twigs: round sticks lying every way, lit alike on every side of the crown.
float vegSticks=0.;
vec3 vegIrradiance=vec3(0.);
uniform vec3 uMinAmbient;
uniform float uNight;
// How much of its colour a leaf keeps, in the light of the sky, in what it lets through (TONES.leafhue, core/look.js) and where the sun is on it (sunhue).
// A summer leaf keeps nearly all: vegColour has it as measured already, and to pale it here again made woods grey. The others stay as they were (vegIsFresh).
${[['vegPale',tone.leafhue],['vegSunned',tone.sunhue]].map(([name,hue])=>`vec3 ${name}(vec3 c) {return ${hue===1?'c':`mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),mix(${(1-hue).toFixed(3)},${name==='vegPale'?FRESH[0]:FRESH[1]},vegIsFresh)*vegLeaf)`};}`).join('\n')}
// Evergreens and shrubs are lighter beside the road in photographs than one number for all leaves makes them (code: vegSeason's class).
float vegLight=1.;
float vegKind(float code) {vegNeedly=step(0.,code)*step(code,.999);return code<0.?1.:code<1.?float(${tone.needle}):code>=9.?float(${tone.brush}):1.;}
float vegBright() {return mix(mix(${tone.bark.toFixed(2)},1.,step(.01,vegSticks)),float(${LEAF_LIGHT*tone.leaf})*vegLight*mix(1.,${FRESH[2]},vegIsFresh),vegLeaf);}
void RE_Direct_Veg(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,
    const in vec3 geometryClearcoatNormal,const in LambertMaterial material,inout ReflectedLight reflectedLight) {
  float nl=dot(geometryNormal,directLight.direction);
  float lit=mix(saturate(nl),pow2(saturate((nl+.3)/1.3))*.86+.14*saturate(nl),vegLeaf);
  // Bare wood under the sun is grey-brown and brighter than a blue sky with the sun behind one, dark against it: round sticks show the side
  // that is lit, or the other.
  float shows=.5+.5*dot(geometryViewDir,directLight.direction);
  lit=mix(lit*vegSunny,.14+.92*shows*shows+.1*nl,vegSticks);
  // The outer leaves transmit a low sun. Several layers inside the crown
  // absorb it. Keep the waxy grazing reflection broad and in the shadow test.
  float toward=saturate(dot(geometryViewDir,-directLight.direction));
  float thin=vegAo*vegAo;
  float back=thin*saturate(.5-.65*nl)*(.17+.83*pow3(toward));
#ifdef VEG_GROWN
  // A twig sees the sun as far as its side of the crown is open. That is a share of its leaves, not a shade of them: those that lie first have
  // the sun whole, the others none, and only where leaves are finer than a pixel is it their mean. A leaf is lit by how it is held to the sun;
  // it gives back what falls on the side one sees, and lets through what falls on the other. Seen far off, leaves lie every way: the mean of
  // that over all of them, a third more than were they to lie quite evenly, for they turn to the light (a: from the way the light goes on to
  // the way back to the eye).
  float open=saturate(vegAo*1.15*(.6+.52*nl)),found=saturate((open-vegBury)/mix(.2,1.,vegFine_)+.5)*vegShine;
  float held=dot(vegFace,directLight.direction),ca=clamp(-dot(geometryViewDir,directLight.direction),-1.,1.),sa=sqrt(1.-ca*ca),b=abs(ca),a=sqrt(1.-b)*(1.5707-b*(.2121-.0743*b));if (ca<0.) a=PI-a; // (acos, to a hundredth)
  float same=mix(saturate(held),.2865*(sa-a*ca),vegMany),through=mix(saturate(-held),.2865*(sa+(PI-a)*ca),vegMany);
  lit=mix(lit,found*same,vegLeaf);
  // Light comes through where the sun is behind one or two leaves: at the rim of a crown, not in its depth, where there are many. It goes on much
  // the way it came, so a thin crown lights up when one looks through it right at a low sun.
  back=found*through*mix(.2,1.,smoothstep(.5,.92,vegAo))*(1.-.65*vegBury)*(1.+vegGlow*pow4(toward)*pow4(toward));
#endif
  float rim=1.-abs(dot(geometryNormal,geometryViewDir));
  float sheen=.08*min(.2,vegThrough.g)*thin*lit*rim*rim;
  #ifdef VEG_GROWN
  // Its wax shows the sun.
  // Little of it when the sun is behind the eye, much where it grazes them.
  vec3 midway=directLight.direction+geometryViewDir;midway*=inversesqrt(max(dot(midway,midway),1e-6));
  float half_=saturate(dot(vegFace,midway)),shine=pow(half_,18.);
  float wax=vegGloss*(.09*shine+.16*shine*shine*shine*shine)*(1.+5.*pow4(1.-saturate(dot(geometryViewDir,midway))))*found*saturate(held*4.)*vegLeaf;
  // On a card for many twigs one leaf in nine or so has it, not the card as a whole; finer than the pixel, all of them a little.
  wax=mix(wax*.45*min(vegGlint,3.),.003*vegGloss*vegGlint*found*smoothstep(-.4,.6,-ca),vegMany);
  sheen=mix(sheen,wax,vegLeaf);
  vec3 light=vegSunned(material.diffuseColor*(lit*mix(.1+.9*vegAo,1.,vegLeaf)))+vegPale(vegThrough*back);
#else
  vec3 light=material.diffuseColor*(lit*(.1+.9*vegAo))+vegThrough*back;
#endif
#ifdef VEG_GROWN
  light*=vegBright();sheen*=vegBright();
#endif
  reflectedLight.directDiffuse+=directLight.color*RECIPROCAL_PI*(light+sheen);
}
void RE_IndirectDiffuse_Veg(const in vec3 irradiance,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,
    const in vec3 geometryClearcoatNormal,const in LambertMaterial material,inout ReflectedLight reflectedLight) {
  // By day the crown's own sky (bent normals) adds to the probe's; by night that is a second sky the ground beside it has not got, and grass and
  // shrubs would glow in the dark: then the crown's own alone.
  // Under cloud there is nothing but sky, and a crown that takes it twice stands paler than its lawn. In photographs it is the darkest thing there.
  float twice=1.15;
#if NUM_DIR_LIGHTS > 0
  twice=mix(.76,1.15,smoothstep(.2,1.5,directionalLights[0].color.g));
#endif
  // What houses and the crowns about it hide of the sky (render/bounce-field.js; the probe's own light has that in it already).
  float open=1.;
#if NUM_RECT_AREA_LIGHTS > 9
  open=skyOpen;
#endif
  vec3 sky=max(mix((irradiance+vegIrradiance*open)*twice,vegIrradiance*open*1.05,uNight),uMinAmbient*(.3+.6*open))*(.3+.7*vegAo);
#ifdef VEG_GROWN
${look.has('deep')?`  // A trunk stands before one half of the sky; the crown's own was laid on it beside the probe's.
  sky*=mix(.65,1.,max(vegLeaf,step(.01,vegSticks)));
`:''}  // The leaves before take the sky from those behind, down to a tenth of it; and what gets there has been through leaves or off them, so it has
  // their colour: in photographs the shaded half of a crown is the greenest of it, not the bluest.
  float deep=vegLeaf*saturate(.75*vegBury+.6*(1.-vegAo));
  vec3 own=material.diffuseColor/max(max(material.diffuseColor.r,max(material.diffuseColor.g,material.diffuseColor.b)),1e-3);
  own=vegPale(pow(max(own,0.),vec3(1.35))); // (through more than one)
  sky*=mix(1.,1.9-1.75*vegBury,vegLeaf);
  // (Two unit vectors can give a hair more than one, a root of less than nothing is no number, and the glow spreads one such pixel to a black square.)
  // The skin of an outer leaf mirrors the sky: one that is held so, one in nine on a card for many.
  float skin=vegLeaf*vegGloss*(1.-deep)*(1.-deep)*mix((.03+.4*pow(saturate(1.-abs(dot(vegFace,geometryViewDir))),5.))*.45*min(vegGlint,3.),.012*vegGlint,vegMany);
  reflectedLight.indirectDiffuse+=sky*(RECIPROCAL_PI*skin*vegBright());
  sky*=mix(vec3(1.),own,deep);
#else
  sky*=mix(1.,1.55-1.1*vegBury,vegLeaf);
#endif
  // Sunlight scattered from leaf to leaf reaches shaded crowns too: a shadow map alone makes them black.
#if NUM_DIR_LIGHTS > 0
  // Normals in the light loop are in view space. Use world up even when the camera pitches.
  float up=dot(geometryNormal,viewMatrix[1].xyz);
  #ifdef VEG_GROWN
  // So has what the sun sends on from leaf to leaf, and it too gets less far in. A low sun stays in the first trees and houses it meets: along a
  // street in the evening the crowns stand dark over the paler road.
  float high=mix(.3,1.,smoothstep(.02,.5,dot(directionalLights[0].direction,viewMatrix[1].xyz)));
  sky+=directionalLights[0].color*high*mix(vec3(.3),mix(vec3(1.),own,.75)*(1.9-1.3*vegBury),vegLeaf)*(mix(.3,1.,open)*(.03+.14*vegAo)*(.7+.3*up));
  #else
  sky+=directionalLights[0].color*mix(.3,1.,open)*mix(.3,1.,vegLeaf)*(.03+.14*vegAo)*(.7+.3*up);
  #endif
#endif
#ifdef VEG_GROWN
  reflectedLight.indirectDiffuse+=sky*vegBright()*BRDF_Lambert(vegPale(material.diffuseColor+vegThrough*(.1*vegAo+.2*vegLeaf*saturate(-dot(geometryViewDir,viewMatrix[1].xyz)))));
#else
  reflectedLight.indirectDiffuse+=sky*BRDF_Lambert(material.diffuseColor+vegThrough*(.21*vegAo))${LEAF_TONE};
#endif
}
#undef RE_Direct
#undef RE_IndirectDiffuse
#define RE_Direct RE_Direct_Veg
${look.has('deep')?'#define SHADE_CROWN':look.has('shade')?'#define SHADED // (crowns are left as they are)':''}
#define RE_IndirectDiffuse RE_IndirectDiffuse_Veg
`;

/** Leaf colour from texture, instance tint and depth in the crown. */
export const LEAF_COLOUR=`
vec3 vegColour(vec3 texel,vec3 tint,float leaf,float ao,float patchy) {
  // Cooler sheltered clusters and warmer growing tips, on the same scale in the atlas.
#ifdef VEG_GROWN
  vec3 leafy=texel*tint*mix(vec3(.86,.96,.86),vec3(1.1,1.04,.92),ao)*(1.+patchy*vec3(.13,.045,-.065));
#else
  vec3 leafy=texel*tint*mix(vec3(.77,.89,1.12),vec3(1.12,1.045,.89),ao)*(1.+patchy*vec3(.13,.045,-.065));
#endif
  // Summer leaves in full sun read darker and greyer than their scans, the green ones most: photographs of real streets show two
  // thirds of the scans' colour. Red and purple leaves and blossom keep theirs.
  float green=clamp((leafy.g-max(leafy.r,leafy.b))/max(leafy.g,.0001)*4.,0.,1.);
#ifdef VEG_GROWN
  // Leaves photographed one by one (sprays.js): one gives back about .08 red, .108 green, .047 blue as cameras see whole streets of them; what a crown gives back less than one leaf is its shade (LIGHT).
  leafy=mix(vec3(dot(leafy,vec3(.2126,.7152,.0722))),leafy,mix(.92,.71,green))*mix(vec3(.78,.77,.78),vec3(.83,.745,.86),green);
#else
  leafy=mix(vec3(dot(leafy,vec3(.2126,.7152,.0722))),leafy,mix(.86,.6,green))*mix(vec3(.7,.69,.72),vec3(.69,.69,.74),green);
#endif
  // Bark is grey with a little brown in it, never the red-brown of its scans.
  vec3 bark=texel*mix(vec3(1.),tint,.15);
  bark=mix(vec3(dot(bark,vec3(.2126,.7152,.0722))),bark,.5)*${tone.bark<1?'vec3(.68,.63,.575)':'vec3(.66,.63,.6)'};
  return mix(bark,leafy,leaf);
}
`;
