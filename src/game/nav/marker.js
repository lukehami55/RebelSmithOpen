// The waypoint on the screen: a tag over the place with its distance, held at the rim and pointing the
// way when the place is out of sight, and a line under the compass saying what it is and how to put it away.
import * as THREE from 'three';
import {glyph} from '../../ui/glyphs.js';
import {say,compass} from './geo.js';
import {clamp} from '../core/math.js';

const el=(tag,cls,parent,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;parent.append(e);return e;};
export function createMarker({root,camera}) {
  const tag=el('div','gk-way',root,'<svg viewBox="0 0 40 40" aria-hidden="true"><path class="arrow" d="M20 1 27 10H13z"/><path class="gem" d="M20 11 29 20 20 29 11 20z"/></svg><b></b>'),far=tag.querySelector('b'),arrow=tag.querySelector('.arrow');
  const line=el('div','gk-line',root,`<b></b><em></em><span class="tip">${glyph('mark')}<i class="w-hide">Hide</i><i class="w-show">Show waypoint</i><i class="w-clear">hold to clear</i></span><u></u>`),name=line.querySelector('b'),dist=line.querySelector('em'),bar=line.querySelector('u');
  const p=new THREE.Vector3(),dir=new THREE.Vector3();
  let shownFar='',shownName='',shownDirection='',tipUntil=0,key='';
  const set=(e,c,v)=>{if (e.classList.contains(c)!==!!v) e.classList.toggle(c,!!v);};
  return {update(mark,s,units) {
    const on=Boolean(mark);
    set(line,'on',on);set(tag,'on',on && !mark.hidden);
    if (!on) {key='';return;}
    const now=performance.now(),k=mark.lat+','+mark.lon+mark.hidden;
    if (k!==key) {key=k;tipUntil=now+9000;}
    const d=say(mark.distance,units);
    if (d!==shownFar) {shownFar=d;far.textContent=d;}
    const direction=compass(Math.atan2(mark.x-s.focus.x,s.focus.z-mark.z)*180/Math.PI);
    const guide=s.mode==='drive'?d+' · '+direction:s.mode==='fly'?'Fly '+direction+' · '+d:(s.walker.swimming?'Swim ':'Walk ')+direction+' · '+d;
    if (guide!==shownDirection) {shownDirection=guide;dist.textContent=guide;}
    if (mark.title!==shownName) {shownName=mark.title;name.textContent=mark.title;}
    set(line,'hidden',mark.hidden);
    set(line,'tell',now<tipUntil || s.hold>0 || mark.hidden);
    bar.style.transform=`scaleX(${s.hold.toFixed(3)})`;
    if (mark.hidden) return;
    const w=innerWidth,h=innerHeight,u=Math.min(h,w*.62)/1080;
    // Scaled in for far places, so the depth range never matters.
    dir.set(mark.x-camera.position.x,(mark.y ?? s.focus.y)+14-camera.position.y,mark.z-camera.position.z);
    const l=dir.length();
    if (l>3000) dir.multiplyScalar(3000/l);
    p.copy(camera.position).add(dir).project(camera);
    const behind=p.z>1;
    let x=(p.x*.5+.5)*w,y=(-p.y*.5+.5)*h;
    if (behind) {x=w-x;y=h;}
    const left=Math.max(46,u*60),right=w-left,top=Math.max(124,u*196),bottom=h-Math.max(150,u*330);
    const cx=clamp(x,left,right),cy=clamp(y-24,top,bottom),out=behind || Math.abs(cx-x)>1 || Math.abs(cy-(y-24))>1;
    tag.style.transform=`translate(${cx.toFixed(1)}px,${cy.toFixed(1)}px)`;
    set(tag,'out',out);
    if (out) arrow.style.transform=`rotate(${Math.atan2(x-cx,cy-y+24).toFixed(3)}rad)`;
    tag.style.opacity=mark.distance<26?.35:1;
  }};
}
