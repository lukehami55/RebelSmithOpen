// The setup map: two pins, where the player starts and what they aim at.
import 'maplibre-gl/dist/maplibre-gl.css';
import {mapLibre,style} from '../ui/map.js';
import {mapLie} from './lie.js';

const CLOSE=13; // closer than this a click means a spot, not a region
const START='<svg viewBox="0 0 44 56" width="44" height="56" aria-hidden="true"><path d="M22 55 10 37H4L13 3h27L31 37h-5z" fill="#0b0c0e" stroke="#76ff03" stroke-width="2.5"/><circle cx="22" cy="20" r="7" fill="#76ff03"/></svg>';
const TARGET='<svg viewBox="0 0 44 56" width="44" height="56" aria-hidden="true"><path d="M22 55 10 37H4L13 3h27L31 37h-5z" fill="#0b0c0e" stroke="#ff5a4f" stroke-width="2.5"/><circle cx="22" cy="20" r="11" fill="#fff"/><circle cx="22" cy="20" r="7.5" fill="#d3202a"/><circle cx="22" cy="20" r="3.4" fill="#fff"/></svg>';

/** {container, onPick(lat,lon) a spot was clicked, onMove(which,lat,lon) a pin was dragged, onNear() clicked too far out} */
export async function createSetupMap({container,onPick,onMove,onNear,route=false,onIdle}) {
  const gl=await mapLibre();
  const map=new gl.Map({container,style:style(),center:[-96.2,38.4],zoom:3.85,minZoom:2.6,maxZoom:19.5,maxPitch:0,dragRotate:false,pitchWithRotate:false,
    renderWorldCopies:false,attributionControl:{compact:true,customAttribution:'© OpenStreetMap contributors · OpenFreeMap'},fadeDuration:120});
  map.touchZoomRotate.disableRotation();
  if (onIdle) map.on('idle',onIdle);
  map.addControl(new gl.NavigationControl({showCompass:false}),'bottom-right');
  map.getCanvas().style.cursor='crosshair';
  const pins={};
  for (const [which,svg] of [['start',START],['target',TARGET]]) {
    const node=document.createElement('div');
    node.className=`pin pin-${which}`;node.innerHTML=svg;
    node.setAttribute('aria-label',which==='start'?'Start pin':route?'Finish pin':'Target pin');
    const marker=new gl.Marker({element:node,anchor:'bottom',draggable:true});
    marker.on('dragend',()=>{const p=marker.getLngLat();onMove(which,p.lat,p.lng);});
    node.addEventListener('click',event=>event.stopPropagation());
    pins[which]={marker,on:false};
  }
  let drawn=false,line=[];
  const data=()=>({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:line}});
  map.on('load',()=>{
    map.addSource('line',{type:'geojson',data:data()});
    if (route) map.addLayer({id:'outline',type:'line',source:'line',paint:{'line-color':'#11171a','line-width':7}});
    map.addLayer({id:'line',type:'line',source:'line',paint:{'line-color':'#76ff03',...route?{'line-width':4}:{'line-width':2.5,'line-dasharray':[2,2]}}});
    drawn=true;
  });
  map.on('click',event=>{
    if (map.getZoom()<CLOSE) {onNear();map.flyTo({center:event.lngLat,zoom:Math.max(CLOSE+2,map.getZoom()+3),speed:1.8});return;}
    onPick(event.lngLat.lat,event.lngLat.lng);
  });
  return {
    survey(a,b) {
      if (!drawn || map.getZoom()<CLOSE) return null;
      const p=map.project([a.lon,a.lat]),q=map.project([b.lon,b.lat]);
      if ([p,q].some(v=>v.x<0 || v.y<0 || v.x>container.clientWidth || v.y>container.clientHeight)) return null;
      return mapLie(t=>map.queryRenderedFeatures([p.x+(q.x-p.x)*t,p.y+(q.y-p.y)*t]));
    },
    put(which,p) {
      const pin=pins[which];
      if (!p) {if (pin.on) pin.marker.remove();pin.on=false;return;}
      pin.marker.setLngLat([p.lon,p.lat]);
      if (!pin.on) {pin.marker.addTo(map);pin.on=true;}
    },
    link(a,b,path) {
      line=route?path ?? []:a && b?[[a.lon,a.lat],[b.lon,b.lat]]:[];
      if (drawn) map.getSource('line').setData(data());
    },
    fly(p,zoom) {map.flyTo({center:[p.lon,p.lat],zoom,speed:1.7,curve:1.4});},
    centre() {const c=map.getCenter();return {lat:c.lat,lon:c.lng,zoom:map.getZoom()};},
    /** Where a spot is on the map, in its own pixels. */
    project(p) {const q=map.project([p.lon,p.lat]);return [q.x,q.y];},
    resize:()=>map.resize(),
  };
}
