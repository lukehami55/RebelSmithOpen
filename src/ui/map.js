// The launch map: pan, zoom, drop or drag a pin. Loaded only when the launch screen needs it. Drawn in the inks of the
// game's own maps (game/nav/map-worker.js), houses from Overture's footprints as there.
import 'maplibre-gl/dist/maplibre-gl.css';
import {Protocol} from 'pmtiles';
import {MapSource,RELEASE} from '../data/sources.js';
import {mapBounds,lower48Polygons} from '../data/lower48.js';
import {INK} from '../game/nav/map-worker-ink.js';

const C={black:'#0b0c0e',graphite:'#1f2328',gunmetal:'#3a4047',grey:'#a0a7b0',ice:'#f5f7fa',neon:'#76ff03'};
const line=(id,layer,filter,color,widths,min=0,extra={})=>({id,type:'line',source:'open','source-layer':layer,minzoom:min,filter,layout:{'line-cap':'round','line-join':'round'},
  paint:{'line-color':color,'line-width':['interpolate',['exponential',1.5],['zoom'],...widths],...extra}});
const label=(id,layer,filter,size,color,min,max=24,font='Noto Sans Regular')=>({id,type:'symbol',source:'open','source-layer':layer,minzoom:min,maxzoom:max,filter,
  layout:{'text-field':['coalesce',['get','name:en'],['get','name']],'text-font':[font],'text-size':size,'text-max-width':8},paint:{'text-color':color,'text-halo-color':C.black,'text-halo-width':1.4}});
const cls=(...v)=>['in',['get','class'],['literal',v]];

export const mapLimits={maxBounds:mapBounds,minZoom:3.2};

// A world polygon with the mainland and islands cut out. Inlets enclosed by
// the coastal margin are separate pieces of the shaded area.
function outside() {
  const world=[[-180,-85],[180,-85],[180,85],[-180,85],[-180,-85]];
  const land=lower48Polygons();
  return {type:'geojson',tolerance:.2,maxzoom:14,data:{type:'MultiPolygon',
    coordinates:[[world,...land.map(p=>p[0])],...land.flatMap(p=>p.slice(1).map(h=>[h]))]}};
}
const shade=(id,opacity)=>({id,type:'fill',source:'outside',paint:{'fill-color':INK.mask,'fill-opacity':opacity}});

export function style(release=RELEASE) {
  return {version:8,glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources:{outside:outside(),open:{type:'vector',url:'https://tiles.openfreemap.org/planet'},houses:{type:'vector',url:`pmtiles://https://tiles.overturemaps.org/${release}/buildings.pmtiles`,minzoom:14,maxzoom:14}},
    layers:[
      {id:'ground',type:'background',paint:{'background-color':INK.land}},
      {id:'green',type:'fill',source:'open','source-layer':'landcover',filter:cls('wood','grass'),paint:{'fill-color':INK.green}},
      {id:'park',type:'fill',source:'open','source-layer':'park',paint:{'fill-color':INK.park}},
      {id:'grounds',type:'fill',source:'open','source-layer':'landuse',filter:cls('pitch','cemetery','stadium','track','playground'),paint:{'fill-color':INK.park}},
      {id:'water',type:'fill',source:'open','source-layer':'water',paint:{'fill-color':INK.water}},
      line('river','waterway',['!=',['get','brunnel'],'tunnel'],INK.water,[8,.4,14,2.5,18,8]),
      {id:'runway',type:'fill',source:'open','source-layer':'aeroway',filter:['==',['geometry-type'],'Polygon'],paint:{'fill-color':INK.runway}},
      // The open map's own houses until Overture's are drawn: the two never show at once.
      {id:'building',type:'fill',source:'open','source-layer':'building',minzoom:13,maxzoom:14,paint:{'fill-color':INK.building,'fill-opacity':['interpolate',['linear'],['zoom'],13,0,14,.6]}},
      {id:'house',type:'fill',source:'houses','source-layer':'building',minzoom:14,paint:{'fill-color':INK.building,'fill-outline-color':INK.edge,'fill-opacity':['interpolate',['linear'],['zoom'],14,.6,15,1]}},
      line('path','transportation',cls('path'),INK.path,[14,.4,18,2],14,{'line-dasharray':[2,1.5]}),
      line('rail','transportation',cls('rail','transit'),INK.rail,[10,.4,16,1.6],10,{'line-dasharray':[3,2]}),
      line('service','transportation',cls('service','track'),INK.road[0],[13,.4,18,6],13),
      line('minor','transportation',cls('minor'),INK.road[1],[11,.4,14,1.6,18,12],11),
      line('tertiary','transportation',cls('tertiary'),INK.road[2],[9,.4,14,2.6,18,16],9),
      line('secondary','transportation',cls('secondary'),INK.road[3],[8,.5,14,3.4,18,18],8),
      line('primary','transportation',cls('primary','trunk'),INK.road[3],[5,.4,14,4,18,20],5),
      line('motorway','transportation',cls('motorway'),INK.road[4],[4,.4,8,1.4,14,5,18,22],4),
      line('state','boundary',['all',['==',['get','admin_level'],4],['!=',['get','maritime'],1]],C.gunmetal,[3,.6,8,1.4],2,{'line-dasharray':[4,3]}),
      // Split the 70% shade around the labels. OpenFreeMap doesn't tag every
      // label with a country, and this dims foreign names without a spatial join.
      shade('outside-land',.4),
      {id:'coverage',type:'line',source:'outside',layout:{'line-join':'round'},paint:{'line-color':INK.border,'line-width':['interpolate',['linear'],['zoom'],3,1.8,10,3]}},
      {...label('street','transportation_name',cls('minor','tertiary','secondary','primary','trunk','motorway'),11,C.grey,13),layout:{'text-field':['coalesce',['get','name:en'],['get','name']],'text-font':['Noto Sans Regular'],'text-size':11,'symbol-placement':'line'}},
      label('stateName','place',cls('state'),['interpolate',['linear'],['zoom'],3,10,6,15],'#77808a',3,7),
      label('town','place',cls('town','village','suburb'),['interpolate',['linear'],['zoom'],8,10,14,14],C.grey,8),
      label('city','place',cls('city'),['interpolate',['linear'],['zoom'],4,11,10,18],C.ice,4,15,'Noto Sans Bold'),
      shade('outside-names',.5),
    ]};
}

