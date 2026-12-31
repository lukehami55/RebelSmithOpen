// Claddings, all at true scale. Codes match WALL in style.js.
import {BRICK,LAP,LAPS,MOTTLE,surfaceMaterial,WEATHERING} from './common.js';

const PARS=/* glsl */`
varying vec2 vUV2;
varying vec2 vWallA;
${WEATHERING}${MOTTLE}${LAPS?LAP+BRICK:''}
// Masonry cell: x id, returns (mortar coverage, cell id.xy, shade)
vec4 masonry(vec2 p,vec2 size,float joint,vec2 fw) {
  float row=floor(p.y/size.y);
  vec2 q=vec2(p.x+size.x*.5*mod(row,2.),p.y)/size;
  vec2 id=floor(q),f=q-id;
  vec2 t=joint/size;
  float mx=bLine(q.x,t.x,fw.x*1.7/size.x),my=bLine(q.y,t.y,fw.y*1.7/size.y);
  return vec4(1.-(1.-mx)*(1.-my),id,0.);
}
vec2 masonryBevel(vec2 p,vec2 size,float joint) {
  float row=floor(p.y/size.y);
  vec2 f=fract(vec2(p.x+size.x*.5*mod(row,2.),p.y)/size)*size;
  vec2 d=min(f,size-f),s=sign(f-size*.5);
  return s*(1.-smoothstep(joint*.35,joint*1.1,d));
}
// Stones as they came, none like the next (gen/walls): cells about places that wander off a grid whose courses only half hold.
// -> metres to the joint, the stone's own two numbers; way: toward the nearest neighbour.
vec3 rubble(vec2 p,vec2 size,float loose,float seed,out vec2 way) {
  vec2 q=p/size;q.x+=.5*mod(floor(q.y),2.);
  vec2 c=floor(q),near=vec2(0.),own=c;float a=9.;
  for (int j=-1;j<=1;j++) for (int i=-1;i<=1;i++) {
    vec2 k=c+vec2(i,j),r=vec2(bHash(k+seed*17.),bHash(k*1.7+3.+seed*29.));
    vec2 d=k+.5+(r-.5)*loose-q;d.x+=.5*(mod(k.y,2.)-mod(c.y,2.))*-1.;
    float l=dot(d,d);if (l<a) {a=l;near=d;own=k;}
  }
  float edge=9.;way=vec2(0.);
  for (int j=-1;j<=1;j++) for (int i=-2;i<=2;i++) {
    vec2 k=own+vec2(i,j);if (i==0 && j==0) continue;
    vec2 r=vec2(bHash(k+seed*17.),bHash(k*1.7+3.+seed*29.)),d=k+.5+(r-.5)*loose-q;d.x+=.5*(mod(k.y,2.)-mod(c.y,2.))*-1.;
    vec2 g=(d-near)*size;float l=length(g);if (l<1e-3) continue;
    float e=dot((d+near)*.5*size,g/l);if (e<edge) {edge=e;way=g/l;}
  }
  return vec3(edge,bHash(own+seed*41.),bHash(own*2.3+7.+seed*5.));
}
// Roughly squared stones in courses that are not all of a height; one in four is split in two low ones.
vec3 squared(vec2 p,vec2 size,float seed,out vec2 way) {
  float y=p.y/size.y,r=floor(y),a=r+.44*(bHash(vec2(r,seed*19.))-.5),b=r+1.+.44*(bHash(vec2(r+1.,seed*19.))-.5);
  if (y<a) {r-=1.;b=a;a=r+.44*(bHash(vec2(r,seed*19.))-.5);} else if (y>=b) {r+=1.;a=b;b=r+1.+.44*(bHash(vec2(r+1.,seed*19.))-.5);}
  float w=size.x*(.75+.6*bHash(vec2(r,seed*7.+3.))),x=p.x/w+bHash(vec2(r,seed*3.+1.))*7.,c=floor(x),l=c+.62*(bHash(vec2(c,r+seed*31.))-.5),m=c+1.+.62*(bHash(vec2(c+1.,r+seed*31.))-.5);
  if (x<l) {c-=1.;m=l;l=c+.62*(bHash(vec2(c,r+seed*31.))-.5);} else if (x>=m) {c+=1.;l=m;m=c+1.+.62*(bHash(vec2(c+1.,r+seed*31.))-.5);}
  float half_=0.;
  if (bHash(vec2(c*3.1,r+seed*11.))<.25) {float h=mix(a,b,.4+.2*bHash(vec2(c,r*3.+seed)));if (y<h) {b=h;half_=.37;} else {a=h;half_=.61;}}
  vec4 e=vec4((x-l)*w,(m-x)*w,(y-a)*size.y,(b-y)*size.y);
  float u=min(e.x,e.y),v=min(e.z,e.w),d=min(u,v);
  way=u<v?vec2(e.x<e.y?-1.:1.,0.):vec2(0.,e.z<e.w?-1.:1.);
  // Its corners are knocked off.
  d=min(d,(u+v-.022)*.75);
  return vec3(d,bHash(vec2(c+half_*9.,r)+seed*41.),bHash(vec2(c+half_*5.,r)*2.3+7.+seed*5.));
}
`;
const SURFACE=/* glsl */`
{
  float pk=floor(vWallA.y+.5),code=floor(pk/256.),seed=(pk-code*256.)/255.,worn=clamp((vWallA.y-pk)/.45,0.,1.); // shell.js WORN
  vec2 p=vUV2;
  vec2 fw=max(fwidth(p),vec2(1e-4));
  float px=max(fw.x,fw.y);
  // Joints are about a centimetre: their bevels vanish before they are thinner than a pixel.
  float joint=1.-smoothstep(.003,.0095,px);
  vec3 base=painted(vTone);
  float large=bNoise(p*vec2(.17,.11)+seed*57.)*.6+(px<.5?bNoise(p*.77+seed*31.):.5)*.4;
  float fine=.5+(px<.03?(bNoise(p*38.)-.5)*(1.-smoothstep(.014,.03,px)):0.);
  float tone=1.;
  gRough=.82;
  if (code<.5) {                                   // lap siding
    float e=seed<.45?.115:seed<.8?.15:.19;
    float y=p.y/e,w=fw.y/e,keep=1.-smoothstep(.14,.45,w);
${LAPS?`    // No lap is ruled: boards lie a little high or low, gap here and are tight there, so the dark line under one swells, thins out and ends.
    // Drawn all alike, they are the first thing that gives a wall away.
    float r0=floor(y),pen=.1+1.2*smoothstep(.2,.85,bNoise(vec2(p.x*.55+r0*5.3,r0*1.7+seed*3.))*.65+bNoise(vec2(p.x*3.7,r0*2.3))*.35);
    y+=(bNoise(vec2(p.x*.6+r0*3.1,r0*.7+seed*9.))-.5)*.09*smoothstep(0.,.2,fract(y));
