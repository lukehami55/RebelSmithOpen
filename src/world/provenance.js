// Keep observations separate from decisions. Confidence describes support for
// the inference, not a probability or a claim about which survey is newer.
import {cropTag} from '../data/crop-tags.js';
import {FINE_SPAN} from './feature-evidence.js';

function photo(reading) {
  if (!reading?.samples) return {source:'fallback',confidence:'low'};
  const {source,coverage,whole,samples}=reading;
  return {source:source==='fine'?'imagery':'mosaic',coverage,samples,
    confidence:whole && coverage>=.85 && samples>=4?'medium':'low'};
}

function decision(tile,key,value) {
  const cut=key.indexOf('|'),kind=key.slice(0,cut),id=key.slice(cut+1);
  if (kind==='waterKind') return {source:'mapped shape',confidence:'medium'};
  if (kind==='runway') return {source:'mapped runway and length',confidence:'medium'};
  if (kind==='basin') {
    const [w,n,e,s]=id.split(',').map(Number);
    return {source:Math.max(e-w,s-n)<=FINE_SPAN?'imagery':'mosaic',confidence:value?'medium':'low'};
  }
  if (kind==='median' && value==='split-refuge') return {source:'road geometry',confidence:'medium'};
  if (['court','diamond','burials','median','bands'].includes(kind)) {
    return {source:'map',imageryAvailable:!!tile.imagery,confidence:'unknown'};
  }
  if (kind==='lot') {
    // The grid planner records its winning method ahead of its measurements.
    const grid=tile.parking?.plan?.grids?.get(id),method=grid?.source ?? value.split(' ')[0];
    if (method==='photo') return {source:'paint in imagery',confidence:'medium',strength:grid?.strength};
    if (method==='aisles') return {source:'mapped aisles',confidence:'medium'};
    if (method==='outline') return {source:'outline',confidence:'low'};
    if (tile.vectors.parking.some(p=>String(p.id)===id && /concrete|cement|paving/.test(p.surface))) {
      return {source:'mapped surface',confidence:'high'};
    }
  }
  const feature=id.replace(/:-?\d+(,-?\d+){1,3}$/,'');
  const reading=tile.evidence?.reading?.(feature);
  if (kind==='age' && !reading) return {source:'imagery',confidence:'medium'};
  if (['lot','age','paved','algae','waterTone'].includes(kind)) return photo(reading);
  // A kit which has supplied no reading must not inherit the quality of
  // unrelated surveys that happen to be available elsewhere on its tile.
  return {source:kind+' generator',confidence:'unknown'};
}

export function provenanceOf(tile) {
  const records={};
  for (const [key,value] of Object.entries(tile.decisions ?? {})) records[key]=decision(tile,key,value);
  for (const edge of tile.network?.edges ?? []) if (edge.streetBands?.length) {
    const key='bands|'+edge.id;
    if (!records[key]) continue;
    const quality=edge.streetBands.map(b=>b.confidence).filter(Number.isFinite);
    if (quality.length) records[key]={source:'street section',confidence:Math.min(...quality)};
  }
  for (const p of tile.buildingPlan?.buildings ?? []) if (p.owned) {
    const {obs,b}=p,mapped=b.height>0?b.height:null;
    const conflict=!!(obs && mapped && (obs.ridge<mapped*.75 || obs.eave>mapped*1.33));
    records['roof|'+p.id]={
      source:obs && (mapped || b.levels)?'lidar and map':obs?'lidar':mapped || b.levels?'map':'building type',
      confidence:conflict?'low':obs?.good?'high':obs || mapped || b.levels?'medium':'low',
      surveyYear:obs?tile.lidar?.year ?? null:null,quality:obs?.confidence ?? null,
      mapped,measured:obs?.ridge ?? null,conflict,
    };
  }
  for (const field of tile.ruralFieldDecisions ?? []) {
    const p=field.shape,tag=cropTag(p.tags,p.raw);
    const mapped=!field.fromLabels && (field.crop===tag || field.crop===p.kind);
    const source=mapped?'map':field.fromLabels || field.crop!==p.cls?'crop labels':'field classification';
    records['field|'+field.key]={source,confidence:field.confidence,appearance:photo(tile.evidence?.reading?.('field:'+field.key))};
  }
  return records;
}
