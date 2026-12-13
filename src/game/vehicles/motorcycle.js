// A road motorcycle and its rider share one indexed shell and one instance.
// +z forward. The width includes the leaned rider and both mirrors.
import {M,LIGHT,Shell} from './shell.js';
import {pod} from './parts.js';

export const motorcycle={motorcycle:true,length:2.1,width:1.30,height:1.69,front:1.05,end:-1.05,rear:-1.05,track:0,
  axles:[.735,-.735],radius:.315,mass:310,clear:.19,light:[.845,.965],tail:[.814,.884]};

const JACKET=[.049,.067,.091,0,.73,0],DENIM=[.025,.033,.05,0,.84,0],HELMET=[.75,.75,.72,.16,.24,.08];
const REAR=1,FRONT=2,FORK=3,ARM=4,LEG=5,HEAD=6,RIDER=7;

const unit=v=>{const l=Math.hypot(...v);return v.map(x=>x/l);};
const cross=([x,y,z],[i,j,k])=>[y*k-z*j,z*i-x*k,x*j-y*i];
// The UV pair is unused by the plain material. It identifies each joint
// and the blend along the sleeve or trouser leg, without another attribute.
function tag(S,start,id,t=0) {
  for (let i=start;i<S.count;i++) {S.u[2*i]=id;S.u[2*i+1]=t;}
}

// Tapered, smoothly lit links. End caps are buried in the neighbouring
// joints unless exposed at a bar end or the hub.
function link(S,a,b,r,R,m,n,id=0,t=0,T=t,cap=false) {
  const axis=unit(b.map((v,i)=>v-a[i])),u=unit(cross(axis,Math.abs(axis[0])>.95?[0,1,0]:[1,0,0])),v=cross(axis,u);
  const base=S.count,tip=(r-R)/Math.hypot(...b.map((q,i)=>q-a[i]));
  for (let k=0;k<n;k++) {
    const f=k*2*Math.PI/n,d=u.map((q,i)=>q*Math.cos(f)+v[i]*Math.sin(f)),normal=unit(d.map((q,i)=>q+axis[i]*tip));
    S.vertex(...a.map((q,i)=>q+r*d[i]),m,0,normal);tag(S,S.count-1,id,t);
    S.vertex(...b.map((q,i)=>q+R*d[i]),m,0,normal);tag(S,S.count-1,id,T);
    const j=base+2*k,h=base+2*((k+1)%n);
    S.quad(j,h,h+1,j+1);
  }
  if (cap) for (let k=0;k<2;k++) {
    const normal=k?axis:axis.map(q=>-q),start=S.count;
    for (let i=0;i<n;i++) {
      const j=3*(base+2*(k?i:n-1-i)+k);
      S.vertex(S.p[j],S.p[j+1],S.p[j+2],m,0,normal);
      if (i>1) S.tri(start,start+i-1,start+i);
    }
    tag(S,start,id,k?T:t);
  }
}

function wheel(S,z,near,mid) {
  const n=near?24:mid?12:8,start=S.count,y=motorcycle.radius;
  const point=(x,r,k)=>[x,y+r*Math.cos(k*2*Math.PI/n),z+r*Math.sin(k*2*Math.PI/n)];
  // The front and rear use a rounded tread. Beyond the middle tier the
  // wheel fits in a handful of pixels, with no need for separate spokes.
  const width=z>0?.064:.086;
  if (!near) {
    link(S,[-width,y,z],[width,y,z],y,y,M.rubber,n,0,0,0,true);
    if (mid) link(S,[-width-.002,y,z],[width+.002,y,z],.205,.205,M.dark,8,0,0,0,true);
  } else {
    const section=[[-.74,.212],[-1,.248],[-.8,.292],[0,.315],[.8,.292],[1,.248],[.74,.212]];
    const base=S.count;
    for (let k=0;k<n;k++) for (let j=0;j<section.length;j++) {
      const [a,r]=section[j],p=point(a*width,r,k),normal=unit([a,p[1]===y?0:(p[1]-y)*(r-.243)*54,(p[2]-z)*(r-.243)*54]);
      S.vertex(...p,M.rubber,0,normal);
      const i=base+k*section.length+j,l=base+((k+1)%n)*section.length+j;
      if (j+1<section.length) S.quad(i,l,l+1,i+1);
    }
    // Inner rolled rim. The rotor and spoke gaps remain open at close range.
    const rim=S.count;
    for (let k=0;k<n;k++) {
      const p=point(0,.212,k),normal=unit([0,y-p[1],z-p[2]]);
      for (const side of [-1,1]) S.vertex(...point(side*width*.74,.212,k),M.alloy,0,normal);
      const i=rim+k*2,l=rim+((k+1)%n)*2;
      S.quad(i,i+1,l+1,l);
    }
    for (let j=0;j<6;j++) link(S,point(0,.042,j*n/6),point(0,.218,(j+.22)*n/6),.024,.013,M.dark,4);
    link(S,[-.09,y,z],[.09,y,z],.053,.053,M.alloy,8,0,0,0,true);
    const rotor=z>0?-1:1;
    link(S,[rotor*.043,y,z],[rotor*.052,y,z],.141,.141,M.alloy,16,0,0,0,true);
    link(S,[rotor*.052,y,z],[rotor*.061,y,z],.084,.084,M.dark,12,0,0,0,true);
  }
  tag(S,start,z>0?FRONT:REAR);
}

