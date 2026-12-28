// The screens around the game: launch, arriving, pause. Each lives in its own file; this one says which is up.
import './shell.css';
import './pause.css';
import {createFinder} from './finder.js';
import {remember} from './places.js';
import {createPause} from './pause.js';
import {createArrival} from './arrival.js';
import {createMenuNav} from './menu-nav.js';
import {brand,btn,creditsLink,el,reduced} from './dom.js';
import {createLobby} from './lobby.js';

export const PLACES=[
  ['Naperville, IL',41.7508,-88.1535],['Chandler, AZ',33.3062,-111.8413],['San Francisco, CA',37.7610,-122.4350],
  ['Boulder, CO',40.0150,-105.2797],['Boston, MA',42.3300,-71.0700],['Miami Beach, FL',25.7900,-80.1400],
];

/**
 * onPick(place) a place chosen on the launch screen but not launched yet, onUnpick() let go again; onAnyway() entered though the street
 * map is missing. onOpen(place) a place from the launch screen; onTravel(place,'mark'|'teleport') from the pause menu.
 * here() {lat,lon,heading,street}; hour {get,onDrag,onPreset,onDone}; season and weather likewise; waypoint: the game's.
 */
export function createShell({onOpen,onCancel,onResume,onSetting,onTravel,settings,controls,here,hour,season,weather,waypoint,onLeave,inMatch,onPick,onUnpick,onLikely,onAnyway,outage,onReload}) {
  let mode='start',map=null,chosen=null,finder=null,lobby=null;
  const sheet=el('section',{className:'sheet'}),main=el('div',{className:'sheet-main scroll'}),side=el('div',{className:'sheet-side'});
  const mapBox=el('div',{className:'map','aria-label':'Map. Pick a spot to drop a pin.'}),mapNote=el('p',{className:'map-note'});
  const narrow=matchMedia('(max-width:900px)'),viewport=window.visualViewport;
  const switcher=el('div',{className:'launch-switch',role:'group','aria-label':'Choose a starting point'},
    ...['Search','Map'].map((textContent,i)=>el('button',{type:'button',textContent,onclick:()=>panel(i===1)})));
  side.append(mapBox,mapNote);
  sheet.append(main,side);
  const nav=createMenuNav({
    root:()=>mode==='pause'?pause.root:mode==='start'?sheet:mode==='loading'?arrival.root:null,
    onBack() {if (mode==='pause') pause.back();else if (mode==='start' && !finder?.back() && narrow.matches) panel(false);},
    onMenu() {if (mode==='pause') onResume();},
  });
  const pause=createPause({settings,controls,hour,season,weather,here,waypoint,onResume,onSetting,onTravel,nav:()=>nav,onLeave,inMatch,outage,onReload});
  const arrival=createArrival({onCancel() {onCancel();start();},onRetry:place=>onOpen({...place}),onAnyway});
  const stage=['scene','hud'].map(id=>document.getElementById(id));
  document.body.append(sheet,arrival.root,pause.root,el('div',{className:'attribution',textContent:'© OpenStreetMap contributors, Overture Maps · USGS 3DEP & LiDAR · USDA NAIP'}));
  // Behind a menu nothing can be clicked, focused or typed into.
  const guard=on=>{for (const e of stage) if (e) e.inert=on;};
  function enter(next) {
    mode=next;
    document.body.classList.toggle('playing',next==='play');document.body.classList.remove('behind');
    document.body.dataset.screen=next;
    guard(next!=='play');
    nav.reset();
  }

  // A phone keyboard can cover the lower half of the layout viewport.
  function fit() {
    if (mode!=='start') return;
    if (narrow.matches && viewport) {
      sheet.style.top=viewport.offsetTop+'px';
      sheet.style.height=viewport.height+'px';
    } else {sheet.style.top='';sheet.style.height='';}
    if (!narrow.matches || sheet.classList.contains('pinning')) openMap();
  }
  function panel(pinning) {
    if (pinning) finder.showMap();
    sheet.classList.toggle('pinning',pinning);
    switcher.children[0].setAttribute('aria-pressed',String(!pinning));
    switcher.children[1].setAttribute('aria-pressed',String(pinning));
    main.scrollTop=0;
    fit();
  }
  narrow.addEventListener('change',fit);
  viewport?.addEventListener('resize',fit);
  viewport?.addEventListener('scroll',fit);
  const zoomFor=p=>p.exact || !p.kind || p.kind==='house'?16:p.kind==='street'?15:12.5;
  function openMap() {
    if (map || mapBox.dataset.loading) {map?.resize();return;}
    mapBox.dataset.loading='1';
    import('./map.js').then(m=>m.createMap({container:mapBox,onPin:(lat,lon)=>finder?.pin(lat,lon)})).then(made=>{
      map=made;
      if (mode!=='start') closeMap();
      else if (chosen) map.show(chosen,{jump:true,zoom:zoomFor(chosen)});
    },error=>{mapNote.textContent='The map could not load. Type an address instead.';console.warn(error);}).finally(()=>{delete mapBox.dataset.loading;});
  }
  // The map holds a graphics context of its own; give it back while playing.
  function closeMap() {map?.dispose();map=null;mapBox.replaceChildren();}

  function start() {
    lobby?.stop();
    enter('start');
    arrival.cut();pause.close();
    sheet.hidden=false;
    mapNote.hidden=false;
    const resetPin=()=>{chosen=null;map?.clear();mapNote.textContent='Pick a spot on the map, then launch there.';};
    if (!chosen) resetPin();
    const locations=el('div',{className:'locations'}),action=btn('Launch',{type:'submit',className:'primary'});
    lobby=createLobby({onOpen,onLeave,locations,action,resetPanel:()=>panel(false),
      kidsMode:settings.find(s=>s.key==='kidsMode').get()==='on',onKidsMode:on=>onSetting('kidsMode',on?'on':'off')});
    finder=createFinder({action,placeholder:narrow.matches?'Address or place':'Address, place or lat, lon',near:()=>{const c=map?.centre();return c && c.zoom>5?c:null;},onGo:lobby.launch,
      onClear() {resetPin();onUnpick?.();},onLikely,
      onChoose(place,{fly}) {
        chosen=place;
        onPick?.(place);
        map?.show(place,{fly,jump:fly && narrow.matches,zoom:zoomFor(place)});
        if (narrow.matches) finder.input.blur();
        finder?.say(place.exact===false && place.kind && place.kind!=='house'?'Ready to launch. Adjust the pin on the map if needed.':'Ready to launch.');
        mapNote.textContent=place.name;
      }});
    if (chosen) finder.choose(chosen,{fly:false});
    finder.input.addEventListener('focus',()=>{if (narrow.matches) panel(false);});
    locations.append(switcher,finder.root,el('p',{className:'or',textContent:'Or start from'}),el('div',{className:'places'},...PLACES.map(([name,lat,lon])=>el('button',{type:'button',textContent:name,onclick:()=>lobby.launch({name,lat,lon})}))));
    main.replaceChildren(brand(),
      el('h1',{},el('span',{textContent:'Any address.'}),el('span',{className:'neon',textContent:'Your open world.'})),
      el('p',{className:'lead',textContent:'Pick a spot anywhere in the lower 48. Its streets, homes, trees and water are rebuilt in 3D from national survey data, then you drive, walk or fly it.'}),
      lobby.root,locations,
      el('p',{className:'credit'},el('span',{textContent:'Built live from USGS elevation and LiDAR, USDA aerial imagery and Overture / OpenStreetMap data. '}),creditsLink()));
    panel(false);
    if (!narrow.matches && !matchMedia('(pointer: coarse)').matches) setTimeout(()=>mode==='start' && finder.input.focus(),60);
  }

  const toastBox=el('div',{className:'toast',role:'status'});
  document.body.append(toastBox);
  let toastTimer=0;
  return {
    start,arrival,
    loading(place,options) {
      if (mode==='loading' && arrival.place===place) return;
      remember(place);
      enter('loading');
      // The launch screen's words go at once: only its picture stays under the arrival as that comes in.
      mapNote.hidden=true;
      finder?.stop();
      chosen=null;
      arrival.begin(place,options);
      // The screen before it stays until the new one covers it.
      setTimeout(()=>{if (mode!=='loading') return;closeMap();pause.close();sheet.hidden=true;},reduced()?0:470);
    },
    pause(place,why) {enter('pause');pause.open(place,why);},
    /** Into the world; from arriving it clears like mist. */
    play() {
      const arriving=mode==='loading';
      enter('play');
      pause.close();closeMap();sheet.hidden=true;
      if (arriving) arrival.leave();
    },
    back() {if (mode==='pause') pause.back();},
    toast(text) {toastBox.textContent=text;toastBox.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastBox.classList.remove('on'),1600);},
    update(now) {if (mode!=='play') nav.update(now);if (mode==='pause') pause.update();},
    get mode() {return mode;},
    /** The menu's own map is up: the world behind may be drawn less often. */
    get busy() {return mode==='pause' && pause.mapOpen;},
    progress:p=>arrival.progress(p),
  };
}