`:''}    float f=fract(y),row=floor(y);
    float shadow=${LAPS?'pen*':''}bStripe(y,${LAPS?'.985-.014/e':'.85'},.985,w);${LAPS?'gSun*=1.-lapShade(y,e,.011,w)*mix(1.,pen,.5);':''}
    tone*=1.-shadow*${LAPS?'.36':'.56'}+.095*keep*(.5-f);
    tone*=1.+${LAPS?'((bHash(vec2(row,seed*91.))-.5)*.06+(bNoise(vec2(p.x*.7+row*7.7,row*3.1+seed*5.))-.5)*.1)':'(bHash(vec2(row,seed*91.))-.5)*.079'}*keep;
    // Butt joints every few metres, staggered by course.
    float jx=(p.x+bHash(vec2(row,seed*17.))*3.66)/3.66;
    tone*=1.-bLine(jx,.0009,fw.x/3.66)*.22*keep*(1.-smoothstep(.004,.02,fw.x));
    gNm.y=keep*(.09-shadow*.3);
    // Boards hang loose on their nails and bow between the studs: a low sun along the wall shows it, course by course.
    if (streetLit()) gNm.x+=(bNoise(vec2(p.x*1.25+row*7.3,row*3.7+seed*40.))-.5)*.13*keep;
    tone*=1.+(fine-.5)*.03+(px<.02?(bNoise(vec2(p.x*3.,p.y*90.))-.5)*.035:0.);
    gRough=.62;
  } else if (code<1.5) {                           // brick
    vec2 size=vec2(.213,.0762);
${LAPS?`    p=brickLie(p,px,seed);
    float mj,sunk,keep=1.-smoothstep(.16,.5,fw.y/size.y);
    base=brickwork(p,fw,base,seed,mj,sunk);
    diffuseColor.rgb=base*(1.+((fine-.5)*.26+(px<.012?bNoise(p*vec2(19.,140.))-.5:0.)*.14)*(1.-.5*mj))*(1.-.12*mj);
    gSun*=1.-.85*sunk;
    gNm.xy=masonryBevel(p+vec2((bHash(vec2(floor(p.y/size.y),seed*7.))-.5)*.09*size.x,0.),size,.0105)*.5*joint+vec2(0.,(fine-.5)*.12*keep);
