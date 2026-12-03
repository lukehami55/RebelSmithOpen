// What each mapped class of water is: how deep it gets, how it moves. `code`
// travels to the shader and to the physics query.
export const KINDS=['none','pond','lake','river','stream','canal','bay','ocean','pool','basin'];
export const CODE=Object.fromEntries(KINDS.map((k,i)=>[k,i]));

const CLASS={ocean:'ocean',sea:'ocean',strait:'bay',bay:'bay',fjord:'bay',lagoon:'bay',tidal_channel:'bay',river:'river',rapids:'river',fish_pass:'stream',
  stream:'stream',drain:'stream',ditch:'stream',canal:'canal',lock:'canal',moat:'canal',dock:'canal',lake:'lake',oxbow:'lake',reservoir:'lake',pond:'pond',
  basin:'basin',wastewater:'basin',salt_pond:'basin',reflecting_pool:'basin',fountain:'basin',fishpond:'pond',water:'pond'};

/** Greatest depth and the rounding of the mapped outline, in metres. */
export const SHAPE={
  pond:{deep:1.9,round:2.2},lake:{deep:5,round:2.6},river:{deep:3.2,round:2.4},stream:{deep:.42,round:.5},canal:{deep:2.4,round:0},
  bay:{deep:6,round:2.6},ocean:{deep:9,round:3},basin:{deep:1.6,round:.4},pool:{deep:1.5,round:0},none:{deep:2,round:0},
};
export const SALT=new Set(['ocean','bay']);
export const MOVING=new Set(['river','stream','canal']);

/** The kind of one mapped polygon. Unnamed water is a lake when it is large. */
export function kindOf(feature) {
  const kind=CLASS[feature.kind] ?? 'pond',[w,n,e,s]=feature.box,span=Math.max(e-w,s-n);
  if (kind==='pond' && feature.kind!=='fishpond' && span>230) return 'lake';
  if (kind==='lake' && span<70) return 'pond';
  return kind;
}

// Mean sea surface against the survey's datum stands about a metre higher on the Pacific side.
export const seaLevel=lon=>lon<-114?.9:.05;
