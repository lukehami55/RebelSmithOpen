// The way from here to the target seen from above, under the bar. It is laid out once for a lie, with the target at the top, and stands still
// while the ball crosses it.
import {crownOf} from './crowns.js';
import {wayOn} from './disc/course.js';
import {el} from './dom.js';

const WIDE=278,HIGH=252,EDGE=26,FOOT=22;

/** Where the map lies for a lie: point(x,z) -> its place on it, scale: units a metre, and the middle and reach of what it shows. Pure. */
export function layOut({x:ox,z:oz},t) {
  const s={x:ox,z:oz},way=[[ox,oz],...wayOn(s,t.route ?? []).slice(0,-1),[t.x,t.z]],yaw=Math.atan2(t.x-s.x,t.z-s.z),sin=Math.sin(yaw),cos=Math.cos(yaw);
  const turned=(x,z)=>[(z-s.z)*sin-(x-s.x)*cos,(x-s.x)*sin+(z-s.z)*cos];
  const all=way.map(p=>turned(...p)),across=all.map(p=>p[0]),along=all.map(p=>p[1]);
  const left=Math.min(...across),right=Math.max(...across),low=Math.min(...along),high=Math.max(...along);
  const scale=Math.min((WIDE-2*EDGE)/Math.max(14,right-left),(HIGH-EDGE-FOOT-10)/Math.max(14,high-low)),mid=(left+right)/2;
  const point=(x,z)=>{const [a,b]=turned(x,z);return [WIDE/2+(a-mid)*scale,HIGH-FOOT-(b-low)*scale];};
  const back=(u,v)=>{const a=(u-WIDE/2)/scale+mid,b=(HIGH-FOOT-v)/scale+low;return [s.x-a*cos+b*sin,s.z+a*sin+b*cos];};
  return {point,back,scale,way,middle:back(WIDE/2,HIGH/2),reach:Math.hypot(WIDE,HIGH)/2/scale};
}

const circle=(g,x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};

/** What does not move: water, trees as wide as they are, buildings, the way. */
function ground(g,view,map,basket) {
  g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,WIDE,HIGH);
  if (view.waterAt) {
    const n=40,m=36,small=el('canvas',{width:n,height:m}),w=small.getContext('2d');
    w.fillStyle='#3d7fa8';
    for (let j=0;j<m;j++) for (let i=0;i<n;i++) {const p=view.waterAt(...map.back((i+.5)*WIDE/n,(j+.5)*HIGH/m));if (p && !(p.depth<.05)) w.fillRect(i,j,1,1);}
    g.imageSmoothingQuality='high';g.drawImage(small,0,0,WIDE,HIGH);
  }
  const trees=[];
  view.solids?.crowns?.(...map.middle,map.reach,trees);
  for (const t of trees) {
    const c=crownOf(t,0),[x,y]=map.point(t.x,t.z),r=Math.max(1.6,t.r*map.scale);
    circle(g,x,y,r,c.cone?'rgb(58 104 78 / .62)':'rgb(88 146 84 / .55)');
  }
  for (const c of view.colliders(...map.middle,map.reach)) {
    if (c.gone || c.type!=='prism' || !['building','wall','fence'].includes(c.kind)) continue;
    g.beginPath();
    for (const [x,z] of c.ring) g.lineTo(...map.point(x,z));
    g.closePath();g.fillStyle='#7d8894';g.fill();
  }
  g.beginPath();
  for (const p of map.way) g.lineTo(...map.point(...p));
  g.lineJoin=g.lineCap='round';g.lineWidth=5;g.strokeStyle='rgb(13 17 20 / .7)';g.stroke();
  g.lineWidth=2.4;g.strokeStyle='#8bf718';g.stroke();
  const [x,y]=map.point(...map.way.at(-1));
  if (basket) {
    // The basket as it stands there: its yellow band, chains, tray and pole.
    g.lineWidth=5.5;g.strokeStyle='#0d1114';g.strokeRect(x-8,y-14,16,18);
    g.strokeStyle='#dfe6ea';g.lineWidth=1.3;g.beginPath();
    for (const k of [-6,-2.4,2.4,6]) {g.moveTo(x+k,y-10);g.lineTo(x+k*.3,y+1);}
    g.moveTo(x,y-10);g.lineTo(x,y+14);g.stroke();
    g.fillStyle='#f1c322';g.fillRect(x-8,y-15,16,5);
    g.fillStyle='#dfe6ea';g.fillRect(x-9,y,18,4.5);
  } else {circle(g,x,y,10,'#0d1114');circle(g,x,y,8.6,'#fff');circle(g,x,y,5.8,'#d3202a');circle(g,x,y,2.6,'#fff');}
}

/** color: the ball's own. basket: the target is one. */
export function createShotPlan({color='#ff8a1f',basket=false}={}) {
  const canvas=el('canvas',{width:WIDE*2,height:HIGH*2,'aria-label':'The way to the target from above'}),still=el('canvas',{width:WIDE*2,height:HIGH*2});
  const node=el('div',{className:'rs-map rs-frame',hidden:true},canvas);
  let map=null,at=null,made=0,looks=0,trail=[],shown='';
  return {
    node,
    reset() {map=null;node.hidden=true;},
    /** resting: the ball lies where the next throw is from. */
    update(now,view,s,t,resting) {
      if (resting && (!map || Math.hypot(at.x-s.x,at.z-s.z)>.3 || Math.hypot(at.tx-t.x,at.tz-t.z)>.3)) {
        map=layOut(s,t);at={x:s.x,z:s.z,tx:t.x,tz:t.z};made=-Infinity;looks=0;trail=[];
      }
      if (!map) return;
      // What grows and stands comes with the tiles: looked at anew a few times.
      let fresh=false;
      if (resting && looks<5 && now-made>1200*looks) {ground(still.getContext('2d'),view,map,basket);made=now;looks++;fresh=true;}
      const p=map.point(s.x,s.z),key=p.map(v=>v.toFixed(1)).join();
      if (!fresh && key===shown) return;
      shown=key;node.hidden=false;
      if (!resting) trail.push(p);
      const g=canvas.getContext('2d');
      g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,WIDE*2,HIGH*2);g.drawImage(still,0,0);g.setTransform(2,0,0,2,0,0);
      if (trail.length>1) {g.beginPath();for (const q of trail) g.lineTo(...q);g.lineWidth=2.2;g.lineJoin='round';g.strokeStyle=color;g.stroke();}
      circle(g,...p,7,'#0d1114');circle(g,...p,5.4,color);
    },
  };
}
