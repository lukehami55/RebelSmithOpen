import {toGeo,withinUsCoverage,wrapLongitude} from './geography.js';

export function readAuditPose(value) {
  const parts=value?.split(',');
  if (parts?.length!==6 || parts.some(part=>!part.trim()) || !['base','refined'].includes(parts[5])) return null;
  const [x,z,height,heading,pitch]=parts.slice(0,5).map(Number);
  if (![x,z,height,heading,pitch].every(Number.isFinite) ||
    Math.abs(x)>1e7 || Math.abs(z)>1e7 || height<.35 || height>5000 || Math.abs(pitch)>Math.PI/2) return null;
  return {x,z,height,heading,pitch,comparison:parts[5]};
}

export function auditLink(href,origin,pose) {
  const url=new URL(href);
  url.search='';
  url.hash='';
  url.searchParams.set('at',[origin.centerLat,origin.centerLon].join(','));
  url.searchParams.set('audit',[
    ...[pose.x,pose.z,pose.height].map(value=>value.toFixed(3)),
    pose.heading.toFixed(6),pose.pitch.toFixed(6),pose.comparison,
  ].join(','));
  return url.href;
}

export function auditPoseInCoverage(pose,origin) {
  if (!pose) return false;
  const [lat,lon]=toGeo(pose.x,pose.z,origin);
  return withinUsCoverage(lat,wrapLongitude(lon));
}

const pngHeader=[137,80,78,71,13,10,26,10];
const encode=new TextEncoder();

function crc32(bytes) {
  let sum=0xffffffff;
  for (const byte of bytes) {
    sum^=byte;
    for (let bit=0;bit<8;bit++) sum=(sum>>>1)^((sum&1)?0xedb88320:0);
  }
  return (sum^0xffffffff)>>>0;
}

export async function addAuditMetadata(png,metadata) {
  const bytes=new Uint8Array(await png.arrayBuffer());
  const end=bytes.length-12;
  if (end<8 || !pngHeader.every((value,i)=>bytes[i]===value) ||
      String.fromCharCode(...bytes.slice(end+4,end+8))!=='IEND') throw new Error('Invalid PNG capture');
  const content=encode.encode('Fieldwork audit\u0000\u0000\u0000\u0000\u0000'+JSON.stringify(metadata));
  const chunk=new Uint8Array(content.length+12), header=new DataView(chunk.buffer);
  header.setUint32(0,content.length);
  chunk.set(encode.encode('iTXt'),4);
  chunk.set(content,8);
  header.setUint32(chunk.length-4,crc32(chunk.subarray(4,-4)));
  return new Blob([bytes.subarray(0,end),chunk,bytes.subarray(end)],{type:'image/png'});
}
