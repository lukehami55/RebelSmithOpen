import proj4 from 'proj4';

export const albers6350='+proj=aea +lat_0=23 +lon_0=-96 +lat_1=29.5 +lat_2=45.5 +x_0=0 +y_0=0 +ellps=GRS80 +units=m +no_defs';
const projection=proj4('EPSG:4326',albers6350);
const tileSize=10000;
const prefix='StagedProducts/Elevation/S1M';

export function seamlessPrefixes([west,south,east,north]) {
  if (west<-125 || east>-66 || south<24 || north>50) return [];
  const points=[[west,south],[west,north],[east,south],[east,north]].map(point=>projection.forward(point));
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const names=[];
  const label=(n,digits)=>String(Math.abs(n)).padStart(digits,'0');
  // The published tiles are named for the north-west corner in EPSG:6350.
  const startX=Math.floor(Math.min(...xs)/tileSize),endX=Math.floor(Math.max(...xs)/tileSize);
  const startY=Math.ceil(Math.min(...ys)/tileSize),endY=Math.ceil(Math.max(...ys)/tileSize);
  for (let northing=startY;northing<=endY;northing++) {
    for (let easting=startX;easting<=endX;easting++) {
      const ew=easting<0?'w':'e',ns=northing<0?'s':'n';
      const block=ns+label(Math.trunc(northing/10),2)+ew+label(Math.trunc(easting/10),2);
      const tile=ns+label(northing*10,4)+ew+label(easting*10,4);
      names.push({tile,prefix:`${prefix}/${block}/${tile}/`});
    }
  }
  return names;
}

export function publishedSeamlessTile(xml,{tile,prefix}) {
  const exact=new RegExp(`^${prefix}S1M_${tile}_[0-9]{8}\\.tif$`);
  return Array.from(xml.matchAll(/<Key>([^<]+)<\/Key>/g),match=>match[1])
    .filter(key=>exact.test(key)).sort().at(-1);
}
