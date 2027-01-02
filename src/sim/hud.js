// What the player reads from across the room, and the few things there are to press: RebelSmith's own display (docs/SETUP-LOOK.md).
import * as THREE from 'three';
import {createBar} from './bar.js';
import {discHud} from './disc/hud.js';
import {feet} from './disc/course.js';
import {brand,el,exitChoice} from './dom.js';
import {creditsLink} from '../ui/dom.js';
import {distanceText} from './rules.js';
import {createShotPlan} from './shot-plan.js';

const MPH=2.23694;

/** charge: the hold-to-shoot button of ?click (charge.js), or null. */
export function createHud({ball,onAim,onMenu,onResume,onRestart,onSetup,charge=null,onQuiet,discOptions=null}) {
  const board=createBar('board'),result=createBar('result stats'),state=el('p',{className:'say',role:'status'}),tag=el('div',{className:'tag'},el('i'),el('b'));
  const arrow=(label,path)=>el('button',{type:'button',className:'rs-button rs-frame','aria-label':label,innerHTML:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`});
  const left=arrow('Aim left','M15 4 7 12l8 8'),right=arrow('Aim right','M9 4l8 8-8 8'),menu=arrow('Pause','M8.5 5v14M15.5 5v14');
  menu.classList.add('pause');menu.onclick=onMenu;
  for (const [node,way] of [[left,-1],[right,1]]) {
    let timer=0;
    const stop=()=>{clearInterval(timer);timer=0;};
    node.addEventListener('pointerdown',()=>{stop();onAim(way);timer=setInterval(()=>onAim(way),60);});
    for (const e of ['pointerup','pointerleave','pointercancel']) node.addEventListener(e,stop);
    node.addEventListener('click',event=>{if (event.detail===0) onAim(way);}); // from the keyboard
  }
  const plan=createShotPlan({basket:Boolean(discOptions)}),turn=el('div',{className:'turn'},left,right);
  const root=el('div',{className:'hud target-hud',hidden:true},tag,board.node,plan.node,result.node,menu,state,el('div',{className:'keys'},charge?.node,turn));

  const button=(text,f,primary=false)=>el('button',{type:'button',className:primary?'btn primary':'btn',onclick:f},el('span',{textContent:text}));
  const kicker=el('p',{className:'kicker'}),heading=el('h1'),line=el('p',{className:'lead'}),resume=button('Resume',onResume,true),again=button('Play again',onRestart),elsewhere=button('New location',onSetup);
  const card=el('section',{className:'sheet over',hidden:true,role:'dialog','aria-modal':'true'},el('div',{className:'card'},brand(),kicker,heading,line,el('div',{className:'row'},resume,again,elsewhere,exitChoice()),creditsLink()));
  document.body.append(root,card,el('div',{className:'attribution',textContent:'© OpenStreetMap contributors, Overture Maps · USGS 3DEP & LiDAR · USDA NAIP'}));

  const disc=discOptions?discHud({onSetup,onRestart,...discOptions}):null;
  const length=disc?feet:distanceText;
  const v=new THREE.Vector3();
  let quiet=0;
  const plural=n=>`${n} ${n===1?'shot':'shots'}`;
  return {
    plan,disc,
    play(on) {root.hidden=!on;},
    shots(n) {board.set(disc?disc.cells(n):[[n,n===1?'shot':'shots']]);},
    say(text,seconds=0,tone='') {state.textContent=text;state.className=`say ${tone}`;quiet=seconds?performance.now()+seconds*1000:0;},
    /** What was measured of the last one (bar.js), or null. */
    stats(cells) {result.set(cells);},
    keys(on) {for (const k of [left,right]) k.disabled=!on;charge?.enable(on);},
    /** Is there anything to go round? Else the player simply throws where it should go. */
    turns(on) {turn.hidden=!on;},
    /** The target's name tag: over it, or at the screen's edge when it is out of sight. */
    tag(camera,x,y,z,m) {
      v.set(x,y,z).applyMatrix4(camera.matrixWorldInverse);
      const behind=v.z>-.1;
      v.applyMatrix4(camera.projectionMatrix);
      let sx=behind?-v.x:v.x,sy=behind?-1:v.y;
      const k=Math.max(Math.abs(sx)/.92,Math.abs(sy)/.82),off=behind || k>1;
      if (off && k>0) {sx/=k;sy/=k;}
      tag.style.transform=`translate(-50%,-100%) translate(${((sx+1)/2*innerWidth).toFixed(1)}px,${((1-sy)/2*innerHeight).toFixed(1)}px)`;
      tag.classList.toggle('off',off);
      tag.lastChild.textContent=length(m);
    },
    update(now) {if (quiet && now>quiet) {quiet=0;state.textContent='';onQuiet();}},
    menu(n) {
      kicker.textContent='Paused';heading.textContent=ball.name;line.textContent=n?`${plural(n)} so far. Shots are not read while this is open.`:'Shots are not read while this is open.';
      resume.hidden=false;again.firstChild.textContent=disc?'Restart round':'Start over';card.hidden=false;resume.focus();
    },
    won(n,from) {
      kicker.textContent='Target hit';heading.textContent=plural(n);line.textContent=`From ${distanceText(from)}.`;
      resume.hidden=true;again.firstChild.textContent='Play again';card.hidden=false;tag.hidden=true;again.focus();
    },
    closed() {card.hidden=true;tag.hidden=false;disc?.close();},
    speed:mps=>`${Math.round(mps*MPH)} mph`,
    length,
  };
}