`:`    vec4 m=masonry(p,size,.0105,fw);
    float keep=1.-smoothstep(.16,.5,fw.y/size.y),kx=1.-smoothstep(.19,.5,max(fw.x/size.x,fw.y/size.y));
    float h=bHash(m.yz+seed*13.),h2=bHash(m.yz*1.7+4.+seed*9.);
    vec3 brick=base*(1.+(h-.5)*.5*kx)*mix(vec3(1.),vec3(1.08,.95,.88),(h2-.5)*kx);
    // Each house had its own load of brick and its own mason: an even one, or one with burnt and pale bricks among them; joints
    // pale, buff or dark. On painted brick the joints are painted too.
    float load=bHash(vec2(seed*151.,2.)),mason=bHash(vec2(seed*83.,6.));
    brick*=mix(1.,.55,step(mix(.96,.8,load),h2)*kx)*mix(1.,1.3,step(mix(1.,.86,load),h)*kx);
    brick*=1.+(fine-.5)*.22;
    vec3 mortar=mix(mason<.6?vec3(.46,.435,.39):mason<.82?vec3(.40,.33,.24):vec3(.15,.145,.14),base,mix(.18,.9,smoothstep(.42,.6,dot(base,vec3(.33)))));
    diffuseColor.rgb=mix(brick*.93,mortar*(.92+.16*fine),m.x*.92);
    vec2 bev=masonryBevel(p,size,.0105);
    gNm.xy=bev*.5*joint+vec2(0.,(fine-.5)*.12*keep);
    tone*=1.-m.x*.1*keep;
