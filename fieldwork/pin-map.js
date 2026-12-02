import {MapSource} from './sources.js';
import {withinUsCoverage,wrapLongitude} from './geography.js';

const TILE=256;
const MIN_ZOOM=2, MAX_ZOOM=14;
const clip=(value,min,max)=>Math.max(min,Math.min(max,value));
const colors={water:'#4a7180',land:'#536c50',woods:'#3a5c46',minor:'#a4ad94',major:'#c8c0a1',building:'#828d77'};
const labels=new Set(['city','town','village','suburb','state','country']);

export function project(lat,lon,scale) {
  const s=Math.sin(clip(lat,-85,85)*Math.PI/180);
  return [(lon+180)/360*scale,(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*scale];
}

export function unproject(x,y,scale) {
  return [Math.atan(Math.sinh(Math.PI*(1-2*y/scale)))*180/Math.PI,wrapLongitude(360*x/scale-180)];
}

export function createPinMap(panel,choose) {
  const canvas=panel.querySelector('canvas');
  const ctx=canvas.getContext('2d');
  const source=new MapSource(()=>{});
  const zoomOut=panel.querySelector('[data-map-out]'),zoomIn=panel.querySelector('[data-map-in]');
  const confirm=panel.querySelector('[data-map-confirm]');
  const status=panel.querySelector('output');
  let active=false, request, drag, zoom=12, center=[0,0], selected, cells=[];
  let width=0,height=0, sceneRevision=0, refreshScheduled=0;
  const worldScale=()=>TILE*2**zoom;
  const pixel=([lat,lon])=>{
    const size=worldScale(),[x,y]=project(lat,lon,size);
    const wrapped=x-center[0]-Math.round((x-center[0])/size)*size;
    return [wrapped+width*.5,y-center[1]+height*.5];
  };

  function layout() {
    width=canvas.clientWidth;height=canvas.clientHeight;
    if (!width || !height) return false;
    const ratio=Math.min(1.75,devicePixelRatio);
    const w=Math.round(width*ratio), h=Math.round(height*ratio);
    if (canvas.width!==w || canvas.height!==h) { canvas.width=w;canvas.height=h; }
    ctx.setTransform(ratio,0,0,ratio,0,0);
    return true;
  }

  function label() {
    const [lat,lon]=selected ?? unproject(...center,worldScale());
    const supported=withinUsCoverage(lat,lon);
    status.textContent=supported?`${lat.toFixed(5)}, ${lon.toFixed(5)}`:'Select a point in the U.S. coverage area.';
    confirm.disabled=!supported;
    zoomOut.disabled=zoom===MIN_ZOOM;
    zoomIn.disabled=zoom===MAX_ZOOM;
  }

  function path(points,closed=false) {
    points.forEach((coordinate,i)=>{
      const [x,y]=pixel(coordinate);
      if (i) ctx.lineTo(x,y); else ctx.moveTo(x,y);
    });
    if (closed) ctx.closePath();
  }

  function draw() {
    if (!active || !layout()) return;
    ctx.fillStyle=colors.land;
    ctx.fillRect(0,0,width,height);
    for (const [layer,fill] of [['landcover',colors.woods],['park',colors.woods],['water',colors.water],['building',colors.building]]) {
      if (layer==='building' && zoom<13) continue;
      ctx.fillStyle=fill;
      for (const tile of cells) for (const f of tile[layer] ?? []) {
        if (f.type!==3 || (layer==='landcover' && !/wood|grass|wetland/.test(f.tags.class))) continue;
        ctx.beginPath();
        for (const polygon of f.geom) {
          path(polygon.outer,true);
          for (const hole of polygon.holes) path(hole,true);
        }
        ctx.fill('evenodd');
      }
    }
    ctx.lineCap='round';ctx.lineJoin='round';
    for (const tile of cells) for (const f of tile.transportation ?? []) {
      if (f.type!==2 || /rail|ferry/.test(f.tags.class)) continue;
      const main=/motorway|trunk|primary|secondary/.test(f.tags.class);
      if (!main && zoom<10) continue;
      ctx.strokeStyle=main?colors.major:colors.minor;
      ctx.lineWidth=main?1.5:.72;
      ctx.beginPath();
      for (const line of f.geom) path(line);
      ctx.stroke();
    }
    const names=new Set();
    ctx.font='12px system-ui,sans-serif';
    ctx.fillStyle='#eef2de';
    ctx.textAlign='center';
    for (const tile of cells) for (const f of tile.place ?? []) {
      const name=f.tags['name:en'] ?? f.tags.name;
      if (f.type!==1 || !name || names.has(name) || !labels.has(f.tags.class)) continue;
      for (const point of f.geom) {
        const [x,y]=pixel(point);
        if (x<12 || x>width-12 || y<14 || y>height-10) continue;
        ctx.fillText(name,x,y);
        names.add(name);
      }
    }
    const [x,y]=selected?pixel(selected):[width*.5,height*.5];
    ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);
    ctx.fillStyle='#f2ba75';ctx.fill();
    ctx.lineWidth=2;ctx.strokeStyle='#19231d';ctx.stroke();
    label();
  }

  async function refresh() {
    if (!active || !layout()) return;
    request?.abort();
    const thisRequest=new AbortController();
    request=thisRequest;
    const stamp=++sceneRevision, columns=2**zoom;
    const x0=Math.floor((center[0]-width*.5)/TILE),x1=Math.floor((center[0]+width*.5)/TILE);
    const y0=Math.max(0,Math.floor((center[1]-height*.5)/TILE));
    const y1=Math.min(columns-1,Math.floor((center[1]+height*.5)/TILE));
    const reads=[];
    const context={signal:thisRequest.signal,count(){}};
    for (let x=x0;x<=x1;x++) for (let y=y0;y<=y1;y++) {
      reads.push(source.tile('open',zoom,((x%columns)+columns)%columns,y,context));
    }
    const results=await Promise.allSettled(reads);
    if (!active || thisRequest.signal.aborted || stamp!==sceneRevision) return;
    cells=results.filter(r=>r.status==='fulfilled').map(r=>r.value);
    panel.dataset.tiles=String(cells.length);
    draw();
  }

  function pan(dx,dy) {
    const scale=worldScale();
    center=[((center[0]+dx)%scale+scale)%scale,clip(center[1]+dy,0,scale)];
    selected=null;
    draw();
    clearTimeout(refreshScheduled);
    refreshScheduled=setTimeout(refresh,110);
  }

  function changeZoom(delta) {
    const next=clip(zoom+delta,MIN_ZOOM,MAX_ZOOM);
    if (next===zoom) return;
    const focus=selected ?? unproject(...center,worldScale());
    zoom=next;
    center=project(...focus,worldScale());
    cells=[];
    draw();
    refresh();
  }

  canvas.addEventListener('pointerdown',event=>{
    if (event.button!==0) return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,travel:0};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event=>{
    if (drag?.id!==event.pointerId) return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    drag.travel+=Math.hypot(dx,dy);
    if (drag.travel>4) pan(-dx,-dy);
    drag.x=event.clientX;drag.y=event.clientY;
  });
  canvas.addEventListener('pointerup',event=>{
    if (drag?.id!==event.pointerId) return;
    if (drag.travel<5) {
      const rect=canvas.getBoundingClientRect();
      selected=unproject(center[0]+event.clientX-rect.left-width*.5,
        center[1]+event.clientY-rect.top-height*.5,worldScale());
      draw();
    }
    drag=null;
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null;});
  canvas.addEventListener('keydown',event=>{
    const moves={ArrowLeft:[-46,0],ArrowRight:[46,0],ArrowUp:[0,-46],ArrowDown:[0,46]};
    if (!moves[event.key]) return;
    event.preventDefault();
    pan(...moves[event.key]);
  });
  zoomOut.onclick=()=>changeZoom(-1);zoomIn.onclick=()=>changeZoom(1);
  confirm.onclick=()=>{
    const [lat,lon]=selected ?? unproject(...center,worldScale());
    if (withinUsCoverage(lat,lon)) choose({lat,lon,name:`${lat.toFixed(5)}, ${lon.toFixed(5)}`});
  };
  new ResizeObserver(()=>{
    if (active && canvas.clientWidth && (width!==canvas.clientWidth || height!==canvas.clientHeight)) {
      draw();refresh();
    }
  }).observe(canvas);

  return {
    open(lat,lon) {
      active=true;panel.hidden=false;zoom=12;selected=null;cells=[];
      center=project(lat,wrapLongitude(lon),worldScale());
      draw();refresh();
    },
    close() {
      active=false;request?.abort();clearTimeout(refreshScheduled);panel.hidden=true;
    },
  };
}
