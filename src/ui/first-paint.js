// The instruments, painted once out of sight. The browser's own painter needs a program for each way of painting it meets for the first time too
// (round corners, a run of colour, a fading edge: a tenth of a second each), and met all of theirs in the frame in which the loading picture lets
// the world through: a third of a second in which nothing moved, twice that on a Mac. So a copy of them, filled in, stands behind the loading picture while the card is busy with
// the world's own first draws, and its parts are switched on one after another.
const REST=60,FEW='B,EM,I,SPAN,STRONG,DIV'; // ms between two parts; what gets a word where it is empty

/** hud: what holds the instruments, among other things (a black sheet, the large map). */
export function createFirstPaint(hud) {
  let copy=null,steps=[],next=0,done=false;
  const end=()=>{copy?.remove();copy=null;steps=[];done=true;};
  return {
    /** Have they been? Once painted they are known for as long as the page lives. */
    get done() {return done;},
    /** Each frame in which the world is not to be seen yet. Returns whether the copy stands. */
    step(now) {
      if (done || now<next) return Boolean(copy);
      if (!copy) {
        const from=hud?.querySelector('.gk-hud');
        if (!from) return false; // (not made yet)
        const root=from.cloneNode(true);
        copy=hud.cloneNode(false);copy.removeAttribute('id');copy.className='first-paint';copy.setAttribute('aria-hidden','true');
        root.hidden=false;root.dataset.mode='drive';
        const parts=[...root.children];
        for (const p of parts) {
          p.style.visibility='hidden';p.hidden=false;p.classList.add('on');
          for (const e of [p,...p.querySelectorAll('*')]) if (!e.children.length && !e.textContent && FEW.split(',').includes(e.tagName)) e.textContent='0';
        }
        // From the last: the map has round corners, the bars add colour, the compass its fading edge.
        steps=parts.map(p=>()=>{p.style.visibility='';});
        copy.append(root);hud.after(copy);
      }
      const show=steps.pop();
      if (!show) {end();return false;}
      show();next=now+REST;
      return true;
    },
    end,
  };
}