let protocol=null;
/** maplibre with the pmtiles protocol registered, which style()'s houses layer needs: every map drawn from style() gets maplibre here. */
export async function mapLibre() {
  const gl=(await import('maplibre-gl')).default;
  if (!protocol) {protocol=new Protocol();gl.addProtocol('pmtiles',protocol.tile);}
  return gl;
}
const PIN=`<svg viewBox="0 0 44 56" width="44" height="56" aria-hidden="true"><path d="M22 55 10 37H4L13 3h27L31 37h-5z" fill="#0b0c0e" stroke="#76ff03" stroke-width="2.5" stroke-linejoin="miter"/><path d="M15.5 29 20 11h11l-4.5 18z" fill="#76ff03"/></svg>`;

/** {container, onPin(lat,lon), start, player {lat,lon,heading}, mark {lat,lon}} -> {show(place,{fly}), centre(), resize(), dispose()} */
export async function createMap({container,onPin,start=null,player=null,mark=null}) {
  const gl=await mapLibre();
  const release=await new MapSource(()=>{}).release({signal:AbortSignal.timeout(4000),count() {}}).catch(()=>RELEASE);
  const map=new gl.Map({container,style:style(release),center:start?[start.lon,start.lat]:[-96.2,38.4],zoom:start?start.zoom ?? 14:3.55,...mapLimits,maxZoom:18.5,maxPitch:0,dragRotate:false,pitchWithRotate:false,
    renderWorldCopies:false,attributionControl:{compact:true,customAttribution:'© OpenStreetMap contributors · OpenFreeMap'},fadeDuration:120});
  map.touchZoomRotate.disableRotation();
  map.addControl(new gl.NavigationControl({showCompass:false}),'bottom-right');
  const node=document.createElement('div');
  node.className='pin';
  node.innerHTML=PIN;
  const marker=new gl.Marker({element:node,anchor:'bottom',draggable:true});
  let placed=false;
  const put=(lat,lon)=>{
    marker.setLngLat([lon,lat]);
    if (!placed) {marker.addTo(map);placed=true;}
    node.classList.remove('drop');
    void node.offsetWidth;
    node.classList.add('drop');
  };
  marker.on('dragend',()=>{const p=marker.getLngLat();onPin(p.lat,p.lng);});
  map.on('click',event=>{put(event.lngLat.lat,event.lngLat.lng);onPin(event.lngLat.lat,event.lngLat.lng);});
  map.getCanvas().style.cursor='crosshair';
  const still=(at,cls,svg)=>{const e=document.createElement('div');e.className=cls;e.innerHTML=svg;new gl.Marker({element:e,anchor:'center'}).setLngLat([at.lon,at.lat]).addTo(map);};
  if (mark) still(mark,'map-mark','<svg viewBox="0 0 20 20" width="20" height="20"><path d="M10 1 19 10 10 19 1 10z" fill="#76ff03" stroke="#0b0c0e" stroke-width="2"/></svg>');
  if (player) still(player,'map-you',`<svg viewBox="0 0 26 26" width="26" height="26" style="transform:rotate(${player.heading ?? 0}deg)"><path d="M13 2 22 23 13 18 4 23z" fill="#fff" stroke="#0b0c0e" stroke-width="2"/></svg>`);
  return {
    clear() {marker.remove();placed=false;},
    show(place,{fly=true,jump=false,zoom=15.5}={}) {
      put(place.lat,place.lon);
      const center=[place.lon,place.lat];
      if (jump || fly && matchMedia('(prefers-reduced-motion: reduce)').matches) map.jumpTo({center,zoom});
      else if (fly) map.flyTo({center,zoom:Math.max(map.getZoom(),zoom),speed:1.7,curve:1.4});
    },
    centre() {const c=map.getCenter();return {lat:c.lat,lon:c.lng,zoom:map.getZoom()};},
    resize:()=>map.resize(),
    dispose:()=>map.remove(),
  };
}
