// The one line at the top of the screen, in the game's own banner: the projectile's size while it waits, and after a throw first
// how many things it broke, then its size counting up from what it was to what it is now.
//   label(m)                    "3.6 FT FRISBEE", the ready banner
//   result({broken,from,to})    "235 BROKEN" (or what happened instead), then the size growing, ending on the ready banner
//   note(text)                  any other word, dark
//   clear()                     nothing (in flight)

/** Seconds: the count of what broke, how long it stays, the size held at its old value, then counting to the new one. */
export const TIMES={count:.45,broken:1.05,hold:.25,grow:1.15};
/** Fast at first, settling into the end: the shape of a logarithm, from 0 to 1. Pure. */
export const settle=t=>Math.log1p(15*Math.max(0,Math.min(1,t)))/Math.log1p(15);
/** The size between two, a share u of the way: as a ratio, not a difference, so every doubling takes the same time. Pure. */
export const between=(from,to,u)=>from>0 && to>0?from*(to/from)**u:from+(to-from)*u;
/** A width in metres as the player reads it, in one unit for the whole count (chosen by the larger): [number, unit]. Pure. */
export function sized(m,unitOf=m) {
  const inches=m/.0254;
  if (unitOf/.0254<35.5) return [inches<20?inches.toFixed(1):String(Math.round(inches)),'in'];
  const feet=inches/12;
  // Tenths up to a hundred feet, so that a small growth still counts up and does not step from 10 to 11.
  return [feet<99.95?feet.toFixed(1):String(Math.round(feet)),'ft'];
}
const easeOut=t=>1-(1-Math.max(0,Math.min(1,t)))**3;

/** node: the banner element (.say); name: the projectile ("Frisbee"). */
export function createBanner(node,name) {
  const num=document.createElement('b'),rest=document.createElement('span');
  num.className='say-num';rest.className='say-rest';
  let job=null,frame=0;
  const show=(n,words,tone)=>{
    if (num.textContent!==n) num.textContent=n;
    if (rest.textContent!==words) rest.textContent=words;
    if (!node.contains(num)) node.replaceChildren(num,rest);
    // Only the tone changes here: an entrance or a pop already playing goes on.
    node.classList.add('say');node.classList.toggle('ready',tone==='ready');
  };
  // The banner keeps the width of its widest text while it counts, so the line never shifts as the digits change.
  const fit=(n,words,tone)=>{node.style.minWidth='';show(n,words,tone);node.style.minWidth=`${node.getBoundingClientRect().width}px`;};
  const enter=()=>{node.classList.remove('say-in');void node.offsetWidth;node.classList.add('say-in');};
  const sizeWords=unit=>`${unit} ${name}`;
  function label(m) {
    stop();
    const [n,unit]=sized(m);
    node.style.minWidth='';
    node.classList.remove('say-in','say-pop');
    show(n,sizeWords(unit),'ready');
  }
  function note(text,tone='') {stop();node.style.minWidth='';num.textContent='';rest.textContent='';node.replaceChildren(text);node.className=`say ${tone}`;}
  function clear() {stop();node.style.minWidth='';node.replaceChildren();node.className='say';}
  function stop() {cancelAnimationFrame(frame);job=null;}
  /** broken: things broken (null: an end that is not a count, given as `end`); from, to: its width before and after, metres. */
  function result({broken=0,end=null,from,to}) {
    stop();
    const start=performance.now(),unitOf=Math.max(from,to),[,unit]=sized(to,unitOf),grows=to>from*1.004;
    const first=end ?? (broken?'BROKEN':'NOTHING BROKEN');
    job={start};
    // The first word, entering.
    if (broken && !end) fit(String(broken),first,'');
    else {node.style.minWidth='';show('',first,'');}
    enter();
    let stage=1;
    const step=now=>{
      if (!job) return;
      const t=(now-start)/1000;
      if (stage===1) {
        if (broken && !end) show(String(Math.round(broken*easeOut(t/TIMES.count))),first,'');
        if (t<TIMES.broken) {frame=requestAnimationFrame(step);return;}
        // The size, entering at what it was.
        stage=2;
        fit(sized(to,unitOf)[0],sizeWords(unit),'ready');
        show(sized(from,unitOf)[0],sizeWords(unit),'ready');
        enter();
      }
      const g=t-TIMES.broken-TIMES.hold,u=grows?settle(g/TIMES.grow):1;
      show(sized(between(from,to,u),unitOf)[0],sizeWords(unit),'ready');
      if (grows && g<TIMES.grow) {frame=requestAnimationFrame(step);return;}
      job=null;node.style.minWidth='';
      const [n,u2]=sized(to);
      show(n,sizeWords(u2),'ready');
      // It has grown: the banner gives one small beat.
      if (grows) {node.classList.remove('say-pop');void node.offsetWidth;node.classList.add('say-pop');}
    };
    frame=requestAnimationFrame(step);
  }
  return {label,result,note,clear,get busy() {return Boolean(job);}};
}
