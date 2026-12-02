// Map drawing for the rotating corner map and the full-screen map. Roads come from the lane
// graph, water and buildings from world.mapData(x,z,r) when the world provides it.
import {clamp} from './core/math.js';

const C={land:'#1d2420',park:'#22301f',water:'#1c3a4e',building:'#39403c',buildingEdge:'rgba(255,255,255,.06)',casing:'#121614',minor:'#59605c',street:'#8a918c',main:'#b9bdb4',major:'#e0c98a'};
const major=l=>l.speed>22 || /motorway|trunk/.test(l.cls ?? '')?3:/primary|secondary/.test(l.cls ?? '') || l.speed>14.5?2:/service|track|alley/.test(l.cls ?? '') || l.minor?0:1;

export function createMapPainter({world,index}) {
  let data=null,dataAt=-1e9,dataX=1e9,dataZ=1e9,dataR=0;
  const paths=new WeakMap();
  function refresh(x,z,r,now) {
    if (now-dataAt<1500 && Math.hypot(x-dataX,z-dataZ)<r*.4 && r<=dataR) return;
    dataAt=now;dataX=x;dataZ=z;dataR=r*1.6;
    const raw=world.mapData?.(x,z,dataR);
    if (!raw) {data=null;return;}
    const poly=list=>{
      const path=new Path2D();
      for (const item of list ?? []) {
        for (const ring of Array.isArray(item)?[item]:[item.outer,...(item.holes ?? [])]) {
          if (!ring?.length) continue;
          ring.forEach(([px,pz],i)=>i?path.lineTo(px,pz):path.moveTo(px,pz));
          path.closePath();
        }
      }
      return path;
    };
    data={water:poly(raw.water),parks:poly(raw.parks ?? raw.woods),buildings:poly(raw.buildings)};
  }
  const lanePath=lane=>{
    let p=paths.get(lane);
    if (!p) {p=new Path2D();lane.points.forEach(([x,,z],i)=>i?p.lineTo(x,z):p.moveTo(x,z));paths.set(lane,p);}
    return p;
  };
  /**
   * Draw into ctx (size w x h CSS pixels at dpr). view {x,z,scale px per m, rotation}.
   * marks {car,person,drone,target,radius,pin}; player {x,z,yaw}.
   */
  function draw(ctx,w,h,dpr,view,{player,marks,now,north=true,round=false}) {
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle=C.land;ctx.fillRect(0,0,w,h);
    const r=Math.hypot(w,h)/2/view.scale+20;
    refresh(view.x,view.z,r,now);
    ctx.save();
    ctx.translate(w/2,h*view.anchor);ctx.rotate(view.rotation);ctx.scale(view.scale,view.scale);ctx.translate(-view.x,-view.z);
    if (data) {
      ctx.fillStyle=C.park;ctx.fill(data.parks);
      ctx.fillStyle=C.water;ctx.fill(data.water,'evenodd');
      if (view.scale>.35) {ctx.fillStyle=C.building;ctx.fill(data.buildings);}
    }
    const lanes=[...index.nearby(view.x,view.z,Math.min(900,r))];
    ctx.lineCap='round';ctx.lineJoin='round';
    const px=1/view.scale;
    for (let pass=0;pass<2;pass++) for (let k=0;k<4;k++) {
      ctx.strokeStyle=pass===0?C.casing:[C.minor,C.street,C.main,C.major][k];
      for (const lane of lanes) {
        if (major(lane)!==k) continue;
        const width=Math.max([1.1,2,2.6,3][k]*px,(lane.width ?? 3.4)*1.12);
        ctx.lineWidth=width+(pass===0?1.6*px:0);
        ctx.stroke(lanePath(lane));
      }
    }
    ctx.restore();
    const at=(x,z)=>{const dx=(x-view.x)*view.scale,dz=(z-view.z)*view.scale,c=Math.cos(view.rotation),s=Math.sin(view.rotation);return [w/2+dx*c-dz*s,h*view.anchor+dx*s+dz*c];};
    const edge=(x,y,pad)=>[clamp(x,pad,w-pad),clamp(y,pad,h-pad)];
    if (marks.target) {
      const [x,y]=at(marks.target.x,marks.target.z);
      ctx.strokeStyle='#ffb347';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,Math.max(5,marks.radius*view.scale),0,7);ctx.stroke();
      ctx.beginPath();ctx.moveTo(x-5,y);ctx.lineTo(x+5,y);ctx.moveTo(x,y-5);ctx.lineTo(x,y+5);ctx.stroke();
    }
    const dot=(m,color,label)=>{
      if (!m) return;
      const [x,y]=edge(...at(m.x,m.z),11);
      ctx.fillStyle='rgba(0,0,0,.55)';ctx.beginPath();ctx.arc(x,y,8.5,0,7);ctx.fill();
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,7,0,7);ctx.fill();
      ctx.fillStyle='#0d1210';ctx.font='700 9px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,x,y+.5);
    };
    dot(marks.car,'#e9e4d4','C');dot(marks.drone,'#9fd8e6','D');dot(marks.person,'#d8c48a','P');
    if (marks.pin) {const [x,y]=at(marks.pin.x,marks.pin.z);ctx.strokeStyle='#fff';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(x,y,9,0,7);ctx.stroke();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,3,0,7);ctx.fill();}
    if (player) {
      const [x,y]=at(player.x,player.z);
      ctx.save();ctx.translate(x,y);ctx.rotate(view.rotation+Math.PI-player.yaw);
      ctx.beginPath();ctx.moveTo(0,-10.5);ctx.lineTo(7.2,8);ctx.lineTo(0,4.2);ctx.lineTo(-7.2,8);ctx.closePath();
      ctx.fillStyle='#fff';ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=5;ctx.fill();
      ctx.restore();
    }
    if (north) {
      const a=view.rotation-Math.PI/2,rr=Math.min(w,h)/2-13,cx=w/2,cy=h/2;
      let nx=Math.cos(a),ny=Math.sin(a);
      const k=round?1:1/Math.max(Math.abs(nx),Math.abs(ny));
      nx*=k;ny*=k;
      ctx.fillStyle='rgba(10,14,12,.78)';ctx.beginPath();ctx.arc(cx+nx*rr,cy+ny*rr,9,0,7);ctx.fill();
      ctx.fillStyle='#fff';ctx.font='700 11px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('N',cx+nx*rr,cy+ny*rr+.5);
    }
  }
  /** Map pixel to world. */
  const unproject=(px,py,w,h,view)=>{
    const dx=(px-w/2)/view.scale,dz=(py-h*view.anchor)/view.scale,c=Math.cos(-view.rotation),s=Math.sin(-view.rotation);
    return {x:view.x+dx*c-dz*s,z:view.z+dx*s+dz*c};
  };
  return {draw,unproject,invalidate() {dataAt=-1e9;}};
}
