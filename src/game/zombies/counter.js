import {GUNS} from './arsenal.js';
import {shopArt,stamp} from './insignia.js';

const label=(node,text)=>{if(node.textContent!==text) node.textContent=text;};
export function ammoStatus(w,gun) {
  const capacity=GUNS[gun].magazine+1;
  const low=w.ammo<=Math.floor(capacity/4);
  const empty=!w.ammo && !w.reserve;
  return {capacity,low,empty,reload:!w.reloading && low && w.reserve>0};
}

// Paint at 3x. The spent silhouettes stay in place so the player can read
// how far through a load they are without looking away from the action.
export function drawRounds(canvas,capacity,loaded,low) {
  const ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const spacing=Math.min(37,canvas.width/capacity);
  const metal=(colors)=>{
    const gradient=ctx.createLinearGradient(0,0,15,0);
    colors.forEach((color,i)=>gradient.addColorStop(i/(colors.length-1),color));
    return gradient;
  };
  const brass=metal(low?['#a12717','#ff8861','#ffe5ae','#ff652e','#c43713']:['#a46b2e','#fff8cc','#fff4ac','#d19c54','#fcdc97']);
  const tip=metal(low?['#ab372c','#ffdcc6','#ef4822']:['#a86741','#ffe2b0','#c27a3d']);
  for(let i=0;i<capacity;i++) {
    const live=i<loaded;
    ctx.save();
    ctx.translate(canvas.width-16-spacing*(capacity-1-i),2);
    ctx.transform(1,0,-.085,1,0,0);
    ctx.beginPath();
    ctx.moveTo(3,20);ctx.quadraticCurveTo(3,6,7.5,0);
    ctx.quadraticCurveTo(12,6,12,20);ctx.closePath();
    ctx.fillStyle=live?tip:'#cdb99855';ctx.fill();
    ctx.beginPath();ctx.moveTo(2,18);ctx.lineTo(13,18);ctx.lineTo(13,24);
    ctx.lineTo(15,28);ctx.lineTo(15,59);ctx.lineTo(0,59);ctx.lineTo(0,28);ctx.lineTo(2,24);
    ctx.closePath();
    ctx.fillStyle=live?brass:'#cdb99855';ctx.fill();
    ctx.fillRect(0,61,15,4);
    if(live) {
      ctx.fillStyle='#48240f88';ctx.fillRect(1,25,13,2);
      ctx.fillStyle='#fffbe9aa';ctx.fillRect(0,28,15,2);
    }
    ctx.restore();
  }
}

export function createCounter(el) {
  const count=el('strong'),reserve=el('b'),name=el('span'),level=el('i');
  const sigil=el('i',{className:'z-ink'});
  const belt=el('canvas',{width:536,height:70,'aria-hidden':'true'});
  const hint=el('small'),bar=el('i'),track=el('div',{className:'z-load'},bar);
  const root=el('section',{className:'z-ammo'},
    el('div',{className:'z-ammo-line'},sigil,el('div',{},name,level),count,el('em'),reserve),belt,track,hint);
  let lastAmmo=-1,lastGun=-1;
  function update(w,p,pad,hidden) {
    root.hidden=hidden || !w.drawn;
    if(root.hidden) return;
    const {capacity,low,empty,reload}=ammoStatus(w,p.gun);
    if(lastAmmo!==w.ammo || lastGun!==p.gun) {
      drawRounds(belt,capacity,w.ammo,low);
      if(lastGun===p.gun && w.ammo===lastAmmo-1 && !w.reloading) {
        count.animate([{transform:'translateY(-.06em)',color:'#fff2bc'},{}],{duration:115});
      }
      lastGun=p.gun;lastAmmo=w.ammo;
      label(count,String(w.ammo).padStart(2,'0'));
      label(name,GUNS[p.gun].name);
      stamp(sigil,shopArt[p.gun]);
      sigil.style.color='#'+GUNS[p.gun].color.toString(16).padStart(6,'0');
      root.classList.toggle('low',low);
    }
    label(level,'Tier '+['I','II','III','IV'][p.levels[p.gun]-1]);
    label(reserve,String(w.reserve));
    label(hint,w.reloading?'Reloading':empty?'Out of ammo':reload?(pad?'X':'R')+'   Reload':!w.reserve?'No reserve':'');
    track.hidden=!w.reloading;
    if(w.reloading) bar.style.transform='scaleX('+w.reload+')';
  }
  return {root,update};
}
