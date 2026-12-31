// What years of traffic leave on a carriageway, drawn over the pavement as one see-through sheet that multiplies its light: the strip of oil
// between the wheel paths, the joints between the paver's passes, cracks and the tar that seals them, patches, and the cuts of a
// concrete road. gen/roads/sections.js lays the ribbons and says what each corner carries (laneSheet).
//
// Everything is placed by metres across the lane and metres along the street and is measured against the pixel: a crack thinner than a
// pixel pales instead of breaking up, so nothing shimmers as it runs under the car, and nothing appears on approach.
import * as THREE from 'three';
import {uAnchor} from './anchor.js';
import {env} from './environment.js';
import {lookKey,relook} from './surface-look.js';
import {SEASON_GLSL} from './season-shade.js';
import {BREADTH,STANDS,STONES} from './stones.js';
import {CRACKS} from './cracks.js';

const VARY=/* glsl */`
varying vec2 vLane;varying vec4 vSheet;varying vec2 vPlace;varying vec2 vRange2;`;
const BODY=/* glsl */`
uniform vec4 uAnchor;uniform float uFrost;uniform sampler2D stoneGrain,crackPlan;
${SEASON_GLSL}
float lHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float lNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(lHash(i),lHash(i+vec2(1,0)),f.x),mix(lHash(i+vec2(0,1)),lHash(i+vec2(1,1)),f.x),f.y);}
/** The share of a pixel of size px that a line of this width covers, d from its middle. */
float laid(float d,float width,float px){return clamp((.5*(width+px)-abs(d))/px,0.,min(1.,width/px));}
/** How much of a pixel a crack (or its tar) of this width covers, near: the picture's nearness to one, foot: the pixel's size across it. From
 *  afar the picture's own mean over the pixel says the same, so a crack pales with distance and never crawls. */
float cracked(float near,float width,float foot,float lip){
  float d=(1.-near)*${CRACKS.reach}+lip,w=max(foot,.012),sharp=clamp((.5*(width+w)-d)/w,0.,min(1.,width/w));
  return mix(sharp*step(.004,near),min(1.,near*width/${CRACKS.reach}),smoothstep(.03,.09,foot));
}
/** The same for one that runs through, d metres from its course and along metres down it; which: one of four. */
float threaded(float d,float along,float which,float width,float dpx,float apx,float lip){
  if (abs(d)>.14+dpx) return 0.;
  // (Wider than the plan's reach the pixel sees the line as thin as it is.)
  if (dpx>.2) return laid(d,width*1.6,dpx);
  vec2 k=vec2(1./${(CRACKS.strips*CRACKS.wide).toFixed(1)},1./${CRACKS.long.toFixed(1)});
  float near=textureGrad(crackPlan,vec2((floor(which)+.5)/${CRACKS.strips.toFixed(1)}+clamp(d,-.3,.3)*k.x,along*k.y),vec2(max(dpx,.001)*k.x,0.),vec2(0.,max(apx,.001)*k.y)).a;
  return cracked(near,width,max(dpx,min(apx,dpx*6.)),lip);
}
/** How much of the road's snow lies over its marks. The plough clears a road to the pavement (season-shade.js, kind road: the same field, the same
 *  thin snow at the start and packed snow in places), so cracks and tar show there in January as in June, a little under the salt. */
float snowedOver(float foot){
  if (uSnow<.02) return 0.;
  float field=snowField(vPlace,foot),held=snowCover(uSnow,field,1.,.4);
  float thin=held*(1.-smoothstep(.15,.6,uSnow))*.5,packed=smoothstep(.5,.78,snNoise(vPlace*.019+5.)*.75+field*.25)*.38*held*smoothstep(.32,.62,field+.06);
  return min(1.,max(thin,packed)+.2*uSnow);
}
/** What is left of the light, band by band: tar mirrors the sky where one looks along it, so it is black underfoot and slate blue far off. */
vec3 leftOver(){
  float vRange=vRange2.x,tarred=0.; // tarred: how much of the pixel is tar
  float busy=vSheet.r,age=vSheet.g,side=vSheet.a*16.;
  int what=int(vSheet.b*255.+.5);
  int make=(what>>1)&3,state=(what>>6)&3;
  // Asphalt cut open and filled again many times over goes under the slabs' number: a slab has no state (sections.js).
  bool patched=make==1 && state>0,slab=make==1 && !patched,overlaid=make==2,chips=make==3;
  float lane=float((what>>4)&3);
  // Where a lane ends at a crossing its marks pale out over the last metres, as its traffic does.
  float whole=(what&8)!=0?1.:smoothstep(0.,.05,busy);
  vec2 n=vPlace*uAnchor.xy+uAnchor.zw;
  float px=max(.002,fwidth(vLane.x)),pz=max(.002,fwidth(vLane.y)),fine=max(px,pz);
  float u=vLane.x,v=vLane.y,keep=1.;
  // Oil, soot and rubber dust drop between the wheels; the wheels scour and polish their own two paths.
  float slow=lNoise(n*.045+3.),swing=(lNoise(n*.021+9.)-.5)*.3;
  // Single marks pale out where the metres along the way begin anew (sections.js alongWay); all that is broad goes by place and runs through.
  float met=smoothstep(.01,.12,age);
  float oil=exp(-pow((u+swing*.5)/.46,2.)),paths=exp(-pow((abs(u)-.92)/.34,2.));
  float blot=fine<.25?mix(lNoise(n*1.7),.5,smoothstep(.08,.25,fine)):.5;
  // On most streets the strip is hardly to be seen; it is plain on concrete, where many drive, and where they wait (sections.js).
  keep*=1.-busy*((slab?.24:mix(.13,.26,smoothstep(.65,1.,busy)))*oil*(.35+1.3*slow)*(.75+.5*blot)*(chips?.6:1.)+.05*(1.-paths));
  // Each wheel path has its own years: one runs darker for fifty metres, then the other, and the crown between them has its own.
  keep*=1.-(.4+.6*busy)*(.2*smoothstep(.4,.75,lNoise(n*.026+vec2(lane*5.3,u<0.?131.:137.)))*exp(-pow((abs(u)-.88)/.3,2.))+.11*smoothstep(.45,.75,lNoise(n*.044+vec2(lane*9.,141.)))*step(abs(u),1.9));
  // A road is not one grey from kerb to kerb: its lanes were laid, driven and swept each for itself, and on some stretches the wheels have
  // drawn four broad dark bands, on others they have scoured their paths paler than the rest. By place, not by metres along the way: the map
  // cuts one street into many ways, and where the count began anew the whole road changed its tone at a line.
  float own=lNoise(n*.0021+vec2(7.,211.+lane*9.)),drawn=lNoise(n*.0043+vec2(3.,219.+lane*7.));
  if (!slab) {
    keep*=1.+(.04-.09*smoothstep(.33,.72,own))*smoothstep(.3,.6,busy);
    if (drawn>.54) {
      // Each of the four has a strength, a breadth and a wander of its own; ruled side by side they look printed.
      float hand=u<0.?0.:31.,reel=(lNoise(n*.031+vec2(lane*5.,223.+hand))-.5)*.22,thin=mix(.09,.21,lNoise(n*.019+vec2(lane*3.,225.+hand)));
      float bands=exp(-pow((abs(u)-.68+reel)/thin,2.))*smoothstep(.2,.65,lNoise(n*.037+vec2(lane*3.,227.+hand)))
        +.8*exp(-pow((abs(u)-1.12+reel)/(.26-thin),2.))*smoothstep(.35,.8,lNoise(n*.029+vec2(lane*3.,229.+hand)));
      keep*=1.-.16*smoothstep(.54,.7,drawn)*bands*(.6+.4*busy)*(.55+.6*blot);
    }
    keep*=1.+.07*(1.-smoothstep(.34,.48,drawn))*paths*(.5+.5*busy);
  }
  // What drips from engines: spots of a coin's to a cup's size without a rim, in a line down the middle of the lane, close
  // together where cars wait. Any larger, or with an edge, one alone on clean asphalt looks like a sticker.
  if (vRange<60. && fine<.12) {
    float drop_=v/1.15+.37*lane,q=floor(drop_),pick=lHash(vec2(q,151.+lane));
    if (pick<.08+.42*busy) {
      float size=mix(.008,.04,pow(lHash(vec2(q,152.+lane)),3.));
      vec2 at=vec2(u-(lHash(vec2(q,153.+lane))+lHash(vec2(q,154.+lane))-1.)*.62,(drop_-q-.5)*1.15-(lHash(vec2(q,155.+lane))-.5)*.6);
      float d=length(at*vec2(1.,.75))-size*(.65+.7*lNoise(n*9.+q)),soft=max(fine,size*1.4);
      keep*=1.-mix(.08,.26,lHash(vec2(q,156.+lane)))*clamp(.5-d/soft,0.,1.)*min(1.,size*2./max(fine,.001))*(1.-smoothstep(40.,60.,vRange));
    }
  }
  // Stains drawn out the way everything rolls, most of them where the wheels carry the dirt. Most of a road has next to none, some stretches
  // have many: spread evenly they look like a printed pattern.
  if (vRange<120. && pz<1.2) {
    float many=smoothstep(.5,.85,lNoise(n*.043+vec2(lane*3.1,171.))),wide_=lNoise(vec2(u*3.1+lane*11.,v*.31+3.)),small=lNoise(vec2(u*7.9+lane*17.,v*1.3+9.));
    float spot=smoothstep(.55,.95,.7*wide_+.3*small)+.45*smoothstep(.8,.95,small)*(1.-smoothstep(.1,.25,fine));
    keep*=1.-(.035+.17*many)*(.35+.65*max(paths,.8*oil))*(.5+.5*age)*spot*(1.-smoothstep(.5,1.2,pz))*(1.-smoothstep(80.,120.,vRange));
  }
  // Tar comes up through the chips where the wheels press them in: black, shining ribbons, here thick, there gone.
  if (chips) keep*=1.-(.3+.7*busy)*(.05+.24*smoothstep(.5,.85,lNoise(n*.018+vec2(3.,27.+lane))))*exp(-pow((abs(u)-.9)/mix(.2,.36,lNoise(n*.07+6.)),2.))*(.6+.4*blot);
  // Long, faint streaks the way everything rolls.
  keep*=1.-(.08*lNoise(vec2(u*2.6+lane*9.,v*.12))*(1.-smoothstep(.15,.4,px))+.055*lNoise(vec2(u*7.3+lane*9.,v*.31))*(1.-smoothstep(.05,.14,px)));
  // Tyres have worn the stones of their paths down to one height and one light, in long streaks; along the crown and the edge they stand as
  // they were laid. The pavement below has drawn them all (ground-materials.js), so here the light of the ones that stand out is taken back.
  float grit=0.; // the stones again: a crack goes round them
  vec2 lie=mat2(.921,.389,-.389,.921)/${STONES.size.toFixed(3)}*n,lieX=dFdx(lie),lieY=dFdy(lie);
  if (!slab && vRange<90.) {
    float calm=paths*mix(.5,.85,busy)*(.55+.45*lNoise(vec2(u*5.3+lane*7.,v*.21)));
    vec4 stone=textureGrad(stoneGrain,lie,${BREADTH}*lieX,${BREADTH}*lieY);
    grit=clamp(stone.r*3.984-1.,-1.,1.)*(1.-smoothstep(.012,.035,fine));
    if (!chips) keep*=mix(1.,1./max(1.,1.+${STANDS('age')}*((stone.r*3.984-1.)+(stone.a-${STONES.glint})*2.8)),calm*(1.-smoothstep(60.,90.,vRange)));
  }
  // What a lane loses on the whole the mat has lost already (ground-materials.js): else a crossing, which has no lanes, is paler than the streets into it.
  if (!slab) keep*=1.07;
  float old=smoothstep(.22,.62,age),worn=smoothstep(.45,.85,age);
  if (slab) {
    // Sawn joints fifteen feet apart, filled and stained; one slab in ten has cracked across.
    float id=floor(v/4.57),at=abs(fract(v/4.57)-.5)*4.57-2.285;
    keep*=1.-.62*laid(at,.012,pz)-.16*laid(at,.11,pz);
    keep*=1.-.13*lHash(vec2(id,2.+lane))*clamp(2.-fine,0.,1.);
    if (lHash(vec2(id,17.))>.9) keep*=1.-.5*laid(fract(v/4.57)*4.57-2.2-(lNoise(n*1.3)-.5)*.7,.01,pz);
    if ((what&1)!=0) {
      keep*=1.-.55*laid(u-side,.012,px)-.12*laid(u-side,.09,px);
      // Many an old one has been sealed there with a band of tar as broad as a hand.
      float tar=step(.3,age)*smoothstep(.5,.52,lNoise(vec2(v*.0031,57.)))*smoothstep(.2,.27,lNoise(vec2(v*.043,51.)))
        *laid(u-side+.1*(lNoise(vec2(v*.21,55.))-.5),mix(.06,.2,lNoise(vec2(v*.13,53.))),px);
      keep*=1.-.8*tar;tarred=max(tarred,tar);
    }
  } else if (vRange<190.) {
    float ragged=lNoise(n*1.9)-.5,rough=fine<.09?(lNoise(n*9.)-.5)*(1.-smoothstep(.03,.09,fine)):0.;
    // Tar is black on any road, so on a bleached one it takes away more.
    float black=mix(.42,.72,worn),shut=chips?.3:1.;
    // One lane in eight of an old road has been laid anew from one cut across to the next.
    float strip=v/140.+.37*lane,piece=floor(strip);
    // Never of a shoulder alone: its ribbon ends short of the edge, and the piece with it, at a ruled line.
    bool beside=(what&8)!=0 && busy<.01;
    if (!beside && lHash(vec2(piece,41.+lane))<.07*worn*shut) keep*=1.-(.05+.13*lHash(vec2(piece,43.+lane)))*clamp(((.5-abs(strip-piece-.5))*140.+.12*ragged+.05*rough)/pz,0.,1.);
    // The joint between two passes of the paver, a hand beside the painted line; along some stretches it has been sealed.
    if ((what&1)!=0 && !chips) {
      float at=u-side+.17+.05*(lNoise(n*.21+45.)-.5),gap=overlaid?1.:smoothstep(.25,.6,lNoise(n*.17+33.));
      // Sealed it is a band as broad as a hand or two, that swings about the joint, along every other stretch; on a street nobody seals, a slit.
      if (state==3) {
        float broad=mix(.02,.05,lNoise(n*.13+53.))*(1.+worn)+.02*rough,swung=at+.16*(lNoise(n*.21+55.)-.5)+.03*ragged;
        float tar=smoothstep(.45,.456,lNoise(n*.043+51.))*laid(swung,broad,px);
        keep*=1.-black*tar;tarred=max(tarred,tar);
      } else {
        // Rolled when one side was cold, it is the first to open: a crooked slit, here a hair and there a finger wide, often with a second thread beside
        // it (cracks.js), its lips crumbled and full of dirt. That dark, dirty line is what is seen of it from afar, on nearly every street.
        float wide_=mix(.004,.026,gap*lNoise(n*.83+37.));
        keep*=1.-smoothstep(.12,.5,age)*((.3+.38*gap)*threaded(at,v,lane,wide_,px,pz,.006*grit)+(.04+.09*gap)*laid(at,.18,max(px,.12)));
      }
    }
    // Beside the wheels of some old streets dust and salt have dried into a pale, ragged streak.
    if (!chips && state!=3) keep*=1.+.2*worn*smoothstep(.5,.62,lNoise(n*.0067+233.))*exp(-pow((u-1.55+.25*ragged)/.16,2.))*smoothstep(.3,.6,lNoise(n*.24+235.))*(.6+.8*blot);
    // Cracks straight across, where the cold has pulled the mat apart: one every fifteen metres or so of a street in a bad way, hardly any on a
    // sound one. Asphalt over a concrete road breaks over every joint of it, twenty feet apart, dead straight but for its ragged lips.
    float step_=overlaid?6.1:state==2?5.6:state==3?6.8:13.,cell=v/step_,id=floor(cell),pick=lHash(vec2(id,5.)),bad=state==0?.03:state==1?.5:state==2?.62:lHash(vec2(floor(id/70.),77.))<.55?.8:.3;
    if (pick<(overlaid?.45+.55*bad:bad*mix(.35,1.05,uFrost)*shut)) {
      float at=overlaid?(cell-id)*step_-3.+.1*(lNoise(n*.45+id*3.1)-.5)-.05*ragged
        :(cell-id)*step_-(.2+.6*lHash(vec2(id,8.)))*step_-(lNoise(n*.31+id*3.1)-.5)*.7-.08*ragged;
      float tar=state==3?1.:0.;
      // No two are alike: one gapes from side to side, the next is a hair that comes and goes and ends at a lane's seam.
      float force=lHash(vec2(id,14.)),there=met*(tar>.5 || overlaid?1.:state==2?mix(.6,1.,force)*smoothstep(.12,.3,lNoise(n*.7+id*5.3)):mix(.3,1.,force)*smoothstep(.55-.5*force,.75-.45*force,lNoise(n*.7+id*5.3))*step(lHash(vec2(id,15.+lane)),.45+.6*force));
      float sealed=tar*there*laid(at,mix(.018,.04,force)*(1.+worn)+.015*rough,pz),run=tar>.5?0.:threaded(at,u+lane*2.*side+id*5.3,id-4.*floor(id/4.),state==2?mix(.009,.026,force):mix(.005,.016,force),pz,px,.006*grit);
      keep*=1.-there*max(old,overlaid?.45:.3)*(1.-tar)*(.6*run+(overlaid?.12:.05)*laid(at,.16,pz))-black*sealed;
      tarred=max(tarred,sealed);
    }
    // Between them many short ones, thin as a pencil line, from the lane's rim or a wheel path inwards.
    if (state>0 && !chips && vRange<75.) {
      float room=3.1,few=v/room+.43*lane,q=floor(few);
      if (lHash(vec2(q,161.+lane))<(state==1?.1:state==2?.62:.2)) {
        float side_=sign(lHash(vec2(q,162.+lane))-.5),from=mix(-.3,1.35,lHash(vec2(q,163.+lane))),into=u*side_-from;
        float at=(few-q-.5)*room-(lHash(vec2(q,164.+lane))-.5)*1.7-(lNoise(n*.9+q)-.5)*.5-.12*ragged-.03*rough+into*(lHash(vec2(q,165.+lane))-.5)*.5;
        keep*=1.-met*max(old,.35)*mix(.22,.5,lHash(vec2(q,166.+lane)))*laid(at,.007,pz)*smoothstep(0.,.35,into)*(1.-smoothstep(50.,75.,vRange));
      }
    }
    // Cracks along the wheels and what links them, from the drawn plan (cracks.js): every stretch of a lane has one of its four strips, one
    // way round or the other. A strip's own cracks end short of its ends, so nothing is cut off where the next begins.
    if (state>0 && abs(u)<1.95 && !chips) {
      float along=v/${CRACKS.long.toFixed(1)}+.37*lane,part2=floor(along),from=min(${(CRACKS.strips-1).toFixed(1)},floor(lHash(vec2(part2,71.+lane))*${CRACKS.strips.toFixed(1)}));
      vec2 size=vec2((lHash(vec2(part2,72.+lane))<.5?-1.:1.)/${(CRACKS.strips*CRACKS.wide).toFixed(1)},1./${CRACKS.long.toFixed(1)});
      vec4 plan=textureGrad(crackPlan,vec2((from+.5)/${CRACKS.strips.toFixed(1)}+u*size.x,along),vec2(dFdx(vLane.x),dFdx(vLane.y))*size,vec2(dFdy(vLane.x),dFdy(vLane.y))*size);
      float foot=max(px,min(pz,px*6.)),lip=.006*grit,inner=smoothstep(0.,.02,.5-abs(along-part2-.5));
      // A street with a few cracks has them here and there; one in a bad way nearly everywhere.
      // One that is sealed may have been so along its joints alone, or loop after loop in every lane; whole strips of them,
      // for a seal cut off in the middle of a crack is nowhere to be seen.
      float here=state==1?smoothstep(.5,.56,lNoise(vec2(v*.012,71.+lane*3.))):state==2?smoothstep(.22,.36,lNoise(vec2(v*.05,71.+lane*3.)))
        :step(.56,.6*lNoise(vec2(part2*.16,73.))+.4*lHash(vec2(part2,74.+lane)));
      // No crack is alike from end to end: it gapes for a stride, closes to a hair, is gone, and comes back.
      float gape=lNoise(n*.55+lane*7.)*.6+lNoise(n*1.7+lane*3.)*.4,force=mix(state==2?.3:.5,1.25,smoothstep(.25,.72,gape));
      // Of a sealed street's cracks the long ones have their tar; the branches between them in one strip of four, or loops become a net.
      float line=max(plan.r,state==1 || state==3 && lHash(vec2(part2,75.+lane))<.75?0.:plan.g),dark=0.;
      if (state==3) {
        float tar=here*inner*cracked(line,mix(.018,.042,smoothstep(.3,.7,lNoise(n*.4+lane*5.)))*(1.+worn),foot,lip);
        keep*=1.-met*black*tar;tarred=max(tarred,met*tar);
      } else {
        // Open ones are hairs, not ribbons of tar, and lie in a band of dirt and loosened stones.
        float halo=min(1.,line*1.25);
        dark=.56*min(1.,force)*cracked(line,mix(.004,state==2?.02:.012,min(1.,force)),foot,lip)+(state==2?.11:.06)*force*halo*halo;
      }
      // Where water has got under it the wheels break the mat into slabs a hand wide.
      if (state==2) {
        float net=step(.004,plan.b)*(1.-(1.-plan.b)*${(CRACKS.fine/CRACKS.reach).toFixed(4)}),bed=paths*smoothstep(.62,.74,lNoise(vec2(v*.06,91.+lane*5.)));
        dark=max(dark,bed*mix(.42*cracked(net,.012,foot,0.),.05,smoothstep(.02,.06,foot)));
      }
      keep*=1.-met*here*inner*max(old,.45)*dark;
    }
    // Where the binder has gone the stones have come out by the square yard: rough, dark, blotched ground between smoother.
    if (state==2 || patched) keep*=1.-.2*worn*smoothstep(.45,.7,lNoise(n*.37)*.7+lNoise(n*1.3)*.3)*(.6+.4*blot);
    // Potholes, few, on a street nobody seals and most of all where it is oldest: a foot across, under a wheel, dark with what has gathered in them.
    if (state==2 && !patched && fine<.3) {
      float site=v/37.+.43*lane,q=floor(site);
      if (lHash(vec2(q,31.+lane))<.12*worn) {
        vec2 at=vec2(u-.92*sign(lHash(vec2(q,32.+lane))-.5)-.3*(lHash(vec2(q,33.+lane))-.5),fract(site)*37.-6.-25.*lHash(vec2(q,34.+lane)));
        float size=.13+.17*lHash(vec2(q,35.+lane)),d=length(at*vec2(1.,.8))-size*(.75+.5*lNoise(n*5.+q))-.04*rough,edge=max(fine,.015);
        float in_=clamp(.5-d/edge,0.,1.)*(1.-smoothstep(.1,.3,fine));
        in_*=met;
        keep*=1.-in_*(.3+.25*smoothstep(-.1,0.,d))-.25*met*(1.-in_)*exp(-max(d,0.)/.05)*(1.-smoothstep(.03,.1,fine));
      }
    }
    // What has been dug up and filled again. In photographs it is never a slab the size of a car alone in mid-lane: it is a square about a yard
    // wide where the wheels or the joint broke through, a long narrow trench the way the street runs, over a main, or a hole somebody filled by
    // shovel. All have edges a little ragged and soft, most of them drawn with tar. "hole" is how far outside its edge a point lies, in metres.
    float beat=patched?19.:41.,plot=v/beat+.31*lane,q=floor(plot)+lane*57.,hole=9.,fresh=lHash(vec2(q,28.)),edge=.045,band=.03+.03*lHash(vec2(q,30.));
    if (!beside && lHash(vec2(q,23.))<(patched?.2:state==0?.005:state==1?.011:.035)*(chips?.6:1.)) {
      vec2 size=vec2(.28+.34*lHash(vec2(q,24.)),.32+.75*pow(lHash(vec2(q,25.)),2.));
      float spot=lHash(vec2(q,26.)),mid=spot<.7?.88*(spot<.35?-1.:1.):side-sign(side)*size.x*.9;
      vec2 out_=abs(vec2(u-mid,(fract(plot)-.25-.5*lHash(vec2(q,27.)))*beat))-size;
      hole=length(max(out_,0.))+min(max(out_.x,out_.y),0.)+.05*ragged+.02*rough;edge=max(edge,out_.x>out_.y?px:pz);
    }
    if (patched) {
      float reach=v/67.+.43*lane,r=floor(reach)+lane*57.;
      if (lHash(vec2(r,81.))<.34) {
        float half_=5.+20.*lHash(vec2(r,82.)),wide_=.2+.2*lHash(vec2(r,83.)),mid=(lHash(vec2(r,84.))-.5)*2.4+.18*(lNoise(vec2(v*.06,r))-.5);
        vec2 out_=vec2(abs(u-mid)-wide_-.05*(lNoise(vec2(v*.7,r+3.))-.5),abs((fract(reach)-.5)*67.)-half_);
        float d=max(out_.x,out_.y)+.03*ragged+.02*rough;
        if (d<hole) {hole=d;fresh=lHash(vec2(r,85.));edge=max(.045,out_.x>out_.y?px:pz);q=r;}
      }
    }
    if (state==2 || patched) {
      float site=v/43.+.71*lane,r=floor(site)+lane*57.;
      if (lHash(vec2(r,91.))<.14*worn) {
        vec2 at=vec2(u-.9*sign(lHash(vec2(r,92.))-.5)-.4*(lHash(vec2(r,93.))-.5),fract(site)*43.-8.-27.*lHash(vec2(r,94.)));
        float d=length(at*vec2(1.,.7))-(.22+.3*lHash(vec2(r,95.)))*(.55+.9*lNoise(n*2.7+r))-.14*(lNoise(n*7.3+r)-.5)-.04*rough;
        if (d<hole) {hole=d;fresh=.4+.4*lHash(vec2(r,96.));edge=max(.09,pz);q=r;band=.07;}
      }
    }
    if (hole<1.+edge) {
      float in_=met*(1.-smoothstep(-.5,.5,hole/edge)),rim=met*exp(-pow(hole/max(band,edge*.6),2.))*min(1.,band*1.7/max(edge,band)),shut2=lHash(vec2(q,29.))<.65?.55+.45*lNoise(n*1.7+41.):.25;
      keep*=1.-old*in_*(.09+.27*fresh*fresh)*(.85+.3*blot);
      keep*=1.-mix(.3,.62,old)*shut2*rim;tarred=max(tarred,step(.5,shut2)*shut2*rim);
    }
  }
  // A trench for a main or a service, cut across the street and filled with newer, blacker stuff. Few: at every other corner it looks like a pattern.
  if (!slab && vRange<200.) {
    float trench=v/83.,q=floor(trench);
    if (lHash(vec2(q,61.))<.05) {
      float d=abs((trench-q)*83.-14.-55.*lHash(vec2(q,62.))-.02*(lNoise(n*2.3)-.5))-(.32+.45*lHash(vec2(q,63.)));
      keep*=1.-(.12+.2*lHash(vec2(q,64.)))*smoothstep(.1,.4,age)*clamp(.5-d/pz,0.,1.)-.42*met*laid(d,.035,pz);
    }
  }
  // Rubber where somebody braked hard: two streaks a car's track apart, each printed by the ribs of its tread. They fade in and end where the
  // car stood (or begin black where it leapt off), bend a little, and lie mostly where people stop: in photographs one in some eight hundred metres of lane.
  if (vRange<170. && pz<3.) {
    float bit=v/96.+.41*lane,q=floor(bit),pick=lHash(vec2(q,101.+lane*7.));
    if (pick<.3) {
      float at=fract(bit)*96.,len=7.+17.*lHash(vec2(q,102.+lane)),from=8.+60.*lHash(vec2(q,103.+lane)),t=(at-from)/len;
      if (t>-.1 && t<1.1) {
        float way=lHash(vec2(q,104.+lane))<.72?t:1.-t,bend=(lHash(vec2(q,105.+lane))-.5)*1.1,end=.5*pz/len+.012;
        float du=u-(lHash(vec2(q,106.+lane))-.5)*.5-bend*way*way,wheel=abs(abs(du)-.77);
        // One wheel bites sooner than the other.
        float start=du<0.?0.:.22*lHash(vec2(q,107.+lane)),strength=smoothstep(start,start+.55,way)*(1.-smoothstep(1.-end,1.+end,way));
        float print=clamp((.1-wheel)/px+.5,0.,1.)*min(1.,.2/px),rib=mix(.5+.5*cos(wheel*6.2832/.052),.5,smoothstep(.014,.034,px));
        keep*=1.-met*strength*print*(.55+.45*rib)*(.6+.4*lNoise(n*2.9))*mix(.3,.52,age)*mix(.45,1.,lHash(vec2(q,108.+lane)))*smoothstep(0.,.05,.05+.25*busy*busy-pick);
      }
    }
  }
  // Lines that were ground off and laid a stride over leave a scar.
  if ((what&1)!=0) keep*=1.-.16*met*smoothstep(.7,.74,lNoise(n*.009+83.))*laid(u-side+.62,.13,px)*smoothstep(.3,.6,lNoise(n*.4+85.));
  // Toward the gutter or the open edge wear pales out: the sheet has no rim of its own there. A lane's right side is known; at the
  // left side of the first one no traffic is told (sections.js laneSheet).
  if ((what&8)==0) {
    // What the blade leaves lies along the edge.
    float hem=.55+.35*(lNoise(vec2(v*.23,181.+lane))-.5)+.9*smoothstep(.12,.5,uSnow),rim=1.;
    if ((what&1)==0) rim=min(rim,smoothstep(0.,hem,side-u));
    whole*=rim;
  }
  float seen=(1.-smoothstep(150.,260.,vRange))*(1.-.4*uWet)*(1.-snowedOver(fine));
  // The sky in the tar, against the light of the road about it.
  float low=1.-clamp(vRange2.y/length(vRange2),0.,1.),glance=.4*low*low*low*low*low*tarred;
  return mix(vec3(1.),clamp(vec3(keep)+glance*vec3(.8,.95,1.2),0.,1.25),whole*seen);
}`;

