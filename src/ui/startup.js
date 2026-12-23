import {graphicsTier} from '../settings.js';
import './startup.css';

/** What the start cannot do without did not arrive: a plain page with a button that loads it all again (the page's own, index.html). */
export function startFailed(error) {
  console.error(error);
  window.startFailed();
}

// Reuse the quality probe, before starting the survey workers or the map.
export function supported({driving=false}={}) {
  if (!graphicsTier()) {
    const page=document.createElement('main');
    page.className='graphics-help';
    page.innerHTML=`<section><strong>RebelSmith OpenWorld</strong>
      <h1>This game needs WebGL 2</h1>
      <p>Your browser couldn’t start the 3D view. Try enabling hardware acceleration in your browser settings, then restart the browser.</p>
      <p>If that doesn’t help, try an updated browser or a different device.</p>
      <button type="button">Try again</button></section>`;
    page.querySelector('button').onclick=()=>location.reload();
    document.body.replaceChildren(page);
    return false;
  }
  if (driving && matchMedia('(pointer: coarse) and (hover: none) and (not (any-pointer: fine))').matches) {
    const notice=document.createElement('aside');
    notice.className='input-notice';
    notice.setAttribute('role','status');
    notice.innerHTML='You’ll need a keyboard or gamepad to play. <button type="button">Got it</button>';
    const dismiss=()=>{notice.remove();removeEventListener('gamepadconnected',dismiss);};
    notice.querySelector('button').onclick=dismiss;
    addEventListener('gamepadconnected',dismiss);
    document.body.append(notice);
  }
  return true;
}
