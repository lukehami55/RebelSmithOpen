// The pause menu: a column over the live world. Resume, a destination, the hour, the waypoint; the rest behind two buttons.
import {createFinder,away} from './finder.js';
import {createSeasonControl,createTimeControl,createWeatherControl} from './time-control.js';
import {controlsList} from './controls-list.js';
import {brand,btn,creditsLink,el,html} from './dom.js';
import {glyph} from './glyphs.js';
import {say,compass,metres,bearingTo} from '../game/nav/geo.js';

const fullscreen={
  get can() {return Boolean(document.fullscreenEnabled);},
  get on() {return Boolean(document.fullscreenElement);},
  async toggle() {
    if (this.on) {await document.exitFullscreen();return;}
    await document.documentElement.requestFullscreen({navigationUI:'hide'});
    // Escape pauses instead of leaving; holding it still leaves.
    navigator.keyboard?.lock?.(['Escape']).catch?.(()=>{});
  },
};

export function createPause({settings,controls,hour,season,weather,here,waypoint,onResume,onSetting,onHour,onTravel,nav,inMatch,onLeave,outage,onReload}) {
  const column=el('div',{className:'pause-main scroll'}),side=el('div',{className:'pause-side',hidden:true}),mapBox=el('div',{className:'map','aria-label':'Map. Click to choose a spot.'});
  side.append(mapBox);
  const root=el('section',{className:'pause',hidden:true,role:'dialog','aria-modal':'true','aria-label':'Paused'},column,side);
  let panel='home',time=null,year=null,sky=null,finder=null,map=null,mapJob=0,place=null,why='',chosenBox=null;

  const units=()=>settings.find(s=>s.key==='units')?.get();
  const foot=()=>html('p',{className:'hints'},`<span>${glyph('nav')}Move</span><span>${glyph('select')}Select</span><span>${glyph('back')}${panel==='home'?'Resume':'Back'}</span>`);
  const back=()=>btn('Back',{className:'quiet back',onclick:()=>show('home')});

  const panels={
    home() {
      const at=here(),[title,...rest]=place.name.split(', ');
      const m=waypoint.mark;
      time=createTimeControl(hour);
      year=season?createSeasonControl(season):null;
      sky=weather?createWeatherControl(weather):null;
      const full=el('button',{type:'button',className:'text',textContent:fullscreen.on?'Exit fullscreen':'Fullscreen',onclick:()=>fullscreen.toggle().catch(()=>{note.textContent='The browser asks for a click or a key press for fullscreen.';})});
      const note=el('p',{className:'status',role:'status'});
      full.hidden=!fullscreen.can;
      return [brand(true),
        el('header',{},el('p',{className:'kicker',textContent:why || 'Paused'}),el('h1',{textContent:at.street || title}),el('p',{className:'lead',textContent:at.street?place.name:rest.join(', ')})),
        el('div',{className:'stack'},btn('Resume',{className:'primary wide',onclick:onResume,'data-first':''},glyph('resume')),inMatch?.()?btn('Leave Zombies',{className:'wide',onclick:()=>onLeave()}):btn('Choose a destination',{className:'wide',onclick:()=>show('destination')})),
        outage?.()?el('section',{className:'way'},el('p',{textContent:'The street map did not answer here, so roads and buildings are missing.'}),el('div',{className:'row'},btn('Load this place again',{className:'small',onclick:()=>onReload()}))):null,
        m?el('section',{className:'way'},el('div',{},el('h2',{textContent:'Waypoint'}),el('b',{textContent:m.title}),away(at,m,units())),
          el('div',{className:'row'},btn(m.hidden?'Show':'Hide',{className:'small',onclick() {waypoint.toggle();show('home','[data-way]');},'data-way':''}),btn('Clear',{className:'small quiet',onclick() {waypoint.clear();show('home');}}))):null,
        time.root,sky?.root,year?.root,
        el('div',{className:'more'},el('button',{type:'button',className:'text',textContent:'Settings',onclick:()=>show('settings')}),el('button',{type:'button',className:'text',textContent:'Controls',onclick:()=>show('controls')}),full),
        note,creditsLink(),foot()];
    },
    destination() {
      chosenBox=el('section',{className:'chosen',hidden:true});
      finder=createFinder({inline:true,units:units(),near:here,player:here,onGo:p=>choice(p,true),onClear:()=>{chosenBox.hidden=true;map?.clear();},onChoose(p,{fly}) {map?.show(p,{fly,zoom:p.exact || !p.kind || p.kind==='house'?15.5:p.kind==='street'?14.5:11.5});choice(p);},placeholder:'Search an address or place'});
      return [back(),el('h1',{textContent:'Where to?'}),finder.root,chosenBox,el('p',{className:'or',textContent:'Search, or click the map.'}),foot()];
    },
    settings:()=>[back(),el('h1',{textContent:'Settings'}),el('div',{className:'settings'},...settings.filter(s=>s.key!=='kidsMode' || !inMatch?.()).map(setting)),foot()],
    controls:()=>[back(),el('h1',{textContent:'Controls'}),controlsList(controls()),foot()],
  };
  function setting(s) {
    const id=`set-${s.key}`;
    if (s.options) {
      const choices=el('div',{className:'choices',role:'radiogroup','aria-label':s.label},...s.options.map(([v,t])=>el('button',{type:'button',role:'radio',textContent:t,'aria-checked':String(s.get()===v),onclick(e) {
        onSetting(s.key,v);
        for (const b of choices.children) b.setAttribute('aria-checked',String(b===e.currentTarget));
      }})));
      return el('div',{className:'setting'},el('span',{},s.label,s.note?el('small',{textContent:s.note}):null),choices);
    }
    const value=el('output',{htmlFor:id,textContent:s.format?s.format(Number(s.get())):String(s.get())}),input=el('input',{id,type:'range',min:s.min,max:s.max,step:s.step});
    input.value=s.get();
    input.oninput=()=>{value.textContent=s.format?s.format(Number(input.value)):input.value;onSetting(s.key,Number(input.value));};
    return el('div',{className:'setting'},el('label',{htmlFor:id},s.label,s.note?el('small',{textContent:s.note}):null),el('span',{className:'pair'},input,value));
  }
  /** The two ways of going to a place. */
  function choice(p,focus=false) {
    const at=here(),d=metres(at,p);
    chosenBox.hidden=false;
    chosenBox.replaceChildren(el('b',{textContent:p.title || p.name}),el('small',{textContent:p.detail ?? ''}),el('p',{className:'from',textContent:`${say(d,units())} ${compass(bearingTo(at,p))} of you`}),
      el('div',{className:'two'},btn('Mark it and travel',{className:'primary',onclick:()=>onTravel(p,'mark'),'data-first':''}),btn('Teleport there',{className:'line',onclick:()=>onTravel(p,'teleport')})));
    if (focus) chosenBox.querySelector('button').focus();
    else if (document.documentElement.dataset.device==='pad') chosenBox.querySelector('button').focus();
  }
  // The map holds a graphics context of its own; give it back when the panel closes.
  function openMap() {
    side.hidden=false;
    if (map || mapBox.dataset.loading) {map?.resize();return;}
    const mine=++mapJob,at=here();
    mapBox.dataset.loading='1';
    import('./map.js').then(m=>m.createMap({container:mapBox,start:{...at,zoom:13},player:at,mark:waypoint.mark,onPin:(lat,lon)=>finder?.pin(lat,lon)})).then(made=>{
      if (mine!==mapJob) {made.dispose();return;}
      map=made;
      if (finder?.chosen) map.show(finder.chosen,{jump:true});
    },error=>{console.warn(error);side.hidden=true;}).finally(()=>{delete mapBox.dataset.loading;});
  }
  function closeMap() {mapJob++;map?.dispose();map=null;mapBox.replaceChildren();side.hidden=true;delete mapBox.dataset.loading;}
  function show(name,focus=null) {
    if (panel==='destination' && name!=='destination') {finder?.stop();finder=null;closeMap();}
    panel=name;time=year=sky=null;
    root.dataset.panel=name;
    column.replaceChildren(...panels[name]().filter(Boolean));
    column.scrollTop=0;
    if (name==='destination') {openMap();if (!matchMedia('(pointer: coarse)').matches) finder.input.focus({preventScroll:true});}
    else if (focus && column.querySelector(focus)) column.querySelector(focus).focus();
    else nav().focusFirst();
  }
  document.addEventListener('fullscreenchange',()=>{if (!root.hidden && panel==='home') show('home','.more button:last-child');});
  return {
    root,
    open(at,reason='') {
      place=at;why=reason==='controls'?'':reason;
      root.hidden=false;
      show(reason==='controls'?'controls':'home');
    },
    close() {finder?.stop();finder=null;time=year=sky=null;closeMap();root.hidden=true;},
    show,
    get panel() {return panel;},
    /** Escape or B. */
    back() {
      if (panel==='destination' && finder?.back()) return;
      if (panel==='home') onResume();else show('home',`.stack button:nth-child(2)`);
    },
    update() {time?.sync();year?.sync();sky?.sync();},
    get mapOpen() {return Boolean(map) || Boolean(mapBox.dataset.loading);},
  };
}
