// What the player reads from across the room, and the few things there are to press.
import * as THREE from 'three';
import {brand,el} from './dom.js';
import {distanceText} from './rules.js';

const MPH=2.23694;

export function createHud({ball,onAim,onMenu,onResume,onRestart,onSetup,onTest=null,onQuiet}) {
  const shots=el('b',{textContent:'0'}),far=el('b'),state=el('p',{className:'say',role:'status'}),stats=el('div',{className:'stats',hidden:true}),tag=el('div',{className:'tag'},el('i'),el('b'));
  const left=el('button',{type:'button',className:'key','aria-label':'Aim left',textContent:'‹'}),right=el('button',{type:'button',className:'key','aria-label':'Aim right',textContent:'›'}),menu=el('button',{type:'button',className:'key wide',textContent:'Menu',onclick:onMenu});
  const test=onTest?el('button',{type:'button',className:'key wide',textContent:'Test shot',title:'Plays a sample shot without a camera',onclick:onTest}):null;
  for (const [node,way] of [[left,-1],[right,1]]) {
    let timer=0;
    const stop=()=>{clearInterval(timer);timer=0;};
    node.addEventListener('pointerdown',()=>{stop();onAim(way);timer=setInterval(()=>onAim(way),60);});
    for (const e of ['pointerup','pointerleave','pointercancel']) node.addEventListener(e,stop);
    node.addEventListener('click',event=>{if (event.detail===0) onAim(way);}); // from the keyboard
  }
  const root=el('div',{className:'hud',hidden:true},
    el('div',{className:'board'},el('span',{className:'ball',textContent:ball.name}),el('div',{},el('small',{textContent:'Shots'}),shots),el('div',{},el('small',{textContent:'To target'}),far)),
    state,stats,tag,el('div',{className:'keys'},test,left,right,menu));

  const meter=el('i'),count=el('b',{textContent:'0'}),note=el('p',{className:'status'}),title=el('h1',{className:'small'});
  const loading=el('section',{className:'sheet over',hidden:true},el('div',{className:'card'},brand(),el('p',{className:'kicker',textContent:'Building'}),title,el('div',{className:'percent'},count,el('small',{textContent:'%'})),
    el('div',{className:'bar',role:'progressbar','aria-label':'World progress'},meter),note,el('button',{type:'button',className:'btn quiet',onclick:onSetup},el('span',{textContent:'Change the pins'}))));

  const button=(text,f,primary=false)=>el('button',{type:'button',className:primary?'btn primary':'btn',onclick:f},el('span',{textContent:text}));
  const kicker=el('p',{className:'kicker'}),heading=el('h1'),line=el('p',{className:'lead'}),resume=button('Resume',onResume,true),again=button('Play again',onRestart),elsewhere=button('New location',onSetup);
  const card=el('section',{className:'sheet over',hidden:true,role:'dialog','aria-modal':'true'},el('div',{className:'card'},brand(),kicker,heading,line,el('div',{className:'row'},resume,again,elsewhere)));
  document.body.append(root,loading,card,el('div',{className:'attribution',textContent:'© OpenStreetMap contributors, Overture Maps · USGS 3DEP & LiDAR · USDA NAIP'}));

  const v=new THREE.Vector3();
  let shown=0,quiet=0;
  const plural=n=>`${n} ${n===1?'shot':'shots'}`;
  return {
    play(on) {root.hidden=!on;},
    shots(n) {shots.textContent=String(n);},
    say(text,seconds=0,tone='') {state.textContent=text;state.className=`say ${tone}`;quiet=seconds?performance.now()+seconds*1000:0;},
    stats(list) {stats.hidden=!list;if (list) stats.replaceChildren(...list.map(([label,value])=>el('div',{},el('small',{textContent:label}),el('b',{textContent:value}))));},
    distance(m) {far.textContent=distanceText(m);},
    keys(on) {for (const k of [left,right,test]) if (k) k.disabled=!on;},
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
      tag.lastChild.textContent=distanceText(m);
    },
    update(now) {if (quiet && now>quiet) {quiet=0;state.textContent='';onQuiet();}},
    loading(place) {shown=0;loading.hidden=false;title.textContent=place;count.textContent='0';meter.style.transform='scaleX(0)';note.textContent='';},
    progress(p) {
      shown=Math.max(shown,Math.min(1,p.fraction));
      const whole=Math.floor(shown*100);
      count.textContent=String(whole);meter.style.transform=`scaleX(${shown})`;
      meter.parentElement.setAttribute('aria-valuenow',String(whole));
      note.textContent=p.note ?? '';
    },
    loaded() {loading.hidden=true;},
    menu(n) {
      kicker.textContent='Paused';heading.textContent=ball.name;line.textContent=n?`${plural(n)} so far. Shots are not read while this is open.`:'Shots are not read while this is open.';
      resume.hidden=false;again.firstChild.textContent='Start over';card.hidden=false;resume.focus();
    },
    won(n,from) {
      kicker.textContent='Target hit';heading.textContent=plural(n);line.textContent=`From ${distanceText(from)}.`;
      resume.hidden=true;again.firstChild.textContent='Play again';card.hidden=false;again.focus();
    },
    closed() {card.hidden=true;},
    speed:mps=>`${Math.round(mps*MPH)} mph`,
    length:distanceText,
  };
}
