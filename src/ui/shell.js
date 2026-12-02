// Launch, loading and pause screens.
import './shell.css';
import {searchAddress,withinUsCoverage} from '../data/geography.js';
import {addressAt,suggest} from './places.js';

export const PLACES=[
  ['Plymouth, MN',45.03628,-93.41506],['Chandler, AZ',33.3062,-111.8413],['San Francisco, CA',37.7610,-122.4350],
  ['Boulder, CO',40.0150,-105.2797],['Boston, MA',42.3300,-71.0700],['Miami Beach, FL',25.7900,-80.1400],
];
const BASE=import.meta.env.BASE_URL;
const el=(tag,props={},...children)=>{
  const node=Object.assign(document.createElement(tag),props);
  for (const [k,v] of Object.entries(props)) if (k.includes('-') || k==='role') node.setAttribute(k,v);
  node.append(...children.filter(Boolean));
  return node;
};
const brand=()=>el('div',{className:'brand'},el('img',{src:`${BASE}brand/rebelsmith.svg`,alt:'RebelSmith',width:214,height:44}),el('span',{textContent:'OpenWorld'}));
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createShell({onOpen,onResume,onSetting,settings,controls:listed=[]}) {
  let controls=listed,mode='start',progress=null,map=null,mapWanted=null,abort=null,chosen=null;
  const sheet=el('section',{className:'sheet'}),main=el('div',{className:'sheet-main'}),side=el('div',{className:'sheet-side'});
  const mapBox=el('div',{className:'map','aria-label':'Map. Click to drop a pin.'}),mapNote=el('p',{className:'map-note',textContent:'Click the map to drop a pin, then launch there.'});
  side.append(mapBox,mapNote);
  sheet.append(main,side);
  document.body.append(sheet,el('div',{className:'attribution',textContent:'© OpenStreetMap contributors, Overture Maps · USGS 3DEP & LiDAR · USDA NAIP'}));

  function openMap(onPin) {
    mapWanted=onPin;
    if (map) {map.resize();return;}
    if (mapBox.dataset.loading) return;
    mapBox.dataset.loading='1';
    import('./map.js').then(m=>m.createMap({container:mapBox,onPin:(lat,lon)=>mapWanted?.(lat,lon)})).then(made=>{
      map=made;
      if (mode==='play' || mode==='loading') closeMap();
      else if (chosen) map.show(chosen,{fly:false});
    },error=>{mapNote.textContent='The map could not load. Type an address instead.';console.warn(error);}).finally(()=>{delete mapBox.dataset.loading;});
  }
  // The map holds a graphics context of its own; give it back while playing.
  function closeMap() {map?.dispose();map=null;mapBox.replaceChildren();}

  function finder() {
    const input=el('input',{type:'text',id:'address',placeholder:'Address, place or lat, lon',autocomplete:'off',spellcheck:false,'aria-label':'U.S. address',role:'combobox','aria-expanded':'false','aria-controls':'suggestions','aria-autocomplete':'list'});
    const clear=el('button',{type:'button',className:'clear',textContent:'×','aria-label':'Clear',hidden:true});
    const go=el('button',{type:'submit',className:'btn primary'},el('span',{textContent:'Launch'}));
    const list=el('ul',{className:'suggest',id:'suggestions',role:'listbox',hidden:true}),status=el('p',{className:'status',role:'status'});
    const form=el('form',{className:'find'},el('div',{className:'field'},input,clear,list),go);
    let items=[],at=-1,timer=0,query=null,pinning=null;
    const say=(text,bad=false)=>{status.textContent=text;status.className='status'+(bad?' bad':'');};
    const close=()=>{list.hidden=true;at=-1;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');};
    const mark=k=>{
      at=k;
      [...list.children].forEach((n,i)=>n.setAttribute('aria-selected',String(i===k)));
      if (k>=0) {input.setAttribute('aria-activedescendant',`s${k}`);list.children[k].scrollIntoView({block:'nearest'});}
    };
    const choose=(place,{fly=true,text=true}={})=>{
      chosen=place;
      if (text) {input.value=place.name;clear.hidden=false;}
      close();
      map?.show(place,{fly,zoom:place.exact || !place.kind || place.kind==='house'?16:place.kind==='street'?15:12.5});
      say(place.exact===false && place.kind && place.kind!=='house'?'Ready to launch. Drag the pin to fine-tune the spot.':'Ready to launch.');
      mapNote.textContent=place.name;
    };
    const show=found=>{
      items=found;
      list.replaceChildren(...found.map((p,i)=>el('li',{id:`s${i}`,role:'option',onmousedown(e) {e.preventDefault();choose(p);},onmouseenter:()=>mark(i)},el('b',{textContent:p.title}),el('small',{textContent:p.detail}))));
      list.hidden=!found.length;
      input.setAttribute('aria-expanded',String(found.length>0));
      at=-1;
    };
    const look=()=>{
      const q=input.value.trim();
      query?.abort();
      if (q.length<3 || /^[-\d.,\s]+$/.test(q)) {close();return;}
      const mine=query=new AbortController(),c=map?.centre();
      suggest(q,{signal:mine.signal,near:c && c.zoom>5?c:null}).then(found=>{if (!mine.signal.aborted && document.activeElement===input) show(found);},error=>{if (!mine.signal.aborted) {close();say(error.message,true);}});
    };
    input.oninput=()=>{
      chosen=null;
      clear.hidden=!input.value;
      say('');
      clearTimeout(timer);
      timer=setTimeout(look,180);
    };
    input.onfocus=()=>{if (items.length && !chosen) show(items);};
    input.onblur=()=>setTimeout(close,120);
    input.onkeydown=event=>{
      if (event.key==='ArrowDown' || event.key==='ArrowUp') {
        event.preventDefault();
        if (list.hidden && items.length) show(items);
        if (items.length) mark((at+(event.key==='ArrowDown'?1:-1)+items.length+(at<0 && event.key==='ArrowUp'?1:0))%items.length);
      } else if (event.key==='Escape' && !list.hidden) {event.preventDefault();event.stopPropagation();close();}
      else if (event.key==='Enter' && at>=0 && !list.hidden) {event.preventDefault();choose(items[at]);}
    };
    clear.onclick=()=>{input.value='';chosen=null;items=[];clear.hidden=true;say('');close();input.focus();};
    form.onsubmit=async event=>{
      event.preventDefault();
      if (chosen) {onOpen(chosen);return;}
      const text=input.value.trim();
      if (!text) {input.focus();say('Type an address or drop a pin on the map.');return;}
      abort?.abort();query?.abort();clearTimeout(timer);
      const mine=abort=new AbortController();
      go.disabled=true;say('Looking it up');
      try {
        // One door can hold several businesses: same name within a block is one place.
        const matches=(await searchAddress(text,mine.signal)).filter((m,i,all)=>withinUsCoverage(m.lat,m.lon) && all.findIndex(o=>o.name===m.name && Math.hypot(o.lat-m.lat,o.lon-m.lon)<.002)===i);
        if (mine.signal.aborted) return;
        if (matches.length===1 && !matches[0].approximate) {onOpen(matches[0]);return;}
        say(matches.length?(matches[0].approximate?'No exact match. Pick the nearest one.':'Pick one.'):'Nothing found in the lower 48 states. Add the city and state, or drop a pin.',!matches.length);
        if (matches.length) {input.focus();show(matches.map(m=>{const [title,...rest]=m.name.split(', ');return {...m,title,detail:rest.join(', ')};}));}
      } catch (error) {if (!mine.signal.aborted) say(error.message,true);}
      finally {go.disabled=false;}
    };
    const quick=el('div',{className:'places'},...PLACES.map(([name,lat,lon])=>el('button',{type:'button',textContent:name,onclick:()=>onOpen({name,lat,lon})})));
    openMap(async (lat,lon)=>{
      pinning?.abort();
      const mine=pinning=new AbortController();
      if (!withinUsCoverage(lat,lon)) {chosen=null;say('That spot is outside the lower 48 states.',true);return;}
      chosen={lat,lon,name:`${lat.toFixed(5)}, ${lon.toFixed(5)}`};
      input.value=chosen.name;clear.hidden=false;
      say('Finding the address');
      const place=await addressAt(lat,lon,mine.signal).catch(()=>null);
      if (mine.signal.aborted || !place) return;
      choose(place,{fly:false});
    });
    if (chosen) {input.value=chosen.name;clear.hidden=false;}
    if (mode==='start' && !matchMedia('(pointer: coarse)').matches) setTimeout(()=>input.focus(),60);
    return [form,status,el('p',{className:'or',textContent:'Or start from'}),quick];
  }

  function start() {
    mode='start';
    document.body.classList.remove('playing');
    sheet.hidden=false;sheet.className='sheet';side.hidden=false;
    main.replaceChildren(brand(),
      el('h1',{},el('span',{textContent:'Any address.'}),el('span',{className:'neon',textContent:'Your open world.'})),
      el('p',{className:'lead',textContent:'Pick a spot anywhere in the lower 48. Its streets, homes, trees and water are rebuilt in 3D from national survey data, then you drive, walk or fly it.'}),
      ...finder(),
      el('p',{className:'credit',textContent:'Built live from USGS elevation and LiDAR, USDA aerial imagery and Overture / OpenStreetMap data.'}));
  }

  const STAGES=[['ground','Ground and streets'],['distance','Distant country'],['models','Vehicles and people']];
  function loading(place) {
    mode='loading';
    document.body.classList.remove('playing');
    closeMap();
    sheet.hidden=false;sheet.className='sheet loading';side.hidden=true;
    const bar=el('i'),count=el('b',{textContent:'0'}),rows={},list=el('ul',{className:'stages'});
    for (const [key,label] of STAGES) {rows[key]={row:el('li'),value:el('em')};rows[key].row.append(el('span',{textContent:label}),rows[key].value);list.append(rows[key].row);}
    const note=el('p',{className:'status',role:'status'}),[title,...rest]=/^[-\d., ]+$/.test(place.name)?[place.name]:place.name.split(', ');
    main.replaceChildren(brand(),
      el('div',{className:'load-place'},el('p',{className:'load-kicker',textContent:'Building'}),el('h1',{textContent:title}),el('p',{className:'lead',textContent:rest.join(', ')})),
      el('div',{className:'load-meter'},el('div',{className:'load-count','aria-live':'off'},count,el('small',{textContent:'%'})),el('div',{className:'bar',role:'progressbar','aria-label':'World progress'},bar),list,note),
      el('button',{className:'btn quiet',onclick:start},el('span',{textContent:'Choose another place'})));
    progress={bar,count,rows,note,shown:0};
  }

  function pause(place,canResume=true) {
    mode='pause';
    sheet.hidden=false;sheet.className='sheet over';side.hidden=false;
    const panels={
      Place:()=>finder(),
      Settings:()=>settings.map(s=>{
        const id=`set-${s.key}`,value=el('output',{htmlFor:id,textContent:s.format?s.format(Number(s.get())):''});
        const input=s.options?el('select',{id,onchange:()=>onSetting(s.key,input.value)},...s.options.map(([v,t])=>el('option',{value:v,textContent:t}))):
          el('input',{id,type:'range',min:s.min,max:s.max,step:s.step,oninput() {onSetting(s.key,Number(input.value));if (s.format) value.textContent=s.format(Number(input.value));}});
        input.value=s.get();
        return el('div',{className:'setting'},el('label',{htmlFor:id},document.createTextNode(s.label),s.note?el('small',{textContent:s.note}):null),el('span',{},s.format?value:null,input));
      }),
      Controls:()=>{
        const body=el('tbody');
        for (const c of controls) body.append(el('tr',{},el('td',{textContent:c.action ?? c[0]}),el('td',{textContent:c.keyboard ?? c[1]}),el('td',{textContent:c.gamepad ?? c.controller ?? c[2] ?? ''})));
        return [el('table',{className:'keys'},el('thead',{},el('tr',{},el('td',{textContent:'Action'}),el('td',{textContent:'Keyboard and mouse'}),el('td',{textContent:'Controller'}))),body)];
      },
    };
    const panel=el('div',{className:'panel',role:'tabpanel'}),tabs=el('div',{className:'tabs',role:'tablist'});
    const show=name=>{
      side.classList.toggle('off',name!=='Place');
      panel.replaceChildren(...panels[name]());
      for (const b of tabs.children) b.setAttribute('aria-selected',String(b.textContent===name));
    };
    for (const name of Object.keys(panels)) tabs.append(el('button',{type:'button',role:'tab',textContent:name,onclick:()=>show(name)}));
    main.replaceChildren(brand(),el('div',{},el('p',{className:'load-kicker',textContent:'Paused'}),el('h1',{className:'small',textContent:place.name})),
      canResume?el('div',{className:'row'},el('button',{className:'btn primary',onclick:onResume},el('span',{textContent:'Resume'}))):null,tabs,panel);
    chosen=null;
    show('Place');
  }

  const toastBox=el('div',{className:'toast',role:'status'});
  document.body.append(toastBox);
  let toastTimer=0;
  return {
    start,loading,pause,
    toast(text) {toastBox.textContent=text;toastBox.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastBox.classList.remove('on'),1600);},
    setControls(list) {controls=list;},
    /** Leaves the screen; from loading it dissolves into the world. */
    hide() {
      const fading=mode==='loading' && !reduced();
      mode='play';
      document.body.classList.add('playing');
      closeMap();
      if (!fading) {sheet.hidden=true;return;}
      sheet.classList.add('leaving');
      setTimeout(()=>{if (mode==='play') sheet.hidden=true;},900);
    },
    get mode() {return mode;},
    get hidden() {return sheet.hidden;},
    /** Width in CSS pixels the loading panel covers, so the model can be centred in the rest. */
    get inset() {return innerWidth>900?main.getBoundingClientRect().width:0;},
    progress(p) {
      if (!progress) return;
      progress.shown=Math.max(progress.shown,p.fraction);
      const whole=Math.round(progress.shown*100);
      progress.bar.style.transform=`scaleX(${progress.shown})`;
      progress.bar.parentElement.setAttribute('aria-valuenow',String(whole));
      progress.count.textContent=String(whole);
      for (const [key] of STAGES) {
        progress.rows[key].value.textContent=p[key].text;
        progress.rows[key].row.className=p[key].done?'done':p[key].busy?'busy':'';
      }
      progress.note.textContent=p.note ?? '';
    },
  };
}
