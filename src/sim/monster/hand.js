// Throwing without the launcher: press where it should go, hold for strength, let go. The space bar throws at the pointer.
// What comes out is an ordinary tracker message, taken as any other.
const FULL=1.15,LEAST=7,MOST=34;

/** Metres a second after holding for t seconds. */
export const holdSpeed=t=>LEAST+(MOST-LEAST)*Math.min(1,Math.max(0,t)/FULL)**1.5;

export function createHand({canvas,ready,onShot}) {
  const node=document.createElement('div');
  node.className='city-hold';node.hidden=true;
  node.innerHTML='<svg viewBox="0 0 84 84" width="84" height="84" aria-hidden="true"><circle cx="42" cy="42" r="34"/><circle class="fill" cx="42" cy="42" r="34" pathLength="1" stroke-dasharray="0 1"/></svg>';
  document.body.append(node);
  const fill=node.querySelector('.fill');
  let held=0,x=innerWidth/2,y=innerHeight*.45;
  const place=()=>{node.style.transform=`translate(${x}px,${y}px)`;};
  function draw() {
    if (!held) return;
    fill.setAttribute('stroke-dasharray',`${Math.min(1,(performance.now()-held)/1000/FULL).toFixed(3)} 1`);
    requestAnimationFrame(draw);
  }
  function begin() {if (held || !ready()) return;held=performance.now();node.hidden=false;place();draw();}
  function end(fire) {
    if (!held) return;
    const speed=holdSpeed((performance.now()-held)/1000);
    held=0;node.hidden=true;
    if (fire) onShot({type:'shot',x:x/innerWidth,y:1-y/innerHeight,speed});
  }
  canvas.addEventListener('pointermove',e=>{x=e.clientX;y=e.clientY;if (held) place();});
  canvas.addEventListener('pointerdown',e=>{if (e.button) return;x=e.clientX;y=e.clientY;canvas.setPointerCapture?.(e.pointerId);begin();});
  canvas.addEventListener('pointerup',()=>end(true));
  canvas.addEventListener('pointercancel',()=>end(false));
  addEventListener('keydown',e=>{if (e.code==='Space' && !e.repeat && !/^(INPUT|TEXTAREA|BUTTON)$/.test(e.target.tagName)) {e.preventDefault();begin();}});
  addEventListener('keyup',e=>{if (e.code==='Space' && held) {e.preventDefault();end(true);}});
  addEventListener('blur',()=>end(false));
  return {cancel:()=>end(false)};
}
