// The screens around the game: launch, arriving, pause. Each lives in its own file; this one says which is up.
import './shell.css';
import './pause.css';
import {createFinder} from './finder.js';
import {remember} from './places.js';
import {createPause} from './pause.js';
import {createArrival} from './arrival.js';
import {createMenuNav} from './menu-nav.js';
import {brand,btn,el,reduced} from './dom.js';

export const PLACES=[
  ['Plymouth, MN',45.03628,-93.41506],['Chandler, AZ',33.3062,-111.8413],['San Francisco, CA',37.7610,-122.4350],
  ['Boulder, CO',40.0150,-105.2797],['Boston, MA',42.3300,-71.0700],['Miami Beach, FL',25.7900,-80.1400],
];

/**
 * onOpen(place) a place from the launch screen; onTravel(place,'mark'|'teleport') from the pause menu.
 * here() {lat,lon,heading,street}; hour {get,onDrag,onPreset,onDone}; season likewise; waypoint: the game's.
 */
export function createShell({onOpen,onCancel,onResume,onSetting,onTravel,settings,controls,here,hour,season,waypoint}) {
  let mode='start',map=null,chosen=null,finder=null;
  const sheet=el('section',{className:'sheet'}),main=el('div',{className:'sheet-main scroll'}),side=el('div',{className:'sheet-side'});
  const mapBox=el('div',{className:'map','aria-label':'Map. Click to drop a pin.'}),mapNote=el('p',{className:'map-note',textContent:'Click the map to drop a pin, then launch there.'});
  side.append(mapBox,mapNote);
  sheet.append(main,side);
  const nav=createMenuNav({
    root:()=>mode==='pause'?pause.root:mode==='start'?sheet:mode==='loading'?arrival.root:null,
    onBack() {if (mode==='pause') pause.back();else if (mode==='start') finder?.back();},
    onMenu() {if (mode==='pause') onResume();},
  });
  const pause=createPause({settings,controls,hour,season,here,waypoint,onResume,onSetting,onTravel,nav:()=>nav});
  const arrival=createArrival({onCancel() {onCancel();start();}});
  const stage=['scene','hud'].map(id=>document.getElementById(id));
  document.body.append(sheet,arrival.root,pause.root,el('div',{className:'attribution',textContent:'© OpenStreetMap contributors, Overture Maps · USGS 3DEP & LiDAR · USDA NAIP'}));
  // Behind a menu nothing can be clicked, focused or typed into.
  const guard=on=>{for (const e of stage) if (e) e.inert=on;};
  function enter(next) {
    mode=next;
    document.body.classList.toggle('playing',next==='play');
    document.body.dataset.screen=next;
    guard(next!=='play');
    nav.reset();
  }

  function openMap() {
    if (map || mapBox.dataset.loading) {map?.resize();return;}
    mapBox.dataset.loading='1';
    import('./map.js').then(m=>m.createMap({container:mapBox,onPin:(lat,lon)=>finder?.pin(lat,lon)})).then(made=>{
      map=made;
      if (mode!=='start') closeMap();
      else if (chosen) map.show(chosen,{fly:false});
    },error=>{mapNote.textContent='The map could not load. Type an address instead.';console.warn(error);}).finally(()=>{delete mapBox.dataset.loading;});
  }
  // The map holds a graphics context of its own; give it back while playing.
  function closeMap() {map?.dispose();map=null;mapBox.replaceChildren();}

  function start() {
    enter('start');
    arrival.cut();pause.close();
    sheet.hidden=false;
    mapNote.hidden=false;
    if (!chosen) mapNote.textContent='Click the map to drop a pin, then launch there.';
    finder=createFinder({action:btn('Launch',{type:'submit',className:'primary'}),near:()=>{const c=map?.centre();return c && c.zoom>5?c:null;},onGo:onOpen,
      onClear() {chosen=null;},
      onChoose(place,{fly}) {
        chosen=place;
        map?.show(place,{fly,zoom:place.exact || !place.kind || place.kind==='house'?16:place.kind==='street'?15:12.5});
        finder?.say(place.exact===false && place.kind && place.kind!=='house'?'Ready to launch. Drag the pin to fine-tune the spot.':'Ready to launch.');
        mapNote.textContent=place.name;
      }});
    if (chosen) finder.choose(chosen,{fly:false});
    main.replaceChildren(brand(),
      el('h1',{},el('span',{textContent:'Any address.'}),el('span',{className:'neon',textContent:'Your open world.'})),
      el('p',{className:'lead',textContent:'Pick a spot anywhere in the lower 48. Its streets, homes, trees and water are rebuilt in 3D from national survey data, then you drive, walk or fly it.'}),
      finder.root,el('p',{className:'or',textContent:'Or start from'}),el('div',{className:'places'},...PLACES.map(([name,lat,lon])=>el('button',{type:'button',textContent:name,onclick:()=>onOpen({name,lat,lon})}))),
      el('p',{className:'credit',textContent:'Built live from USGS elevation and LiDAR, USDA aerial imagery and Overture / OpenStreetMap data.'}));
    openMap();
    if (!matchMedia('(pointer: coarse)').matches) setTimeout(()=>mode==='start' && finder.input.focus(),60);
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
