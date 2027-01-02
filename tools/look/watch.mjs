// A look tool never waits for a game that is no more. It ends by itself, says why, and closes its browser, when
//   71: the browser has lost its graphics (the driver was reset, the graphics process is gone), or the browser or the page itself is gone;
//   72: the game has not moved for three minutes of the tool's own running time.
// lib.mjs launch() does this for every tool that opens its browser there; one that opens its own calls watch(browser,context) after newContext().
import {writeSync} from 'node:fs';

export const LOST=71,STILL=72;
const LIMIT=180,TICK=1000,EVERY=5;

/** Counts how long something has been the same. A tick counts for no more than a second and a half however late it comes: a process that was held
 *  (QuietGuard) has not been running meanwhile. see(mark): what was read, or undefined when nothing answered. -> seconds without a change. */
export function stillness() {
  let mark,still=0,last=null;
  return {
    tick(now) {still+=last===null?0:Math.min(1.5,Math.max(0,(now-last)/1000));last=now;return still;},
    see(next) {if (next!==undefined && next!==mark) {mark=next;still=0;}},
  };
}

/** In the page, before any of its own: tells of graphics that are lost, not of those the page gives back itself (a map that is closed). */
function inPage() {
  let leaving=false,frames=0;
  addEventListener('pagehide',()=>{leaving=true;});
  for (const Canvas of [HTMLCanvasElement,globalThis.OffscreenCanvas]) {
    if (!Canvas) continue;
    const get=Canvas.prototype.getContext,known=new WeakSet();
    Canvas.prototype.getContext=function(type,...more) {
      const gl=get.call(this,type,...more);
      if (!gl || known.has(gl) || !/^webgl2?$/.test(type)) return gl;
      known.add(gl);
      let given=false;
      const extension=gl.getExtension.bind(gl);
      gl.getExtension=name=>{const e=extension(name);return e && name==='WEBGL_lose_context'?{loseContext() {given=true;e.loseContext();},restoreContext() {e.restoreContext();}}:e;};
      this.addEventListener('webglcontextlost',()=>{if (!given && !leaving) window.lookLost?.('webglcontextlost');});
      return gl;
    };
  }
  const next=window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame=f=>next(now=>{frames++;f(now);});
  // What moves as long as the game does: its state, its clocks, where it is looked from, how far it has loaded. Where there is no such
  // camera the pictures the page draws are counted.
  window.lookMark=()=>{
    const g=window.monster ?? window.chase ?? window.fire,p=g?.stage?.camera?.position;
    if (!p) return `${g?.state} frames ${frames}`;
    return [g.state,g.fight?.round?.clock,p?.x,p?.y,p?.z,g.stage?.world?.tiles?.size,g.stage?.world?.fresh,document.querySelector('.arrival')?.textContent,document.querySelector('.setup .status')?.textContent].join('|');
  };
}

/** seconds: how long it may stand still. -> {stop()}: to be called before the tool closes its browser itself. */
export async function watch(browser,context,{seconds=LIMIT}={}) {
  let over=false,asking=false,ticks=0;
  const quiet=stillness();
  function end(code,why) {
    if (over) return;
    over=true;clearInterval(timer);
    writeSync(2,`look tool ended by itself (exit ${code}): ${why}\n`);
    // At once: were the browser closed first, whatever the tool waits for would fail and end it with a code that says nothing. Playwright ends
    // its browsers with the process.
    process.exit(code);
  }
  const timer=setInterval(()=>{
    const still=quiet.tick(performance.now());
    if (still>seconds) {end(STILL,`the game has not moved for ${Math.round(still)} s`);return;}
    if (++ticks%EVERY || asking) return;
    // Every page there is; one that does not answer has not moved.
    const pages=context.pages();
    if (!pages.length) {quiet.see(`none ${ticks}`);return;} // between two pages the tool is at work itself
    asking=true;
    Promise.all(pages.map(p=>p.evaluate(()=>window.lookMark?.() ?? document.readyState).catch(()=>`leaving ${p.url()}`))).then(marks=>quiet.see(marks.join('\n'))).finally(()=>{asking=false;});
  },TICK);
  timer.unref();
  await context.exposeBinding('lookLost',(_,what)=>{end(LOST,`the browser has lost its graphics (${what})`);});
  await context.addInitScript(inPage);
  const mind=page=>page.on('crash',()=>end(LOST,'the page is gone'));
  context.pages().forEach(mind);context.on('page',mind);
  browser.on('disconnected',()=>end(LOST,'the browser is gone'));
  return {stop() {over=true;clearInterval(timer);}};
}