/** uFrost: how hard the winters are on a road here, 0..1. */
export function createLaneSheet(uFrost={value:.7},stoneGrain={value:null},crackPlan={value:null}) {
  // No light, no colour of its own, one multiply: framebuffer × rgb.
  const sheet=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6,
    blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor,
    blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor}); // the picture's alpha says how wet the road is (street-mirror.js): keep it
  sheet.onBeforeCompile=program=>{
    Object.assign(program.uniforms,{uAnchor,uFrost,stoneGrain,crackPlan,uWet:env.uWet,uSnow:env.uSnow});
    program.vertexShader=program.vertexShader.replace('#include <common>','#include <common>\n'+VARY)
      .replace('#include <project_vertex>','#include <project_vertex>\nvRange2=vec2(-mvPosition.z,cameraPosition.y-(modelMatrix*vec4(transformed,1.)).y);vLane=uv;\n#ifdef USE_COLOR_ALPHA\nvSheet=color;\n#else\nvSheet=vec4(0.);\n#endif\nvPlace=(modelMatrix*vec4(transformed,1.)).xz;');
    program.fragmentShader=program.fragmentShader.replace('#include <common>','#include <common>\n'+VARY+BODY)
      .replace(/#include <opaque_fragment>[\s\S]*}/,'gl_FragColor=vec4(leftOver(),1.);\n}');
    relook(program,'ground.wear');
  };
  sheet.customProgramCacheKey=()=>'ground:lane-sheet'+lookKey();
  sheet.name='ground.wear';
  // Sheets on the ground whose own pieces never cross: all tiles' at once, each before or after the other as it was (render/together.js).
  sheet.lies={over:null};
  return sheet;
}
