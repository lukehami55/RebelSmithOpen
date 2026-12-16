// Worker-side dimensions in cap heights. The first plate is an emblem,
// the second a wordmark. Their UV slots are shared by every tile.
export const MARK_RANGE=360;
export const marks={
  mcdonalds:[7.3,'#c51823'],culvers:[4.8,'#064e99'],starbucks:[8.6,'#006241'],
  walgreens:[6.4,'#fffaf0'],cvs:[8,'#fffdf7'],dollargeneral:[9.2,'#ffda16'],
  subway:[5.6,'#006b37'],tacobell:[6.8,'#512182'],wendys:[5.4,'#c92337'],
  burgerking:[7,'#ffe8bc'],chickfila:[6.8,'#fffdf7'],walmart:[5.5,'#0955ac'],
  target:[5.4,'#fffdf8'],kwiktrip:[6,'#bf1227'],caseys:[5.3,'#bd1423'],
  shell:[3.5,'#ffcf0b'],speedway:[6.9,'#ca112a'],autozone:[6.9,'#fffdf7'],
  oreilly:[8.4,'#007339'],seveneleven:[5.9,'#fffdf7'],dunkin:[5,'#fffdf7'],
  arbys:[3.8,'#fffdf7'],kfc:[2.6,'#c8102e'],pizzahut:[5.6,'#b41525'],dominos:[6.1,'#075d96'],
};
export const emblemIds=Object.keys(marks);

// Each cell has a square and a long strip with separate gutters.
// Dimensions in pixels, origin at the upper left of the canvas.
export const ATLAS_SIZE=1024,ROW=78,COL=512,ICON=68,WORD=420;
export const hasMark=id=>Object.hasOwn(marks,id);

export function emblem(sink,F,id,s,y,o,w,h=w,word=false) {
  const variant=emblemIds.indexOf(id);
  if (variant<0) return;
  const [x,,z]=F(s,y,o),[a,,b]=F(s,y,o+1);
  sink.instance('bldgEmblem',x,y,z,Math.atan2(a-x,b-z),w,h,1,variant,[1,1,1],+word);
}

// Reserve both plates in the original fitter. No second pass over a
// neighbour's bay, a gable rake or the glass below the fascia.
export function markLayout(id,text,wordOnly=false) {
  const [width]=marks[id];
  return {lines:[text],wide:width+(id==='culvers' || wordOnly?0:1.68),tall:1.54,drop:0,mark:id,wordOnly};
}

export function printMark(sink,F,id,s,y,o,k,wordOnly=false) {
  const width=marks[id][0];
  if (id==='culvers' || wordOnly) {
    emblem(sink,F,id,s,y,o,k*width,1.54*k,true);
    return;
  }
  const end=id==='walmart'?-1:1;
  emblem(sink,F,id,s-end*(width+.14)*k/2,y,o,k*1.54);
  emblem(sink,F,id,s+end*.84*k,y,o,width*k,1.54*k,true);
}