`}    tone*=(.93+.14*large)*brickMottle(p,px,seed);
    // Corbelled courses catch a line of sun below masonry parapet caps.
    // Fade the relief before a course becomes narrower than a pixel.
    float drop=vWallA.x;
    if (drop<.85 && p.y>3.8) {
      float belt=bBand(drop,.24,.39,fw.y)+bBand(drop,.53,.61,fw.y);
      float recess=bBand(drop,.39,.49,fw.y)+bBand(drop,.61,.72,fw.y);
      tone*=1.+(.19*belt-.30*recess)*(1.-smoothstep(.06,.19,fw.y));
    }
    base=diffuseColor.rgb;
    gRough=.9;
  } else if (code<2.5) {                           // stucco
    float k1=1.-smoothstep(.008,.022,px),k2=1.-smoothstep(.004,.011,px);
    float n1=k1>0.?bNoise(p*47.):.5,n2=k2>0.?bNoise(p*104.):.5;
    tone*=1.+(large-.5)*.06+((n1-.5)*k1+(n2-.5)*k2)*.05;
    if (k1>0.) gNm.xy=vec2(n1-bNoise(p*47.+vec2(.4,0.)),n1-bNoise(p*47.+vec2(0.,.4)))*.3*k1+vec2(n2-.5,.5-n2)*.1*k2;
    gRough=.94;
  } else if (code<3.5) {                           // board and batten
    float e=.406,x=p.x/e,w=fw.x/e,keep=1.-smoothstep(.14,.45,w),f=fract(x);
    float bat=bBand(f,.43,.57,w);
    float edge=bBand(f,.57,.61,w)+bBand(f,.39,.43,w)*.35;
    tone*=1.-edge*.28*keep+bat*.03;
    gNm.x=keep*(bBand(f,.565,.59,w)-bBand(f,.41,.435,w))*.7;
    tone*=1.+(bHash(vec2(floor(x),seed*31.))-.5)*.03*keep;
    gRough=.68;
  } else if (code<4.5) {                           // ledge stone
    // Four course heights repeat, stones of differing length in each.
    float cy=fract(p.y/.56)*.56,base4=floor(p.y/.56)*4.;
    vec2 cr=cy<.1?vec2(0.,.1):cy<.27?vec2(.1,.17):cy<.4?vec2(.27,.13):vec2(.4,.16);
    float r0=base4+(cy<.1?0.:cy<.27?1.:cy<.4?2.:3.);
    vec2 size=vec2(.2+.22*bHash(vec2(r0,seed*7.)),cr.y);
    vec2 sp=vec2(p.x+bHash(vec2(r0,3.+seed))*3.,cy-cr.x);
    float qx=sp.x/size.x;
    vec4 m=vec4(1.-(1.-bLine(qx,.014/size.x,fw.x*1.7/size.x))*(1.-bLine(sp.y/size.y,.014/size.y,fw.y*1.7/size.y)),floor(qx),r0,0.);
    float h=bHash(m.yz+seed*3.),h2=bHash(m.yz*2.3+1.7),kx=1.-smoothstep(.16,.5,max(fw.x/size.x,fw.y/size.y)),keep=1.-smoothstep(.16,.5,fw.y/size.y);
    vec3 st=base*(1.+(h-.5)*.5*kx)*mix(vec3(.94,.98,1.06),vec3(1.1,1.,.86),mix(.5,h2,kx));
    // The rough of its faces goes before it is finer than two pixels; cut off at once it draws a line across the wall that walks with the eye.
    float rough=1.-smoothstep(.012,.036,px);
    if (rough>0.) st*=1.+(bNoise(p*17.+m.yz*3.)-.5)*.28*rough;
    diffuseColor.rgb=mix(st,base*.5,m.x*.85);
    vec2 sf=vec2(fract(qx)*size.x,sp.y),sd=min(sf,size-sf);
    gNm.xy=sign(sf-size*.5)*(1.-smoothstep(.006,.022,sd))*.6*joint+(rough>0.?(vec2(bNoise(p*14.),bNoise(p*14.+7.))-.5)*.4*rough:vec2(0.));
    base=diffuseColor.rgb;
    gRough=.92;
  } else if (code<5.5) {                           // shakes
    float e=.178,y=p.y/e,row=floor(y),f=fract(y),w=fw.y/e,keep=1.-smoothstep(.14,.45,w);
    float x=(p.x+bHash(vec2(row,3.+seed*5.))*.7)/.16,id=floor(x),kx=1.-smoothstep(.16,.5,max(fw.x/.16,w));
    float h=bHash(vec2(id,row)+seed*23.);
    tone*=1.+(h-.5)*.16*kx;
    ${LAPS?'tone*=1.-bStripe(y,.92,.98,w)*.5;gSun*=1.-lapShade(y,e,.014,w);':'tone*=1.-bStripe(y,.84,.98,w)*.5;'}
    tone*=1.-bLine(x,.05,fw.x/.16)*.35*keep;
    gNm.y=.1*keep;
    gRough=.85;
  } else if (code<6.5) {                           // EIFS with reveals
    float n1=px<.025?mix(bNoise(p*55.),.5,smoothstep(.006,.025,px)):.5;
    float ry=bLine(p.y/1.22+.06,.018/1.22,fw.y/1.22),rx=bLine(p.x/3.05,.018/3.05,fw.x/3.05);
    float r=max(ry,rx);
    tone*=(1.+(n1-.5)*.07)*(1.-r*.42);
    gNm.xy=vec2(n1-.5,.5-n1)*.2;
    gRough=.92;
  } else if (code<7.5) {                           // ribbed metal
    float x=p.x/.305,w=fw.x/.305,f=fract(x),keep=1.-smoothstep(.25,.7,w);
    float up=bBand(f,.06,.12,w),down=bBand(f,.26,.32,w);
    float minor=bBand(f,.5,.53,w)+bBand(f,.75,.78,w);
    gNm.x=keep*(down-up)*.75;
    tone*=1.-keep*(down*.1+minor*.07)-.015;
    float lap=bLine(p.y/6.1,.004,fw.y/6.1);
    tone*=1.-lap*.2;
    float can=bNoise(vec2(p.x*.5,p.y*.1));
    tone*=1.+(can-.5)*.05;
    gNm.x+=(can-.5)*.12; // thin sheet, never flat
    gRough=.42;
  } else if (code<8.5) {                           // tilt-up concrete
    float jx=bLine(p.x/7.6,.02/7.6,fw.x/7.6),jy=bLine(p.y/2.9+.02,.02/2.9,fw.y/2.9);
    float slab=bHash(vec2(floor(p.x/7.6),seed*67.));
    tone*=(1.-jx*.55-jy*.2)*(1.+(slab-.5)*.085);
    tone*=1.+(large-.5)*.09+(fine-.5)*.04;
    gNm.x=sign(fract(p.x/7.6)-.5)*jx*.38*joint;
    gRough=.9;
  } else if (code<9.5) {                           // painted block
    vec2 size=vec2(.406,.203);
    vec4 m=masonry(p,size,.011,fw);
    float keep=1.-smoothstep(.25,.75,fw.y/size.y);
    tone*=1.-m.x*.22*keep-.02;
    tone*=1.+(bHash(m.yz)-.5)*.05*keep+(fine-.5)*.08;
    gNm.xy=masonryBevel(p,size,.013)*.4*joint;
    gRough=.88;
  } else if (code<10.5) {                          // cast concrete
    // Repeating form boards, with recessed tie holes at the corners.
    vec2 form=vec2(2.44,1.22),q=p/form;
    float seam=max(bLine(q.x,.004,fw.x/form.x),bLine(q.y,.006,fw.y/form.y));
    vec2 tie=min(fract(q),1.-fract(q))*form-.18;
    float hole=(1.-smoothstep(.009,.022+px,length(tie)))*(1.-smoothstep(.009,.045,px));
    tone*=(1.+(large-.5)*.14+(fine-.5)*.1)*(1.-seam*.24-hole*.50);
    gNm.xy=tie*(hole*18.);
    gRough=.93;
  } else if (code>11.5 && code<12.5) {             // a wall of field stone or rough-squared blocks (gen/walls)
    // One mason lays what the field gave, another squares it and keeps half a course; some fill the joints flush, some leave them open and dark.
    float square=step(.45,bHash(vec2(seed*61.,4.))),flush=bHash(vec2(seed*23.,9.));
    vec2 size=mix(vec2(.33,.23),vec2(.40,.19),square)*(.78+.42*bHash(vec2(seed*97.,1.))),way;
    vec2 at=p+(vec2(bNoise(p*4.3+seed*7.),bNoise(p*4.3+vec2(9.,seed*3.)))-.5)*mix(.075,.03,square)+(vec2(bNoise(p*17.+seed*3.),bNoise(p*17.+5.))-.5)*.012;
    vec3 st=square>.5?squared(at,size,seed,way):rubble(at,size,.62,seed,way);
    float big=1.-smoothstep(.12,.42,px/size.y),jw=mix(.005,.013,bHash(vec2(seed*37.,2.))),j=(1.-smoothstep(jw-max(px,.004),jw+max(px,.004),st.x))*big;
    float r1=1.-smoothstep(.02,.05,px),r2=1.-smoothstep(.006,.015,px);
    float grain=.5+(r1>0.?(bNoise(p*11.+st.y*40.)-.5)*.45*r1:0.)+(r2>0.?(bNoise(p*43.)*.6+bNoise(p*127.)*.4-.5)*.55*r2:0.);
    // Grey, tan, rust and near black side by side in one wall.
    vec3 hue=st.z<.5?mix(vec3(.93,.98,1.06),vec3(1.),st.z*2.):mix(vec3(1.),vec3(1.22,.98,.72),(st.z-.5)*2.);
    vec3 stone=base*mix(1.,mix(.52,1.5,st.y*st.y*.55+st.y*.45),big)*mix(vec3(1.),hue,big)*(.78+.44*grain);
    vec3 fill=mix(vec3(.055,.05,.042),mix(vec3(.30,.28,.245),base,.35),step(.4,flush)*(.75+.25*flush));
    base=mix(stone,fill,j*mix(.95,.8,step(.4,flush)));
    float round_=(1.-smoothstep(jw,jw+mix(.045,.022,square),st.x))*big*(1.-j);
    gNm.xy=way*round_*.7+(vec2(st.y,st.z)-.5)*.3*big*(1.-j)+((r1>0.?(vec2(bNoise(p*9.+st.y*30.),bNoise(p*9.+17.+st.z*30.))-.5)*.6*r1:vec2(0.))+(r2>0.?(vec2(bNoise(p*41.),bNoise(p*41.+9.))-.5)*.4*r2:vec2(0.)))*.9*big*(1.-j);
    tone*=1.-.2*round_*step(.5,1.-flush);
    // Moss in the joints and on the ledges of the lower courses, lichen on old faces, damp at the foot.
    float shade_=smoothstep(-.5,.7,-gN.z),moss=worn*smoothstep(.62,.86,bNoise(p*vec2(.8,1.1)+seed*13.)*.6+bNoise(p*6.3+seed)*.4+j*.13+.16*shade_-.05*smoothstep(.6,0.,vWallA.x-2.4));
    base=mix(base,vec3(.062,.082,.028)*(.7+.7*grain),moss*.82);
    base=mix(base,vec3(.36,.37,.33),worn*.4*(1.-moss)*(1.-j)*smoothstep(.72,.86,bNoise(p*4.7+seed*71.))*(px<.06?1.:.3));
    tone*=1.-.26*worn*smoothstep(.5,.85,bNoise(vec2(p.x*1.6,p.y*.35)+seed*3.));
    gRough=.94;
  } else if (code>12.5) {                          // a road builder's or a yard's cast wall
    // u runs three metres a pour (gen/walls/build.js). A joint at every pour, the lift lines of the forms, bolt holes, and drains near the foot that weep down the face.
    vec2 q=vec2(p.x/3.05,p.y/1.22);float bay=floor(q.x),mine=bHash(vec2(bay,seed*53.));
    float pour=bLine(q.x,.016/3.05,fw.x/3.05),lift=bLine(q.y,.012/1.22,fw.y/1.22)*step(.4,p.y);
    float boards=px<.04?bNoise(vec2(p.x*.7+bay*9.,floor(p.y/.19)+seed*40.)):.5,bug=px<.012?smoothstep(.80,.86,bNoise(p*29.+seed*9.)):0.;
    vec2 tie=vec2(abs(fract(q.x*2.)-.5)*1.525-.36,abs(fract(q.y)-.5)*1.22-.25);float hole=(1.-smoothstep(.011,.02+px,length(tie)))*(1.-smoothstep(.01,.05,px));
    vec2 d=vec2((fract(q.x)-.5)*3.05,p.y-.3);float drain=(1.-smoothstep(.036,.044+px,length(d)))*(1.-smoothstep(.03,.12,px));
    float under_=(1.-smoothstep(.02,.10+.12*bNoise(vec2(p.y*4.,bay)),abs(d.x+(bNoise(vec2(p.y*3.,bay*3.))-.5)*.05)))*step(d.y,0.);
    // Rain has run down it for years: dark streaks from the top, pale lime under cracks and joints.
    float run=smoothstep(.5,.82,bNoise(vec2(p.x*2.3+seed*11.,p.y*.16)))*(.35+.65*smoothstep(1.6,0.,vWallA.x-2.4)),lime=smoothstep(.66,.85,bNoise(vec2(p.x*1.1+seed*31.,p.y*.4)));
    float split=(1.-smoothstep(.0015,.004+px*.8,abs(bNoise(vec2(p.x*.9,p.y*.35)+bNoise(p*5.)*.08+seed*37.+bay)-.5)*.7))*(1.-smoothstep(.01,.05,px))*step(.6,mine);
    tone*=(1.+(mine-.5)*.16)*(1.+(large-.5)*.24+(fine-.5)*.1+(boards-.5)*.12)*(1.-pour*.6-lift*.18-bug*.3-split*.45*worn);
    tone*=1.-worn*(.42*run+.38*under_);
    base=mix(base,base*vec3(1.16,1.15,1.1)+.03,lime*worn*.5*(1.-run));
    base=mix(base,vec3(.085,.095,.05),worn*.5*smoothstep(.45,.8,bNoise(p*vec2(1.3,.9)+seed*5.))*(1.-smoothstep(.05,.8,p.y)));
    base*=1.-.93*max(hole*.7,drain);
    gNm.xy=tie*(hole*18.)+vec2(sign(fract(q.x)-.5)*pour*.35*joint,(boards-.5)*.05)+(px<.02?(vec2(bNoise(p*23.),bNoise(p*23.+7.))-.5)*.12:vec2(0.));
    gRough=.93;
  } else {                                         // fibre-cement panels
    vec2 size=vec2(1.22,2.44);
    vec2 q=p/size;
    float j=max(bLine(q.x+floor(q.y)*.5,.012/size.x,fw.x/size.x),bLine(q.y,.012/size.y,fw.y/size.y));
    tone*=1.-j*.5;
    tone*=1.+(bHash(floor(vec2(q.x+floor(q.y)*.5,q.y))+seed*5.)-.5)*.04;
    gRough=.6;
  }
  // Years: paint that lets go of old boards, a green film on the side the sun never dries, salt out of brick, cracks in render.
  if (worn>.02 && px<.2) {
    float film=worn*smoothstep(.1,.8,-gN.z)*smoothstep(.35,.75,bNoise(p*vec2(.6,.35)+seed*19.))*(1.-smoothstep(.2,2.6,p.y));
    if (code<.5 || code>2.5 && code<3.5 || code>4.5 && code<5.5) {
      base=mix(base,vec3(dot(base,vec3(.3,.6,.1))),.14*worn);
      // Of 71 old houses in open photographs one lets go of its paint for all to see and two more a little: low down, on the side of the
      // sun and the rain, in thin strokes along the laps.
      float bare=smoothstep(.6,.8,worn)*step(.77,bHash(vec2(seed*77.,5.)));
      if (bare>0.) {
        float at=bNoise(p*vec2(1.1,2.3)+seed*61.)*.5+bNoise(p*vec2(4.,37.))*.5,low=1.-smoothstep(.2,2.6,p.y),open=clamp(.5+.55*gN.z-.4*gN.x,0.,1.);
        float edge=.84-.13*low-.07*open,peel=smoothstep(edge,edge+.04,at)*bare*(1.-smoothstep(.02,.1,px));
        base=mix(base,vec3(.3,.275,.24)*(.8+.4*bNoise(vec2(p.x*3.,p.y*90.))),peel*.75);
        gRough=mix(gRough,.92,peel);
      }
    } else if (code>.5 && code<1.5) {
      float salt=smoothstep(.5,.85,bNoise(p*vec2(1.7,3.1)+seed*23.)*.6+bNoise(p*vec2(13.,17.))*.4)*(1.-smoothstep(.2,1.1,p.y))*worn;
      base=mix(base,base*1.25+.05,salt*.6);
    } else if (code<2.5) {
      float crack=1.-smoothstep(.0015,.004+px*.8,abs(bNoise(p*vec2(.9,1.2)+bNoise(p*7.)*.09+seed*37.)-.5)*.6);
      tone*=1.-.3*crack*worn*(1.-smoothstep(.008,.03,px))*step(.55,bNoise(p*.31+seed*11.));
      tone*=1.-.08*worn*step(.72,bNoise(floor(p/vec2(1.7,1.1))+seed*9.));
    }
    base=mix(base,vec3(.17,.19,.12),film*.42);
  }
  // Weather: rain streaks, splash above the foundation, soft shade tucked under the roof.
  float streak=bNoise(vec2(p.x*1.9,p.y*.11+seed*43.));
  float head=max(0.,vWallA.x);
  ${LAPS?'// Render is one skin, floated in a day: what clouds it is years, not the trowel.\n  float skin=code>1.5 && code<2.5 || code>5.5 && code<6.5?.3:1.;':''}
  tone*=mix(1.,wallWeather(large,streak,p.y,head,px),${LAPS?'mix(.35,.8,step(.9,skin))':'.8'}+.7*worn);
  float under=exp(-head*2.05);
  float toe=1.-smoothstep(0.,.44,p.y);
  gAO=1.-.62*under-.26*toe;
  tone*=1.-.19*under-.15*bBand(head,-.08,.055,px)-.08*toe;
  gRough=clamp(gRough+(large-.5)*.075,.36,1.);
  // No wall is true: a sun that rakes it finds the swells.
  gNm.xy+=(vec2(large,streak)-.5)*vec2(.07,.05);
  // Where the sun never dries it a wall is grown over from the foot up.
  float damp=smoothstep(.2,.9,-gN.z)*(1.-smoothstep(.1,1.6+1.2*streak,p.y));
  diffuseColor.rgb=uneven(base*tone,p+seed*37.,px,.2${LAPS?'*skin':''})*mix(vec3(1.),vec3(.82,.9,.78),damp*.7);
  gNm=normalize(gNm);
}
`;
export const wallMaterial=uniforms=>surfaceMaterial('wall',{uniforms,
  vertexPars:'attribute vec2 aWall;\nvarying vec2 vWallA;\nvarying vec2 vUV2;\n',
  vertexMain:'vWallA=aWall;vUV2=uv;\n',pars:PARS,surface:SURFACE});