// Sections are [height, fore/aft centre, half width, half depth] for
// clothing and [station, height, half width, half depth] for bodywork.
// The same stations make the visor flush with the wrap of the helmet.
function loft(S,rows,m,n,id=0,angle=Math.PI) {
  const start=S.count,closed=angle===Math.PI,stride=closed?n:n+1;
  for (let j=0;j<rows.length;j++) {
    const [h,z,w,r]=rows[j],a=rows[Math.max(0,j-1)],b=rows[Math.min(rows.length-1,j+1)];
    for (let i=0;i<stride;i++) {
      const phi=angle*(i*2/n-1),x=Math.sin(phi),y=Math.cos(phi);
      const normal=unit(cross([w*y,0,-r*x],[(b[2]-a[2])*x,b[0]-a[0],b[1]-a[1]+(b[3]-a[3])*y]));
      const k=S.count,next=k+1-(i===n-1 && closed?n:0);
      if (id) S.vertex(w*x,h,z+r*y,m,0,normal);
      else S.vertex(w*x,z-r*y,h,m,0,[normal[0],-normal[2],normal[1]]);
      if (j && i<n) S.quad(k-stride,next-stride,next,k);
    }
  }
  if (closed) for (const end of [0,1]) {
    const k=start+(end?rows.length-1:0)*n,ring=[];
    for (let i=0;i<n;i++) ring.push(S.p.slice(3*(k+i),3*(k+i+1)));
    S.face(end?ring:ring.reverse(),m);
  }
  tag(S,start,id);
}

function outfit(S,near) {
  const n=near?16:6;
  loft(S,[[.86,-.19,.161,.126],[.933,-.167,.174,.14],[1.045,-.119,.158,.132],
    [1.213,-.052,.203,.141],[1.286,-.021,.221,.131],[1.345,.006,.166,.111],[1.37,.016,.092,.093]],JACKET,n,RIDER);
  link(S,[0,1.337,.015],[0,1.462,.058],.096,.082,M.black,n,RIDER);
  const shell=[[1.372,.111,.084,.127],[1.405,.103,.124,.166],[1.465,.088,.142,.185],
    [1.515,.076,.15,.178],[1.581,.065,.148,.16],[1.636,.058,.121,.133],[1.675,.055,.074,.084],[1.69,.055,.021,.027]];
  loft(S,shell,HELMET,n,HEAD);
  const wrap=(rows,d)=>rows.map(([h,z,w,r])=>[h,z,w+d,r+d]);
  const visor=shell.slice(2,5);
  loft(S,wrap(visor,.007),M.glass,n/2,HEAD,Math.PI/2);
  if (!near) return;
  loft(S,wrap([shell[1], [1.416,.1,.129,.17]],.003),M.black,n,HEAD);
  loft(S,[[1.47,.088,.151,.193],[1.48,.085,.153,.192]],M.gloss,n/2,HEAD,Math.PI/2);
  for (const d of [-1,1]) {
    link(S,[.145*d,1.524,.076],[.16*d,1.524,.076],.032,.03,M.dark,8,HEAD,0,0,true);
    link(S,[.16*d,1.524,.076],[.162*d,1.524,.076],.016,.016,M.alloy,8,HEAD,0,0,true);
  }
  loft(S,[[1.213,-.052,.206,.144],[1.237,-.042,.212,.14]],M.white,n,RIDER);
  loft(S,[[.927,-.17,.175,.142],[.95,-.16,.175,.142]],M.black,n,RIDER);
}

