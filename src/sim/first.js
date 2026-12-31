// A game that needs a ball, before there is one: its setup alone. What is chosen there brings the game in while the pins are still being
// dropped, and the game goes on with the same setup.
import './sim.css';
import {early} from './balls.js';
import {createSetup} from './setup.js';
import {TREK,WRECK} from './games.js';
import {startFailed} from '../ui/startup.js';

/** load: brings in the game. Nothing of it is fetched while the player is still changing their mind. */
export function begin(mode,load) {
  let timer=0;
  const setup=createSetup({...(mode==='destruction'?WRECK:TREK),waits:true,onBall(id) {
    if (early.ball) return;
    clearTimeout(timer);
    timer=setTimeout(()=>{early.ball=id;load().catch(startFailed);},350);
  }});
  if (new URLSearchParams(location.search).has('qa')) globalThis.first={setup};
}
