// Which device the player is using now. One attribute on <html> switches every glyph at once:
// data-device="keys|pad" and data-pad="xbox|playstation|nintendo|generic".
const root=()=>typeof document==='undefined'?null:document.documentElement;
const listeners=new Set();
export const device={kind:'keys',family:'xbox',id:''};

/** The family of a pad from the id string the browser reports. */
export function familyOf(id='',mapping='standard') {
  if (/xbox|xinput|x-?box|045e|gamesir|8bitdo.*x/i.test(id)) return 'xbox';
  if (/054c|playstation|dualshock|dualsense|sony|wireless controller \(std/i.test(id)) return 'playstation';
  if (/057e|nintendo|joy-?con|switch|pro controller/i.test(id)) return 'nintendo';
  // Windows reports most standard pads through the Xbox driver.
  return mapping==='standard' && /standard gamepad/i.test(id)?'xbox':'generic';
}
function show() {
  const e=root();
  if (!e) return;
  e.dataset.device=device.kind;
  e.dataset.pad=device.family;
}
export function useKeys() {
  if (device.kind==='keys') return;
  device.kind='keys';
  show();
  for (const f of listeners) f(device);
}
export function usePad(id='',mapping='standard') {
  if (device.kind==='pad' && device.id===id) return;
  Object.assign(device,{kind:'pad',id,family:familyOf(id,mapping)});
  show();
  for (const f of listeners) f(device);
}
export function onDevice(f) {listeners.add(f);return ()=>listeners.delete(f);}

// --- pads --------------------------------------------------------------------
// Firefox hands Sony pads over raw: its button order and axes, put into the standard one.
const SONY=[1,2,0,3,4,5,6,7,8,9,10,11];
function hat(v) { // up, down, left, right from one axis
  if (!(v>=-1.01 && v<=1.01)) return [0,0,0,0];
  const k=Math.round((v+1)*3.5);
  return [k===7 || k<=1,k>=3 && k<=5,k>=5 && k<=7,k>=1 && k<=3].map(Number);
}
/** A pad in the standard layout, or null when its layout cannot be known. */
export function standard(pad) {
  if (!pad || pad.connected===false) return null;
  if (pad.mapping==='standard' || /xbox|xinput/i.test(pad.id || '')) return pad;
  const value=i=>{const b=pad.buttons?.[i];return Number(typeof b==='number'?b:b?.value ?? 0) || 0;};
  if (familyOf(pad.id,pad.mapping)==='playstation' && (pad.buttons?.length ?? 0)>=12) {
    const buttons=SONY.map(value);
    buttons.push(...hat(pad.axes?.[9] ?? 9),value(12));
    return {id:pad.id,index:pad.index,mapping:'',axes:[pad.axes[0],pad.axes[1],pad.axes[2],pad.axes[5]],buttons};
  }
  return (pad.buttons?.length ?? 0)>=12 && (pad.axes?.length ?? 0)>=4?pad:null;
}
const busy=pad=>pad.buttons.some((b,i)=>(typeof b==='number'?b:b?.value ?? 0)>(i===6 || i===7?.1:.5)) || (pad.axes ?? []).slice(0,4).some(v=>Math.abs(v)>.3);
/** The pad in use: the last one touched. Unknown layouts count only once a button is pressed. */
export function pickPad(pads,index=null) {
  const all=Array.from(pads ?? []).map(standard).filter(Boolean),now=all.find(p=>p.index===index);
  if (now && busy(now)) return now;
  return all.find(p=>p!==now && busy(p) && (p.mapping==='standard' || p.buttons.some(b=>(typeof b==='number'?b:b?.value ?? 0)>.5))) ?? now ?? all.find(p=>p.mapping==='standard') ?? null;
}

if (typeof window!=='undefined') {
  show();
  let sx=0,sy=0;
  addEventListener('keydown',useKeys,{capture:true,passive:true});
  addEventListener('pointerdown',useKeys,{capture:true,passive:true});
  addEventListener('wheel',useKeys,{capture:true,passive:true});
  // A nudge of the desk is not a change of device.
  addEventListener('pointermove',e=>{sx+=Math.abs(e.movementX || 0);sy+=Math.abs(e.movementY || 0);if (sx+sy>6) {sx=sy=0;useKeys();}},{capture:true,passive:true});
  setInterval(()=>{sx=sy=0;},400);
}
