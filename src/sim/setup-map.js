// The setup map: two pins, where the player starts and what they aim at.
import 'maplibre-gl/dist/maplibre-gl.css';
import {withinLower48} from '../data/lower48.js';
import {mapLibre,style,mapLimits} from '../ui/map.js';
import {mapLie} from './lie.js';

const CLOSE=13; // closer than this a click means a spot, not a region
const START='<svg viewBox="0 0 44 56" width="44" height="56" aria-hidden="true"><path d="M22 55 10 37H4L13 3h27L31 37h-5z" fill="#0b0c0e" stroke="#76ff03" stroke-width="2.5"/><circle cx="22" cy="20" r="7" fill="#76ff03"/></svg>';
const TARGET='<svg viewBox="0 0 44 56" width="44" height="56" aria-hidden="true"><path d="M22 55 10 37H4L13 3h27L31 37h-5z" fill="#0b0c0e" stroke="#ff5a4f" stroke-width="2.5"/><circle cx="22" cy="20" r="11" fill="#fff"/><circle cx="22" cy="20" r="7.5" fill="#d3202a"/><circle cx="22" cy="20" r="3.4" fill="#fff"/></svg>';

/** {container, onPick(lat,lon) a spot was clicked, onMove(which,lat,lon) a pin was dragged, onNear() clicked too far out} */
export async function createSetupMap({container,onPick,onMove,onNear,route=false,onIdle}) {
  const gl=await mapLibre();
  const map=new gl.Map({container,style:style(),center:[-96.2,38.4],zoom:3.55,...mapLimits,maxZoom:19.5,maxPitch:0,dragRotate:false,pitchWithRotate:false,
    renderWorldCopies:false,attributionControl:{compact:true,customAttribution:'© OpenStreetMap contributors · OpenFreeMap'},fadeDuration:120});
  map.touchZoomRotate.disableRotation();
  if (onIdle) map.on('idle',onIdle);
  map.addControl(new gl.NavigationControl({showCompass:false}),'bottom-right');
  map.getCanvas().style.cursor='crosshair';
  const pins={};
  let courses=[],pickCourse=null;
  const layoutPins=[];
  function drawCourses() {
    if (!drawn || !pickCourse || !courses.length || map.getSource('courses')) return;
    map.addSource('courses',{type:'geojson',data:{type:'FeatureCollection',features:courses.map((c,index)=>({
      type:'Feature',geometry:{type:'Point',coordinates:[c.lon,c.lat]},properties:{index,mapped:c.routes.length>0},
    }))}});
    map.addLayer({id:'courses',type:'circle',source:'courses',paint:{
      'circle-radius':['interpolate',['linear'],['zoom'],3,3,9,6,15,9],
      'circle-color':['case',['get','mapped'],'#76ff03','#ffbf47'],'circle-stroke-color':'#101318','circle-stroke-width':1.3,
    }});
    map.addSource('layout',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
    map.addLayer({id:'layout',type:'line',source:'layout',paint:{'line-width':3,'line-color':'#76ff03'}});
  }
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
    drawCourses();
  });
  map.on('click',event=>{
    if (pickCourse && map.getLayer('courses')) {
      const f=map.queryRenderedFeatures(event.point,{layers:['courses']})[0];
      if (f) {pickCourse(courses[f.properties.index]);return;}
    }
    if (!withinLower48(event.lngLat.lat,event.lngLat.lng)) {onPick(event.lngLat.lat,event.lngLat.lng);return;}
    if (map.getZoom()<CLOSE) {onNear();map.flyTo({center:event.lngLat,zoom:Math.max(CLOSE+2,map.getZoom()+3),speed:1.8});return;}
    onPick(event.lngLat.lat,event.lngLat.lng);
  });
  return {
    courses(list,onSelect) {courses=list;pickCourse=onSelect;drawCourses();},
    layout(holes) {
      for (const marker of layoutPins.splice(0)) marker.remove();
      const bounds=new gl.LngLatBounds();
      const features=holes.map(h=>{
        for (const p of h.path) bounds.extend(p);
        for (const [pos,label] of [[h.path[0],String(h.number)],[h.path.at(-1),'']]) {
          const element=document.createElement('span');
          element.className=label?'tee-pin':'basket-pin';element.textContent=label;
          layoutPins.push(new gl.Marker({element}).setLngLat(pos).addTo(map));
        }
        return {type:'Feature',properties:{},geometry:{type:'LineString',coordinates:h.path}};
      });
      const update=()=>map.getSource('layout')?.setData({type:'FeatureCollection',features});
      if (drawn) update();else map.once('load',update);
      if (holes.length) map.fitBounds(bounds,{padding:{top:75,left:35,right:35,bottom:40},maxZoom:17.8,duration:750});
    },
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
