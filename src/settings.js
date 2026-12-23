import {numberParam} from './core/query.js';
// Player settings. Quality is chosen once at launch; nothing adapts during play.
export const TIERS={
  low:{shadows:'low',radius:512,ratio:.85,post:false,antialias:true},
  balanced:{shadows:'balanced',radius:640,ratio:1,post:false,antialias:true},
  high:{shadows:'high',radius:768,ratio:1.5,post:true,antialias:false},
};
const percent=v=>`${v}%`;
export const SETTINGS=[
  {key:'kidsMode',label:'Kids Mode',note:'Start a fresh drive nearby without combat or damage.',options:[['off','Off'],['on','On']]},
  {key:'quality',label:'Quality',note:'Takes effect after a reload',options:[['low','Low'],['balanced','Balanced'],['high','High']]},
  {key:'fov',label:'Field of view',min:50,max:85,step:1},
  {key:'look',label:'Look sensitivity',min:25,max:300,step:5,format:percent},
  {key:'invert',label:'Look up and down',options:[['off','Normal'],['on','Inverted']]},
  {key:'shake',label:'Camera shake',min:0,max:100,step:5,format:percent},
  {key:'compass',label:'Minimap',options:[['heading','Heading up'],['north','North up']]},
  {key:'units',label:'Units',options:[['imperial','Imperial'],['metric','Metric']]},
  {key:'hands',label:'Driving gloves',options:[['on','On'],['off','Off']]},
  {key:'weather',label:'Weather',options:[['clear','Clear'],['storm','Storm']]},
  {key:'markets',label:'Plaza markets',note:'Single player · Reload to apply',options:[['off','Off'],['on','On']]},
  {key:'sound',label:'Sound',options:[['on','On'],['off','Off']]},
  {key:'volume',label:'Volume',min:0,max:100,step:5,format:percent},
  {key:'engine',label:'Engine volume',min:0,max:100,step:5,format:percent},
  {key:'around',label:'World volume',min:0,max:100,step:5,format:percent},
];
const DEFAULTS={look:100,invert:'off',shake:100,volume:80,engine:100,around:100,hands:'on',weather:'clear',markets:'off',quality:'balanced',fov:60,sound:'on',hour:10.2,compass:'heading',units:'imperial'};

// A discrete card gets the high tier unless the player has chosen.
let detected;
export function graphicsTier() {
  if (detected!==undefined) return detected;
  detected=null;
  try {
    const gl=document.createElement('canvas').getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info');
    if (!gl) return null;
    detected=DEFAULTS.quality;
    const name=ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)):'';
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    if (/RTX|GTX 1[06-9]|Radeon RX|Apple M[1-9] (Pro|Max|Ultra)|Arc A/.test(name)) detected='high';
  } catch {/* keep the default */}
  return detected;
}

export function loadSettings(params) {
  let saved={};
  try {saved=JSON.parse(localStorage.getItem('rebelsmith-openworld') ?? '{}');} catch {/* private window */}
  // Who asks the system for less motion gets a still camera, until they say otherwise here.
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const out={...DEFAULTS,...(still?{shake:0}:{}),quality:saved.quality ?? graphicsTier() ?? DEFAULTS.quality,...saved};
  if (Object.hasOwn(TIERS,params.get('quality'))) out.quality=params.get('quality');
  if (!Object.hasOwn(TIERS,out.quality)) out.quality='balanced';
  if (out.units!=='metric') out.units='imperial';
  for (const {key,min,max} of SETTINGS) if (min!==undefined) {
    const v=out[key]===null || out[key]===''?NaN:Number(out[key]);
    out[key]=Number.isFinite(v)?Math.min(max,Math.max(min,v)):DEFAULTS[key];
  }
  out.invert=out.invert==='on'?'on':'off';
  out.hour=numberParam(params,'hour',out.hour,0,24);
  const weather=params.get('weather') ?? out.weather;
  out.weather=weather==='storm'?'storm':'clear';
  out.markets=(params.get('markets') ?? out.markets)==='on'?'on':'off';
  out.kidsMode=out.kidsMode==='on'?'on':'off';
  return out;
}
export function saveSetting(key,value) {
  try {
    const saved=JSON.parse(localStorage.getItem('rebelsmith-openworld') ?? '{}');
    localStorage.setItem('rebelsmith-openworld',JSON.stringify({...saved,[key]:value}));
  } catch {/* private window */}
}