function coachwork(S,near) {
  const n=near?12:6;
  // Rise over the rear tyre, dip under the rider, flare around the tank.
  loft(S,[[-.882,.824,.098,.056],[-.742,.814,.15,.071],[-.513,.765,.164,.071],
    [-.306,.711,.15,.054],[-.038,.685,.133,.054],[.173,.709,.122,.07]],M.paint,n);
  loft(S,[[-.769,.879,.108,.024],[-.701,.91,.15,.046],[-.49,.867,.166,.057],
    [-.384,.807,.16,.042],[-.224,.784,.145,.043],[-.054,.789,.119,.067],[.035,.802,.096,.065]],M.rubber,n);
  loft(S,[[-.082,.787,.102,.062],[.044,.807,.142,.111],[.189,.849,.186,.146],
    [.307,.878,.202,.144],[.417,.885,.171,.104],[.466,.89,.087,.074]],M.paint,n);
  link(S,[0,.996,.299],[0,1.029,.299],.054,.054,M.alloy,n,0,0,0,true);
  S.box(-.109,.806,-.883,.109,.878,-.858,M.red);
  link(S,[-.184,.798,-.869],[.184,.798,-.869],.014,.014,M.dark,4);
  link(S,[-.184,.903,.655],[.184,.903,.655],.014,.014,M.dark,4,FORK);
  if (!near) return;
  // A finned block ahead of the crankcase, with frame and collector.
  S.box(-.164,.404,.132,.164,.704,.337,M.dark);
  for (let k=0;k<5;k++) {
    const y=.508+k*.04;
    S.box(-.175,y,.121,.175,y+.012,.35,M.alloy);
  }
  for (const d of [-1,1]) {
    link(S,[d*.144,.561,-.134],[d*.144,.755,-.578],.024,.022,M.dark,6);
    link(S,[d*.144,.561,-.134],[d*.127,.841,.408],.023,.029,M.gloss,6);
    link(S,[d*.105,.245,-.375],[-.261,.361,-.38],.031,.048,M.alloy,6);
  }
}

