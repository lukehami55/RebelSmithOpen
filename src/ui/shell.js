// Start, loading and pause screens.
import './shell.css';
import {searchAddress} from '../data/geography.js';

export const PLACES=[
  ['Plymouth, MN',45.03628,-93.41506],['Chandler, AZ',33.3062,-111.8413],['San Francisco, CA',37.7610,-122.4350],
  ['Boulder, CO',40.0150,-105.2797],['Boston, MA',42.3300,-71.0700],['Miami Beach, FL',25.7900,-80.1400],
];
const el=(tag,props={},...children)=>{
  const node=Object.assign(document.createElement(tag),props);
  for (const [k,v] of Object.entries(props)) if (k.includes('-') || k==='role') node.setAttribute(k,v);
  node.append(...children.filter(Boolean));
  return node;
};

export function createShell({onOpen,onResume,onSetting,settings,controls:listed=[]}) {
  let controls=listed;
  const sheet=el('section',{className:'sheet'}),main=el('div',{className:'sheet-main'}),plot=el('div',{className:'sheet-plot'}),canvas=el('canvas',{'aria-hidden':'true'});
  plot.append(canvas);
  sheet.append(main,plot);
  document.body.append(sheet,el('div',{className:'attribution',textContent:'© OpenStreetMap contributors, Overture Maps · USGS 3DEP & LiDAR · USDA NAIP'}));
  let mode='start',progress=null,abort=null;

  function finder(compact) {
    const input=el('input',{type:'search',id:'address',placeholder:'Street address, city, or lat, lon',autocomplete:'off','aria-label':'U.S. address'});
    const go=el('button',{type:'submit',className:'btn primary',textContent:'Go there'}),status=el('p',{className:'status',role:'status'}),results=el('div',{className:'results',hidden:true});
    const form=el('form',{className:'find'},input,go);
    const say=(text,bad=false)=>{status.textContent=text;status.className='status'+(bad?' bad':'');};
    form.onsubmit=async event=>{
      event.preventDefault();
      const query=input.value.trim();
      if (!query) return;
      abort?.abort();
      const mine=abort=new AbortController();
      go.disabled=true;results.hidden=true;say('Looking it up');
      try {
        // One door can hold several businesses: same name within a block is one place.
        const matches=(await searchAddress(query,mine.signal)).filter((m,i,all)=>all.findIndex(o=>o.name===m.name && Math.hypot(o.lat-m.lat,o.lon-m.lon)<.002)===i);
        if (mine.signal.aborted) return;
        if (matches.length===1 && !matches[0].approximate) {onOpen(matches[0]);return;}
        say(matches.length?(matches[0].approximate?'No exact match. Pick the nearest one.':'Pick one'):'Nothing found in the U.S. Add the city and state, or enter coordinates.',!matches.length);
        results.replaceChildren(...matches.map(place=>el('button',{type:'button',textContent:place.name,onclick:()=>onOpen(place)})));
        results.hidden=!matches.length;
      } catch (error) {if (!mine.signal.aborted) say(error.message,true);}
      finally {go.disabled=false;}
    };
    const quick=el('div',{className:'places'},...PLACES.map(([name,lat,lon])=>el('button',{type:'button',textContent:name,onclick:()=>onOpen({name,lat,lon})})));
    if (!compact) setTimeout(()=>input.focus(),60);
    return [form,status,results,quick];
  }

  function start() {
    mode='start';
    sheet.hidden=false;sheet.classList.remove('over');
    main.replaceChildren(el('p',{className:'brand'},document.createTextNode('Fieldwork 3D')),
      el('h1',{textContent:'Drive any street in the United States'}),
      el('p',{textContent:'Type an address. The ground, roads, buildings and trees around it are built from national survey data while you wait, then you drive, walk or fly.'}),
      ...finder(false),el('p',{className:'credit',textContent:'Built live from USGS elevation and LiDAR, USDA aerial imagery and Overture / OpenStreetMap data.'}));
  }

  function loading(place) {
    mode='loading';
    sheet.hidden=false;sheet.classList.remove('over');
    const bar=el('i'),list=el('dl',{className:'steps'});
    const rows={ground:el('dd'),distance:el('dd'),models:el('dd')};
    for (const [label,key] of [['Nearby ground and streets','ground'],['Distant country','distance'],['Vehicles and people','models']]) list.append(el('dt',{textContent:label}),rows[key]);
    const note=el('p',{className:'status',role:'status'});
    main.replaceChildren(el('p',{className:'brand'},document.createTextNode('Fieldwork 3D')),el('h1',{textContent:place.name}),
      el('div',{className:'bar'},bar),list,note,
      el('div',{className:'row'},el('button',{className:'btn',textContent:'Choose another place',onclick:start})));
    progress={bar,rows,note};
  }

  function pause(place,canResume=true) {
    mode='pause';
    sheet.hidden=false;sheet.classList.add('over');
    const panels={
      Place:()=>finder(true),
      Settings:()=>settings.map(s=>{
        const id=`set-${s.key}`;
        const input=s.options?el('select',{id,onchange:()=>onSetting(s.key,input.value)},...s.options.map(([v,t])=>el('option',{value:v,textContent:t}))):
          el('input',{id,type:'range',min:s.min,max:s.max,step:s.step,oninput:()=>onSetting(s.key,Number(input.value))});
        input.value=s.get();
        return el('div',{className:'setting'},el('label',{htmlFor:id},document.createTextNode(s.label),s.note?el('small',{textContent:s.note}):null),input);
      }),
      Controls:()=>{
        const body=el('tbody');
        for (const c of controls) body.append(el('tr',{},el('td',{textContent:c.action ?? c[0]}),el('td',{textContent:c.keyboard ?? c[1]}),el('td',{textContent:c.gamepad ?? c.controller ?? c[2] ?? ''})));
        return [el('table',{className:'keys'},el('thead',{},el('tr',{},el('td',{textContent:'Action'}),el('td',{textContent:'Keyboard and mouse'}),el('td',{textContent:'Controller'}))),body)];
      },
    };
    const panel=el('div',{className:'panel',role:'tabpanel'}),tabs=el('div',{className:'tabs',role:'tablist'});
    const show=name=>{
      panel.replaceChildren(...panels[name]());
      for (const b of tabs.children) b.setAttribute('aria-selected',String(b.textContent===name));
    };
    for (const name of Object.keys(panels)) tabs.append(el('button',{type:'button',role:'tab',textContent:name,onclick:()=>show(name)}));
    main.replaceChildren(el('p',{className:'brand'},document.createTextNode('Fieldwork 3D'),el('small',{textContent:'Paused'})),el('h1',{textContent:place.name}),
      canResume?el('div',{className:'row'},el('button',{className:'btn primary',textContent:'Resume',onclick:onResume})):null,tabs,panel);
    show('Place');
  }

  // The index sheet: one cell per tile, filling as it is surveyed.
  const ctx=canvas.getContext('2d');
  function draw(cells) {
    if (sheet.hidden) return;
    const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,devicePixelRatio);
    if (!w || !h) return;
    if (canvas.width!==Math.round(w*dpr) || canvas.height!==Math.round(h*dpr)) {canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);
    const s=Math.min(w,h)/9.5,cx=w/2,cy=h/2,t=performance.now()/1000;
    for (let j=-8;j<8;j++) for (let i=-12;i<12;i++) {
      const x=cx+i*s,y=cy+j*s,state=cells?.get(`${i},${j}`);
      ctx.strokeStyle='#1d3a40';ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,s,s);
      if (!state) continue;
      ctx.fillStyle=state==='done'?'rgb(255 95 127 / .78)':`rgb(255 95 127 / ${.12+.1*Math.sin(t*4+i+j)})`;
      ctx.fillRect(x+3,y+3,s-5,s-5);
      if (state==='done') {
        // A hint of the ground each tile holds: its street lines.
        ctx.save();ctx.beginPath();ctx.rect(x+3,y+3,s-5,s-5);ctx.clip();ctx.strokeStyle='#2a0710';ctx.lineWidth=1.4;
        for (const line of cells.lines?.get(`${i},${j}`) ?? []) {
          ctx.beginPath();line.forEach(([u,v],k)=>k?ctx.lineTo(cx+u/256*s,cy+v/256*s):ctx.moveTo(cx+u/256*s,cy+v/256*s));ctx.stroke();
        }
        ctx.restore();
      }
    }
    ctx.fillStyle='#e9f1ee';ctx.beginPath();ctx.arc(cx,cy,4,0,7);ctx.fill();
    ctx.strokeStyle='#e9f1ee';ctx.beginPath();ctx.moveTo(cx-14,cy);ctx.lineTo(cx-7,cy);ctx.moveTo(cx+7,cy);ctx.lineTo(cx+14,cy);ctx.moveTo(cx,cy-14);ctx.lineTo(cx,cy-7);ctx.moveTo(cx,cy+7);ctx.lineTo(cx,cy+14);ctx.stroke();
  }

  return {
    start,loading,pause,draw,
    setControls(list) {controls=list;},
    hide() {mode='play';sheet.hidden=true;},
    get mode() {return mode;},
    get hidden() {return sheet.hidden;},
    progress(p) {
      if (!progress) return;
      progress.bar.style.width=`${Math.round(p.fraction*100)}%`;
      progress.rows.ground.textContent=p.ground;
      progress.rows.distance.textContent=p.distance;
      progress.rows.models.textContent=p.models;
      progress.note.textContent=p.note ?? '';
    },
  };
}
