// Loads real tiles for the bench and draws the aerial evidence for comparison.
import {TileSource,computeWorldOrigin,TILE} from '../src/data/tile-source.js';

export async function loadTiles(lat,lon,reach,progress=()=>{}) {
  const origin=computeWorldOrigin(lat,lon),source=new TileSource(),jobs=[];
  for (let tz=Math.floor(-reach/TILE);tz<=Math.floor((reach-.01)/TILE);tz++)
    for (let tx=Math.floor(-reach/TILE);tx<=Math.floor((reach-.01)/TILE);tx++) jobs.push([tx,tz]);
  const tiles=[];
  await Promise.all(jobs.map(async([tx,tz])=>{
    for (let attempt=0;attempt<3;attempt++) try {
      const tile=await source.load(tx,tz,origin,AbortSignal.timeout(120000));
      tile.lidar=null;
      tiles.push(tile);
      progress(tiles.length,jobs.length);
      return;
    } catch (error) {if (attempt===2) console.error(`tile ${tx},${tz} ${error.stack}`);}
  }));
  tiles.sort((a,b)=>a.tz-b.tz || a.tx-b.tx);
  return {origin,tiles};
}

/** A canvas of the aerial around (x,z), `span` metres wide, with optional outlines. */
export function aerial(tiles,x,z,span,size=700,overlays=[],ndvi=false) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d'),data=ctx.createImageData(size,size),rgb=[0,0,0];
  for (let j=0;j<size;j++) for (let i=0;i<size;i++) {
    const px=x+(i/size-.5)*span,pz=z+(j/size-.5)*span;
    const tile=tiles.find(t=>px>=t.padded[0] && px<t.padded[2] && pz>=t.padded[1] && pz<t.padded[3]) ?? tiles[0];
    const c=tile?.imagery?.color(px,pz,rgb),o=(j*size+i)*4;
    if (ndvi) {const v=(tile?.imagery?.ndvi(px,pz) ?? 0)*255+60;data.data[o]=data.data[o+1]=data.data[o+2]=v;data.data[o+3]=255;continue;}
    if (!c) continue;
    data.data[o]=c[0];data.data[o+1]=c[1];data.data[o+2]=c[2];data.data[o+3]=255;
  }
  ctx.putImageData(data,0,0);
  for (const {points,color,close,width=1.2,label} of overlays) {
    ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=width;ctx.beginPath();
    points.forEach(([a,b],k)=>{const u=((a-x)/span+.5)*size,v=((b-z)/span+.5)*size;k?ctx.lineTo(u,v):ctx.moveTo(u,v);});
    if (close) ctx.closePath();
    ctx.stroke();
    if (label) {const [a,b]=points[0];ctx.font='12px sans-serif';ctx.fillText(label,((a-x)/span+.5)*size,((b-z)/span+.5)*size);}
  }
  return canvas;
}