export function buildMotorcycle(detail='near') {
  const S=new Shell(),near=detail==='near',mid=detail==='mid',low=detail==='low',far=detail==='far',close=near || mid;
  const n=near?10:mid?6:low?5:4,rows=near?5:far?2:3,bars=near?7:4;
  function shape(p,r,m,id=0,t=0,power=.72) {
    const start=S.count;
    pod(S,p,r,m,{n,rows,power});
    tag(S,start,id,t);
  }
  wheel(S,motorcycle.axles[0],near,mid);
  wheel(S,motorcycle.axles[1],near,mid);
  shape([0,.515,-.04],[.155,.268,.369],M.dark);
  if (close) {
    coachwork(S,near);
    // Tie the frame to the steering head. The upper yoke turns with
    // the fork, while the head tube stays on the motorcycle's centreline.
    link(S,[0,.752,.312],[0,.892,.54],.06,.052,M.dark,bars);
    link(S,[0,.832,.563],[0,1.009,.504],.046,.046,M.dark,bars);
    link(S,[-.114,.981,.513],[.114,.981,.513],.039,.039,M.black,bars,FORK);
    if (near) {
      link(S,[-.18,.46,.008],[.18,.46,.008],.161,.161,M.black,n,0,0,0,true);
      shape([0,1.008,.57],[.135,.102,.106],M.glass,FORK);
    }
    link(S,[0,.907,.534],[0,.907,.752],.084,.133,M.paint,n,FORK,0,0,true);
    if (near) link(S,[0,.907,.751],[0,.907,.773],.134,.12,M.dark,n,FORK,0,0,true);
    const fender=S.count;
    for (let i=-3;i<=3;i++) for (let j=-2;j<=2;j++) {
      const a=i*.27,r=.361-.009*j*j,point=[j*.043,.315+r*Math.cos(a),.735+r*Math.sin(a)];
      const k=S.vertex(...point,M.paint,0,unit([j*.4,Math.cos(a),Math.sin(a)]));
      if (i>-3 && j>-2) S.quad(k-6,k-1,k,k-5);
    }
    tag(S,fender,FORK);
    S.box(-.104,.635,-.946,.104,.753,-.933,M.plate);
    link(S,[0,.81,-.77],[0,.692,-.925],.035,.033,M.dark,4);
    link(S,[0,1.022,.505],[0,1.066,.43],.045,.045,M.dark,bars,FORK);
    link(S,[-.369,1.056,.393],[.369,1.056,.393],.019,.019,M.black,bars,FORK,0,0,true);
    link(S,[-.265,.358,-.38],[-.195,.471,-.776],.062,.091,M.alloy,n,0,0,0,true);
    if (near) link(S,[-.195,.471,-.776],[-.192,.475,-.783],.068,.068,M.under,n,0,0,0,true);
    for (const side of [-1,1]) {
      const x=side*.105;
      link(S,[x,.315,-.735],[x,.41,-.106],.027,.047,M.dark,bars);
      link(S,[x,.315,.735],[x,.74,.594],.037,.037,M.gloss,bars,FORK);
      link(S,[x,.74,.594],[x,1.03,.497],.024,.024,M.alloy,bars,FORK);
      link(S,[side*.27,1.05,.41],[side*.388,1.193,.444],.012,.011,M.dark,4,FORK);
      shape([side*.39,1.19,.442],[.067,.039,.034],M.gloss,FORK);
      if (near) {
        link(S,[side*.115,.215,-.112],[side*.272,.215,-.112],.018,.018,M.dark,5);
        link(S,[side*.115,.215,-.112],[side*.157,.361,-.118],.022,.022,M.dark,5);
        link(S,[side*.18,.46,.008],[side*.193,.46,.008],.126,.126,M.alloy,12,0,0,0,true);
        link(S,[x,.336,-.497],[x,.734,-.373],.039,.041,M.chrome,7);
        link(S,[x,.521,.32],[x,.22,.197],.029,.029,M.alloy,6);
        link(S,[x,.22,.197],[x,.247,-.375],.029,.029,M.alloy,6);
        shape([side*.39,1.19,.414],[.055,.029,.01],M.chrome,FORK);
      }
      for (const z of [-.869,.655]) {
        const left=side>0,x=side*.182,h=z<0?.798:.903,start=S.count;
        S.box(x-.027,h-.021,z-.026,x+.027,h+.021,z+.026,M.amber,left?LIGHT.left:LIGHT.right);
        if (z>0) tag(S,start,FORK);
      }
    }
  } else {
    shape([0,.828,.216],[.204,.18,.266],M.paint);
    shape([0,.776,-.464],[.156,.104,.419],M.paint);
    link(S,[0,.315,.735],[0,.985,.516],.076,.085,M.dark,4,FORK);
    if (low) link(S,[0,.315,-.735],[0,.475,0],.059,.062,M.dark,4);
  }
  const lamp=S.count;
  S.face(Array.from({length:close?12:4},(_,i)=>{
    const a=(i+.5)*Math.PI*2/(close?12:4);
    return [.11*Math.cos(a),.907+.11*Math.sin(a),.774];
  }),M.lamp,LIGHT.head);
  tag(S,lamp,FORK);
  S.face([[.113,.814,-.884],[-.113,.814,-.884],[-.094,.884,-.884],[.094,.884,-.884]],M.red,LIGHT.tail);

  // Hip on saddle, slight forward lean, shoulders relaxed and elbows low.
  if (close) {
    outfit(S,near);
    shape([0,.89,-.19],[.169,.108,.148],DENIM,RIDER,0,.96);
  } else {
    link(S,[0,.819,-.209],[0,1.338,.012],.159,.204,JACKET,n,RIDER,0,0,true);
    shape([0,1.517,.094],[.148,.173,.182],HELMET,HEAD,0,.82);
    if (!far) shape([0,1.539,.173],[.145,.083,.105],M.glass,HEAD,0,.61);
  }
  for (const d of [-1,1]) {
    const hip=[d*.118,.868,-.216],knee=[d*.211,.595,.14],ankle=[d*.222,.309,-.148];
    const shoulder=[d*.181,1.279,.002],elbow=[d*.283,1.075,.123],hand=[d*.314,1.056,.393];
    if (far) {
      link(S,hip,ankle,.12,.072,DENIM,4,LEG,0,2);
      link(S,shoulder,hand,.087,.057,JACKET,4,ARM,0,1);
      continue;
    }
    link(S,hip,knee,.116,.088,DENIM,bars,LEG,0,1);
    link(S,knee,ankle,.088,.059,DENIM,bars,LEG,1,2);
    shape([d*.222,.281,-.073],[.071,.062,.145],M.black,LEG,2,.54);
    link(S,shoulder,elbow,.089,.065,JACKET,bars,ARM,0,.28);
    link(S,elbow,hand,.068,.044,JACKET,bars,ARM,.28,1);
    if (close) {
      shape(shoulder,[.094,.088,.09],JACKET,ARM);
      shape(knee,[.092,.092,.092],DENIM,LEG,1);
      shape(elbow,[.068,.072,.068],JACKET,ARM,.28);
      if (near) {
        shape(hand,[.064,.053,.062],M.gloss,ARM,1);
        shape([d*.222,.239,-.073],[.074,.02,.148],M.rubber,LEG,2,.4);
        link(S,[d*.283,1.072,.169],[d*.291,1.07,.207],.067,.063,M.white,bars,ARM,.42,.51);
      }
    }
  }
  return S;
}
