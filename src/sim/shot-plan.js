// Local overhead view. The shot heading stays up, including through rebounds.
import {el} from './dom.js';

function draw(g,view,s,t,yaw,landing) {
  const sin=Math.sin(yaw),cos=Math.cos(yaw),range=Math.hypot(t.x-s.x,t.z-s.z);
  const reach=Math.max(12,Math.min(160,range)),scale=124/reach;
  // Origin at the ball with most of the panel given to the approach.
  g.setTransform(2,0,0,2,180,280);g.clearRect(-90,-140,180,180);
  const point=(x,z)=>[scale*((z-s.z)*sin-(x-s.x)*cos),-scale*((x-s.x)*sin+(z-s.z)*cos)];
  const circle=(x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
  for (const c of view.colliders(s.x+sin*reach*.4,s.z+cos*reach*.4,reach*1.1)) {
    if (c.gone) continue;
    if (c.kind==='tree' && c.type==='cylinder') circle(...point(c.x,c.z),Math.max(2,c.r*scale),'#74b67a');
    else if (c.type==='prism' && ['building','wall','fence'].includes(c.kind)) {
      g.beginPath();
      for (const [x,z] of c.ring) g.lineTo(...point(x,z));
      g.closePath();g.fillStyle='#59636f';g.strokeStyle='#9ba7b6';g.lineWidth=1;g.fill();g.stroke();
    }
  }
  if (t.route?.length>2) {
    g.beginPath();
    for (const p of t.route) g.lineTo(...point(...p));
    g.strokeStyle='#ffbf47';g.lineWidth=2;g.stroke();
  }
  g.beginPath();g.moveTo(0,0);g.lineTo(0,-140);g.lineWidth=2;g.strokeStyle='#76ff03';
  g.setLineDash([5,5]);g.stroke();g.setLineDash([]);
  if (landing) circle(...point(landing.x,landing.z),4,'#ffbf47');
  const [x,y]=point(t.x,t.z),k=Math.max(1,Math.abs(x)/80,y/30,-y/130);
  circle(x/k,y/k,7,'white');circle(x/k,y/k,5,'#d3202a');circle(x/k,y/k,2,'white');
  circle(0,0,7,'#0b0c0e');circle(0,0,5,'white');
}

export function createShotPlan() {
  const canvas=el('canvas',{width:360,height:360,hidden:true,'aria-label':'Aim up. Trees in green, structures in grey, target in red.'});
  const line=el('span'),warning=el('strong'),toggle=el('button',{type:'button','aria-expanded':'false',textContent:'Plan +'});
  const node=el('div',{className:'shot-plan'},canvas,el('div',{},toggle,line,warning));
  let manual=null,auto=false,last=-Infinity;
  function show(open) {
    if (open===!canvas.hidden) return;
    canvas.hidden=!open;toggle.setAttribute('aria-expanded',String(open));
    toggle.textContent=open?'Plan −':'Plan +';last=-Infinity;
  }
  toggle.onclick=()=>show(manual=canvas.hidden);
  return {
    node,
    reset() {manual=null;auto=false;show(false);},
    lie(info,aside) {
      const angle=aside?` · ${(Math.abs(aside)*180/Math.PI).toFixed(1)}° ${aside>0?'right':'left'}`:'';
      line.textContent=`${info.surface} · ${info.grade}${angle}`;
      warning.textContent=info.warning;
      auto=Boolean(info.warning) || auto && aside!==0;last=-Infinity;
    },
    launch() {line.textContent='Shot in progress';warning.textContent='';},
    update(now,view,s,t,yaw,landing,obscured) {
      auto ||= obscured;
      show(manual ?? auto);
      if (canvas.hidden || now-last<100) return;
      draw(canvas.getContext('2d'),view,s,t,yaw,landing);
      last=now;
    },
  };
}
