// Player settings. Quality is chosen once at launch; nothing adapts during play.
export const TIERS={
  low:{shadows:'low',radius:512,ratio:.85,post:false,antialias:true},
  balanced:{shadows:'balanced',radius:640,ratio:1,post:false,antialias:true},
  high:{shadows:'high',radius:768,ratio:1.5,post:true,antialias:false},
};
const clock=h=>{const m=Math.round(h*60)%1440,q=Math.floor(m/60);return `${(q+11)%12+1}:${String(m%60).padStart(2,'0')} ${q<12?'AM':'PM'}`;};
export const SETTINGS=[
  {key:'hour',label:'Time of day',note:'T steps through the day while you play',min:0,max:23.75,step:.25,format:clock},
  {key:'quality',label:'Quality',note:'Takes effect after a reload',options:[['low','Low'],['balanced','Balanced'],['high','High']]},
  {key:'fov',label:'Field of view',min:50,max:85,step:1},
  {key:'sound',label:'Sound',options:[['on','On'],['off','Off']]},
];
const DEFAULTS={quality:'balanced',fov:60,sound:'on',hour:10.2};

// A discrete card gets the high tier unless the player has chosen.
function guess() {
  try {
    const gl=document.createElement('canvas').getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info');
    const name=ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)):'';
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    if (/RTX|GTX 1[06-9]|Radeon RX|Apple M[1-9] (Pro|Max|Ultra)|Arc A/.test(name)) return 'high';
  } catch {/* keep the default */}
  return DEFAULTS.quality;
}

export function loadSettings(params) {
  let saved={};
  try {saved=JSON.parse(localStorage.getItem('rebelsmith-openworld') ?? '{}');} catch {/* private window */}
  const out={...DEFAULTS,quality:saved.quality ?? guess(),...saved};
  if (TIERS[params.get('quality')]) out.quality=params.get('quality');
  if (!TIERS[out.quality]) out.quality='balanced';
  return out;
}
export function saveSetting(key,value) {
  try {
    const saved=JSON.parse(localStorage.getItem('rebelsmith-openworld') ?? '{}');
    localStorage.setItem('rebelsmith-openworld',JSON.stringify({...saved,[key]:value}));
  } catch {/* private window */}
}
