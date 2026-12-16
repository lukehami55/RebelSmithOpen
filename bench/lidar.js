import {benchPoint} from './query.js';
// LiDAR bench page: ?at=lat,lon[&neighbour=1][&plain=1]. The address is the middle of the tile.
import {computeWorldOrigin} from '../src/data/geography.js';

const query=new URLSearchParams(location.search);
const [lat,lon]=benchPoint(query,[45.0369,-93.4172]);
const here=computeWorldOrigin(lat,lon);
const origin=computeWorldOrigin(lat+128/here.mPerDegLat,lon-128/here.mPerDegLon);
const info=document.getElementById('info');
const worker=new Worker(new URL('./lidar-worker.js',import.meta.url),{type:'module'});
worker.onerror=event=>{info.textContent='worker error '+event.message;window.lidarBench={error:event.message};};
worker.onmessage=async ({data})=>{
  await draw(data.main,document.getElementById('plain'),false);
  await draw(data.main,document.getElementById('overlay'),true);
  if (query.has('chm')) drawModel(data.main);
  const {result,ms,error,ndvi}=data.main;
  const summary=item=>item?.result?{project:item.result.project,year:item.result.year,canopies:item.result.canopies.length,
    roofs:Object.keys(item.result.roofs).length,footprints:item.buildings.length,ms:Math.round(item.ms),
    confident:Object.values(item.result.roofs).filter(r=>r.confidence>.45).length,ndvi:item.ndvi,shift:item.shift,...item.result.stats}:{result:null,ms:item && Math.round(item.ms),error:item?.error};
  window.lidarBench={error,ms,ndvi,summary:summary(data.main),neighbour:data.neighbour && summary(data.neighbour),
    heights:result && result.canopies.map(c=>+c.height.toFixed(1)).sort((a,b)=>a-b),
    roofSample:result && Object.values(result.roofs).sort((a,b)=>b.points-a.points).slice(0,6)
      .map(r=>({...r,planes:r.planes.map(({polygon,...rest})=>rest)}))};
  info.textContent=JSON.stringify(window.lidarBench.summary);
};
worker.postMessage({origin,assetBase:new URL('/assets/',location.href).href,neighbour:query.has('neighbour')});

// The canopy height model in green and every return above 2 m that is not in it in red.
function drawModel({result,bounds:[w,n,e,s]}) {
  const canvas=document.getElementById('plain'),ctx=canvas.getContext('2d'),k=canvas.width/(e-w);
  if (!result) return;
  ctx.fillStyle='rgba(0,0,0,.65)';
  ctx.fillRect(0,0,canvas.width,canvas.width);
  const {model,points}=result;
  for (let i=0;i<points.n;i++) {
    ctx.fillStyle=points.hag[i]>2?'#f33':'#235';
    ctx.fillRect((points.x[i]-w)*k,(points.z[i]-n)*k,1,1);
  }
  for (let j=0;j<model.rows;j++) for (let i=0;i<model.cols;i++) {
    const h=model.height[j*model.cols+i];
    if (h<=0) continue;
    ctx.fillStyle=`hsla(${Math.max(0,150-h*6)},90%,50%,.6)`;
    ctx.fillRect((model.box[0]+i*model.cell-w)*k,(model.box[1]+j*model.cell-n)*k,model.cell*k,model.cell*k);
  }
}

async function draw(tile,canvas,overlay) {
  const ctx=canvas.getContext('2d'),size=canvas.width;
  ctx.fillStyle='#222';
  ctx.fillRect(0,0,size,size);
  if (!tile.bounds) return;
  const [w,n,e,s]=tile.bounds,k=size/(e-w),at=(x,z)=>[(x-w)*k,(z-n)*k];
  if (tile.image) {
    const bitmap=await createImageBitmap(tile.image.blob),[a,b,c,d]=tile.image.bounds;
    ctx.drawImage(bitmap,(a-w)*k,(b-n)*k,(c-a)*k,(d-b)*k);
  }
  if (!overlay || !tile.result) return;
  const ring=points=>{
    ctx.beginPath();
    points.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](...at(p[0],p[1])));
    ctx.closePath();
  };
  for (const {id,outer} of tile.buildings) {
    const roof=tile.result.roofs[id];
    ring(outer);
    ctx.lineWidth=1.5;
    ctx.strokeStyle=roof?roof.confidence>.45?'#ffffff':'#ff9d3c':'#ff2020';
    ctx.stroke();
    if (!roof) continue;
    for (const plane of roof.planes) {
      ring(plane.polygon);
      ctx.fillStyle=plane.azimuth===null || plane.pitch<9?'rgba(190,190,190,.45)':`hsla(${plane.azimuth},90%,55%,.45)`;
      ctx.fill();
    }
    const [cx,cz]=at((roof && (tile.buildings.find(b=>b.id===id).box[0]+tile.buildings.find(b=>b.id===id).box[2])/2),
      (tile.buildings.find(b=>b.id===id).box[1]+tile.buildings.find(b=>b.id===id).box[3])/2);
    if (roof.axis!=null) {
      ctx.beginPath();
      ctx.moveTo(cx-Math.cos(roof.axis)*22,cz-Math.sin(roof.axis)*22);
      ctx.lineTo(cx+Math.cos(roof.axis)*22,cz+Math.sin(roof.axis)*22);
      ctx.strokeStyle='#000';
      ctx.lineWidth=3;
      ctx.stroke();
    }
    ctx.fillStyle='#fff';
    ctx.font='11px sans-serif';
    ctx.fillText(`${roof.eave.toFixed(1)}/${roof.ridge.toFixed(1)}`,cx-16,cz-6);
  }
  for (const c of tile.result.canopies) {
    const [x,y]=at(c.x,c.z);
    ctx.beginPath();
    ctx.arc(x,y,c.radius*k,0,7);
    ctx.strokeStyle=`hsl(${Math.max(0,180-c.height*7)},100%,55%)`;
    ctx.lineWidth=1.6;
    ctx.stroke();
    ctx.fillStyle=ctx.strokeStyle;
    ctx.fillRect(x-1.5,y-1.5,3,3);
  }
}
