// Blank, malformed and overflowing numbers keep the caller's default.
export function numberParam(params,key,fallback,min,max) {
  const raw=params.get(key),value=Number(raw);
  return raw?.trim() && Number.isFinite(value)?Math.max(min,Math.min(max,value)):fallback;
}

// Zero requests the normal tier/automatic crew. Keep small QA views, but
// cap tile demand at the high tier and parallelism at the usual pool limit.
export function radiusParam(params,fallback) {
  const radius=numberParam(params,'radius',0,-Infinity,768);
  return radius===0?fallback:Math.max(128,radius);
}
export function crewParam(params,memory) {
  const crew=numberParam(params,'crew',0,-Infinity,memory<=4?3:6);
  return crew===0?0:Math.max(1,Math.floor(crew));
}
