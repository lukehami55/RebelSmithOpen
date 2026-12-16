// Map drawing for the corner map and the full-screen map. Streets, water, parks, buildings and names
// come as pictures from the map worker; until the first one, or without it, the lanes of the finished
// tiles are drawn instead.
import {clamp} from './core/math.js';
import {paintCoverage} from './nav/coverage.js';
import {createMapSource} from './nav/map-source.js';
import {available,linked,SITES,distance} from './zombies/operation.js';
import {plates,siteArt} from './zombies/insignia.js';

const dies=new Map();

const C={land:'#171b20',water:'#17425c',building:'#39424b',casing:'#0e1114',road:['#4d565f','#8a949e','#aeb6be','#d9dee2'],neon:'#76ff03',ink:'#0b0c0e'};
const major=l=>l.speed>22 || /motorway|trunk/.test(l.cls ?? '')?3:/primary|secondary/.test(l.cls ?? '') || l.speed>14.5?2:/service|track|alley/.test(l.cls ?? '') || l.minor?0:1;
const FONT='"Inter","Segoe UI",system-ui,sans-serif';

export function createMapPainter({world,index}) {
  const source=createMapSource(world),paths=new WeakMap(),widths=new Map();
  let plain=null,plainAt=-1e9,plainX=0,plainZ=0;
  /** The plain picture: only what the finished tiles hold. */
  function refresh(x,z,now) {
    if (now-plainAt<2500 && Math.hypot(x-plainX,z-plainZ)<200) return;
    plainAt=now;plainX=x;plainZ=z;
    const raw=world.mapData?.(x,z,900),poly=list=>{
      const path=new Path2D();
      for (const item of list ?? []) for (const ring of Array.isArray(item)?[item]:[item.outer]) if (ring?.length) {ring.forEach(([px,pz],i)=>i?path.lineTo(px,pz):path.moveTo(px,pz));path.closePath();}
      return path;
    };
    plain=raw?{water:poly(raw.water),buildings:poly(raw.buildings)}:null;
  }
  const lanePath=lane=>{
    let p=paths.get(lane);
    if (!p) {p=new Path2D();lane.points.forEach(([x,,z],i)=>i?p.lineTo(x,z):p.moveTo(x,z));paths.set(lane,p);}
    return p;
  };
  // A destination trace starts at the car and stops at the projected pin.
  // Build it once per guidance sample for both maps, even on long lanes.
  function routePath(road) {
    if (paths.has(road)) return paths.get(road);
    const p=new Path2D();
    if (road.path) road.path.forEach(([x,z],i)=>i?p.lineTo(x,z):p.moveTo(x,z));
    else for (const [i,lane] of road.lanes.entries()) {
      const start=i===0?road.start:0,end=i===road.lanes.length-1?road.end:lane.length;
      const a=index.at(lane,start,{}),b=index.at(lane,end,{});
      p.moveTo(a.x,a.z);
      for (let j=a.i+1;j<=b.i;j++) p.lineTo(lane.points[j][0],lane.points[j][2]);
      p.lineTo(b.x,b.z);
    }
    paths.set(road,p);
    return p;
  }
  function lanes(ctx,view,now) {
    refresh(view.x,view.z,now);
    if (plain) {
      ctx.fillStyle=C.water;ctx.fill(plain.water);
      if (view.scale>.35) {ctx.fillStyle=C.building;ctx.fill(plain.buildings);}
    }
    ctx.lineCap='round';ctx.lineJoin='round';
    const px=1/view.scale;
    for (let pass=0;pass<2;pass++) for (let k=0;k<4;k++) {
      ctx.strokeStyle=pass===0?C.casing:C.road[k];
      // Every resident lane: a straight street may have no vertex anywhere near the player.
      for (const lane of index.list) {
        if (major(lane)!==k) continue;
        ctx.lineWidth=Math.max([1.1,2,2.6,3][k]*px,(lane.width ?? 3.4)*1.12)+(pass===0?1.6*px:0);
        ctx.stroke(lanePath(lane));
      }
    }
  }
  const measure=(ctx,text,size)=>{const k=size+text;if (!widths.has(k)) {if (widths.size>600) widths.clear();widths.set(k,ctx.measureText(text).width);}return widths.get(k);};

  /**
   * Draw into ctx (w x h CSS pixels at dpr). view {id,x,z,scale px per m,rotation,anchor}.
   * marks {car,person,drone,target,radius,pin}; player {x,z,yaw}; waypoint {x,z,hidden}; limit: most names; north false hides the N.
   * Returns whether street pictures were there to draw.
   */
  function draw(ctx,w,h,dpr,view,{player,marks,waypoint=null,road=null,now,north=true,limit=5,size=10,avoid=34}) {
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.fillStyle=C.land;ctx.fillRect(0,0,w,h);
    const cx=w/2,cy=h*view.anchor,reach=Math.hypot(w/2,Math.max(cy,h-cy))/view.scale,cos=Math.cos(view.rotation),sin=Math.sin(view.rotation);
    source.open(world.source?.origin ?? world.origin ?? null);
    const got=source.view(view.id,{x:view.x,z:view.z,scale:view.scale*dpr,reach});
    ctx.save();
    ctx.translate(cx,cy);ctx.rotate(view.rotation);ctx.scale(view.scale,view.scale);
    const stamp=(p,alpha)=>{
      const side=p.size/p.scale;
      ctx.globalAlpha=alpha;
      ctx.drawImage(p.bitmap,p.x-view.x-side/2,p.z-view.z-side/2,side,side);
      ctx.globalAlpha=1;
    };
    if (!got || got.fade<1 && !got.under) {ctx.save();ctx.translate(-view.x,-view.z);lanes(ctx,view,now);paintCoverage(ctx,source.origin,view.scale);ctx.restore();}
    if (got) {
      ctx.imageSmoothingQuality='high';
      if (got.under && got.fade<1) stamp(got.under,1);
      stamp(got.picture,got.fade);
    }
    const routed=road && (road.path || road.end!=null);
    if (road && (view.scale>.15 || routed && view.scale>.05)) {
      ctx.translate(-view.x,-view.z);
      ctx.lineJoin=ctx.lineCap='round';
      for (let pass=0;pass<2;pass++) {
        ctx.strokeStyle=pass?(routed?C.neon:'#fff'):C.ink;
        ctx.lineWidth=(pass?2.5:5.5)/view.scale;
        if (routed) ctx.stroke(routePath(road));
        else for (const lane of road.lanes) ctx.stroke(lanePath(lane));
      }
    }
    ctx.restore();
    const at=(x,z)=>{const dx=(x-view.x)*view.scale,dz=(z-view.z)*view.scale;return [cx+dx*cos-dz*sin,cy+dx*sin+dz*cos];};
    if (got && limit) names(ctx,w,h,got.picture,view,at,player && at(player.x,player.z),limit,size,avoid);
    if (marks.target) {
      const [x,y]=at(marks.target.x,marks.target.z);
      ctx.strokeStyle='#ffb347';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,Math.max(5,marks.radius*view.scale),0,7);ctx.stroke();
      ctx.beginPath();ctx.moveTo(x-5,y);ctx.lineTo(x+5,y);ctx.moveTo(x,y-5);ctx.lineTo(x,y+5);ctx.stroke();
    }
    const dot=(m,color,label)=>{
      if (!m) return;
      const [px,py]=at(m.x,m.z),x=clamp(px,11,w-11),y=clamp(py,11,h-11);
      ctx.fillStyle='rgba(0,0,0,.6)';ctx.beginPath();ctx.arc(x,y,8.5,0,7);ctx.fill();
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,7,0,7);ctx.fill();
      ctx.fillStyle=C.ink;ctx.font=`700 9px ${FONT}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,x,y+.5);
    };
    dot(marks.car,'#f5f7fa','C');dot(marks.drone,'#9fd8e6','D');dot(marks.person,'#d8c48a','P');
    if (marks.squad) {
      const {operation:op,ally,down,enemies}=marks.squad;
      function stamp(p,color,kind) {
        if(!p) return;
        if(!dies.has(kind)) dies.set(kind,new Path2D(plates[kind]));
        const [x,y]=at(p.x,p.z);
        ctx.save();ctx.translate(clamp(x,12,w-12),clamp(y,12,h-12));
        ctx.beginPath();ctx.arc(0,0,9,0,7);ctx.fillStyle='#110e09';ctx.fill();
        ctx.strokeStyle=color;ctx.lineWidth=1.2;ctx.stroke();
        ctx.translate(-6,-6);ctx.scale(.375,.375);ctx.fillStyle=color;
        ctx.fill(dies.get(kind),'evenodd');ctx.restore();
      }
      if (op) {
        if (player && linked(op)) for (const e of enemies) {
          if (e.fall!==null || distance(e,player)>55) continue;
          const [x,y]=at(e.x,e.z);
          ctx.beginPath();ctx.arc(x,y,e.brute?4.2:2.8,0,7);
          ctx.strokeStyle='#231719';ctx.lineWidth=2;ctx.stroke();
          ctx.fillStyle=e.brute?'#ffa542':'#ff524f';ctx.fill();
        }
        op.sites.forEach((site,i)=>{
          if (i===0 && linked(op)) {stamp(site,'#ffa75c','radio');return;}
          if (!available(op,i)) return;
          const color=i===2?'#7fffd0':'#ffd47a';
          if (i!==1 && op.hold[i]>=SITES[i].hold) {
            ctx.beginPath();ctx.arc(...at(site.x,site.z),SITES[i].radius*view.scale,0,7);
            ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.stroke();
          }
          stamp(site,color,siteArt[i]);
        });
      }
      stamp(ally,down?'#ff8062':'#86f0ff',down?'plus':'ally');
    }
    if (waypoint) flag(ctx,w,h,at(waypoint.x,waypoint.z),player?at(player.x,player.z):[cx,cy],waypoint.hidden);
    if (marks.pin) {
      const [x,y]=at(marks.pin.x,marks.pin.z);
      ctx.fillStyle=marks.pin.outside?'#ffb35c':C.neon;ctx.strokeStyle=C.ink;ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-9,y-17);ctx.lineTo(x-4,y-30);ctx.lineTo(x+10,y-30);ctx.lineTo(x+9,y-17);ctx.closePath();ctx.stroke();ctx.fill();
    }
    if (player) {
      const [x,y]=at(player.x,player.z);
      ctx.save();ctx.translate(x,y);ctx.rotate(view.rotation+Math.PI-player.yaw);
      ctx.beginPath();ctx.moveTo(0,-11.5);ctx.lineTo(8,8.5);ctx.lineTo(0,4.4);ctx.lineTo(-8,8.5);ctx.closePath();
      ctx.lineWidth=4;ctx.lineJoin='round';ctx.strokeStyle='rgba(11,12,14,.85)';ctx.stroke();ctx.fillStyle='#fff';ctx.fill();
      ctx.restore();
    }
    if (north) {
      const a=view.rotation-Math.PI/2,k=1/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))),r=Math.min(w,h)/2-13,x=w/2+Math.cos(a)*k*r*(w>h?1:1),y=h/2+Math.sin(a)*k*r;
      ctx.save();ctx.translate(x,y);
      ctx.fillStyle='rgba(11,12,14,.86)';ctx.beginPath();ctx.arc(0,0,10,0,7);ctx.fill();
      ctx.rotate(view.rotation);
      ctx.fillStyle=C.neon;ctx.beginPath();ctx.moveTo(0,-9.5);ctx.lineTo(3.4,-4.8);ctx.lineTo(-3.4,-4.8);ctx.closePath();ctx.fill();
      ctx.rotate(-view.rotation);
      ctx.fillStyle='#fff';ctx.font=`750 10px ${FONT}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('N',Math.cos(a)*-1.6,Math.sin(a)*-1.6+.8);
      ctx.restore();
    }
    return Boolean(got);
  }
  const boxes=[];
  function names(ctx,w,h,p,view,at,me,limit,size,avoid) {
    boxes.length=0;
    let drawn=0;
    const shown=new Set();
    const put=(x,y,a,half,tall)=>{
      const r=Math.abs(Math.cos(a))*half+Math.abs(Math.sin(a))*tall+3,q=Math.abs(Math.sin(a))*half+Math.abs(Math.cos(a))*tall+3;
      if (x-r<2 || x+r>w-2 || y-q<2 || y+q>h-2 || me && Math.abs(x-me[0])<r+avoid*.5 && Math.abs(y-me[1])<q+avoid*.5) return false;
      if (view.id==='full' && (y-q<52 || x+r>w-66 && y-q<164)) return false;
      for (const b of boxes) if (Math.abs(b[0]-x)<b[2]+r && Math.abs(b[1]-y)<b[3]+q) return false;
      boxes.push([x,y,r,q]);
      return true;
    };
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.strokeStyle='rgba(11,12,14,.92)';
    if (view.scale<.09 || view.id==='full') {
      ctx.font=`650 ${size+1.5}px ${FONT}`;ctx.fillStyle='#f5f7fa';ctx.lineWidth=3.5;
      for (const n of p.places) {
        const [x,y]=at(n.x,n.z);
        if (drawn>=(view.scale<.09?limit:3)) break;
        if (shown.has(n.t) || !put(x,y,0,measure(ctx,n.t,size+1.5)/2,9)) continue;
        ctx.fillStyle=n.c==='water'?'#b5e5ff':'#f5f7fa';
        ctx.strokeText(n.t,x,y);ctx.fillText(n.t,x,y);shown.add(n.t);drawn++;
      }
    }
    ctx.font=`600 ${size}px ${FONT}`;ctx.lineWidth=3;
    for (const n of p.names) {
      if (drawn>=limit) break;
      if (n.k<2 && view.scale<.38 || n.k===0 && view.scale<1) continue;
      if (shown.has(n.t)) continue;
      const wide=measure(ctx,n.t,size);
      if (n.len*view.scale<wide*.85) continue;
      let a=n.a+view.rotation;
      a=Math.atan2(Math.sin(a),Math.cos(a));
      if (a>Math.PI/2) a-=Math.PI;else if (a<-Math.PI/2) a+=Math.PI;
      const [x,y]=at(n.x,n.z);
      if (!put(x,y,a,wide/2,size*.6)) continue;
      ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.strokeText(n.t,0,.5);ctx.fillStyle=n.k>2?'#fff':'#d3d8de';ctx.fillText(n.t,0,.5);ctx.restore();
      shown.add(n.t);drawn++;
    }
  }
  /** The waypoint, or an arrow at the rim toward it. */
  function flag(ctx,w,h,[x,y],[px,py],faint) {
    ctx.save();
    ctx.globalAlpha=faint?.45:1;
    const pad=15,out=x<pad || y<pad || x>w-pad || y>h-pad;
    if (!out) {
      ctx.translate(x,y);ctx.rotate(Math.PI/4);
      ctx.fillStyle=C.neon;ctx.strokeStyle=C.ink;ctx.lineWidth=3;ctx.beginPath();ctx.rect(-5.5,-5.5,11,11);ctx.stroke();ctx.fill();
      ctx.fillStyle=C.ink;ctx.fillRect(-1.8,-1.8,3.6,3.6);
    } else {
      const dx=x-px,dy=y-py,t=Math.min(dx>0?(w-pad-px)/dx:dx<0?(pad-px)/dx:1e9,dy>0?(h-pad-py)/dy:dy<0?(pad-py)/dy:1e9);
      ctx.translate(px+dx*t,py+dy*t);ctx.rotate(Math.atan2(dy,dx));
      ctx.fillStyle=C.neon;ctx.strokeStyle=C.ink;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-6,-7.5);ctx.lineTo(-2.5,0);ctx.lineTo(-6,7.5);ctx.closePath();ctx.stroke();ctx.fill();
    }
    ctx.restore();
  }
  /** Map pixel to world. */
  const unproject=(px,py,w,h,view)=>{
    const dx=(px-w/2)/view.scale,dz=(py-h*view.anchor)/view.scale,c=Math.cos(-view.rotation),s=Math.sin(-view.rotation);
    return {x:view.x+dx*c-dz*s,z:view.z+dx*s+dz*c};
  };
  return {draw,unproject,source,invalidate() {plainAt=-1e9;},dispose:()=>source.dispose()};
}
