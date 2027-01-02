// The setup map: two pins, where the player starts and what they aim at.
import 'maplibre-gl/dist/maplibre-gl.css';
import {withinLower48} from '../data/lower48.js';
import {mapLibre,style,mapLimits} from '../ui/map.js';
import {STATE_NAMES} from './state-names.js';

const CLOSE=13; // closer than this a click means a spot, not a region
const START='<svg viewBox="0 0 44 56" width="44" height="56" aria-hidden="true"><path d="M22 55 10 37H4L13 3h27L31 37h-5z" fill="#0b0c0e" stroke="#8bf718" stroke-width="2.5"/><circle cx="22" cy="20" r="7" fill="#8bf718"/></svg>';
const TARGET='<svg viewBox="0 0 44 56" width="44" height="56" aria-hidden="true"><path d="M22 55 10 37H4L13 3h27L31 37h-5z" fill="#0b0c0e" stroke="#ff5a4f" stroke-width="2.5"/><circle cx="22" cy="20" r="11" fill="#fff"/><circle cx="22" cy="20" r="7.5" fill="#d3202a"/><circle cx="22" cy="20" r="3.4" fill="#fff"/></svg>';

// A horned head, and the four ways it can be moved.
const FOE='<svg viewBox="0 0 64 78" width="64" height="78" aria-hidden="true"><path d="M32 77 19 58H7L16 4h45L52 58H45z" fill="#0b0c0e" stroke="#ff5a4f" stroke-width="3"/><path d="M19 13c0 9 3 13 8 15 3-2 11-2 14 0 5-2 9-6 10-15 5 10 2 18-5 22 0 9-4 16-12 19-8-3-12-10-12-19-6-4-8-12-3-22z" fill="#ff5a4f"/><path d="m25 35 7 4-1 3c-3 0-5-2-6-7zm18 0-7 4 1 3c3 0 5-2 6-7z" fill="#0b0c0e"/></svg>';

/** {container, panel: what stands over it, onPick(lat,lon) a spot was clicked, onMove(which,lat,lon) a pin was dragged, onDrag the same while it
 *  is, foe: the second pin is where the monster starts} */
export async function createSetupMap({container,panel=null,onPick,onMove,onDrag,route=false,foe=false}) {
  const gl=await mapLibre(),look=style();
  look.sources.outside.tolerance=.05; // at .2 a dark wedge lies over south Texas when the whole country is seen
  // The map tiles name the states from zoom 3 on. In a small window the whole country is seen from farther away.
  look.sources.states={type:'geojson',data:{type:'FeatureCollection',features:STATE_NAMES.map(([name,...coordinates])=>({type:'Feature',properties:{name},geometry:{type:'Point',coordinates}}))}};
  const near=look.layers.findIndex(l=>l.id==='stateName'),{'source-layer':_layer,filter:_filter,...far}=look.layers[near];
  look.layers.splice(near,0,{...far,id:'stateFar',source:'states',minzoom:0,maxzoom:far.minzoom});
  const map=new gl.Map({container,style:look,...mapLimits,maxBounds:[[-175,-5],[-10,66]],minZoom:2.6,maxZoom:19.5,maxPitch:0,dragRotate:false,pitchWithRotate:false,
    renderWorldCopies:false,attributionControl:false,fadeDuration:120});
  /** The panel and the dark before it cover a side: what is flown to stands in the middle of the rest. */
  function clear() {
    const b=container.getBoundingClientRect(),p=panel?.getBoundingClientRect();
    if (!p || !b.width) return;
    const beside=p.left>b.left+b.width*.3;
    map.setPadding({top:0,left:0,right:beside?Math.max(0,b.right-p.left+p.width*.14):0,bottom:beside?0:Math.max(0,b.bottom-p.top)}); // (after Play the panel goes out at the side)
  }
  clear();
  map.fitBounds([[-125.2,24],[-66.4,49.8]],{animate:false,padding:18});
  map.on('resize',clear);
  map.addControl(new gl.AttributionControl({compact:false}),'bottom-left');
  map.touchZoomRotate.disableRotation();
  // The pointer is the pin the next click drops; farther out, where a click only goes closer, a glass.
  let aimed='start',label=null;
  function point() {
    const k=Math.min(124/56,Math.max(.8,container.clientHeight/810*46/44)),image=(aimed==='target'?TARGET:START)
      .replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ').replace('width="44" height="56"',`width="${Math.round(44*k)}" height="${Math.round(56*k)}"`);
    map.getCanvas().style.cursor=map.getZoom()<CLOSE?'zoom-in':`url("data:image/svg+xml,${encodeURIComponent(image)}") ${Math.round(22*k)} ${Math.round(55*k)}, crosshair`;
  }
  map.on('zoomend',point);map.on('resize',point);point();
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
      'circle-color':['case',['get','mapped'],'#8bf718','#ffbf47'],'circle-stroke-color':'#101318','circle-stroke-width':1.3,
    }});
    map.addSource('layout',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
    map.addLayer({id:'layout',type:'line',source:'layout',paint:{'line-width':3,'line-color':'#8bf718'}});
  }
  for (const [which,svg] of [['start',START],['target',foe?FOE:TARGET]]) {
    const node=document.createElement('div');
    node.className=`pin pin-${which}${foe && which==='target'?' pin-foe':''}`;node.innerHTML=svg;
    node.setAttribute('aria-label',which==='start'?foe?'Building to protect':'Start pin':foe?'Where the monster starts':route?'Finish pin':'Target pin');
    const marker=new gl.Marker({element:node,anchor:'bottom',draggable:true});
    if (onDrag) marker.on('drag',()=>{const p=marker.getLngLat();onDrag(which,p.lat,p.lng);});
    marker.on('dragend',()=>{const p=marker.getLngLat();onMove(which,p.lat,p.lng);});
    node.addEventListener('click',event=>event.stopPropagation());
    pins[which]={marker,on:false};
  }
  let drawn=false,line=[],area=[];
  const shape=()=>({type:'Feature',properties:{},geometry:{type:'MultiPolygon',coordinates:area}});
  const data=()=>({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:line}});
  map.on('load',()=>{
    map.addSource('area',{type:'geojson',data:shape()});
    map.addLayer({id:'area',type:'fill',source:'area',paint:{'fill-color':'#8bf718','fill-opacity':.42}});
    map.addLayer({id:'area-edge',type:'line',source:'area',paint:{'line-color':'#8bf718','line-width':3}});
    map.addSource('line',{type:'geojson',data:data()});
    if (route) map.addLayer({id:'outline',type:'line',source:'line',paint:{'line-color':'#11171a','line-width':7}});
    map.addLayer({id:'line',type:'line',source:'line',paint:{'line-color':'#8bf718',...route?{'line-width':4}:{'line-width':2.5,'line-dasharray':[2,2]}}});
    drawn=true;
    drawCourses();
  });
  map.on('click',event=>{
    if (pickCourse && map.getLayer('courses')) {
      const f=map.queryRenderedFeatures(event.point,{layers:['courses']})[0];
      if (f) {pickCourse(courses[f.properties.index]);return;}
    }
    if (!withinLower48(event.lngLat.lat,event.lngLat.lng)) {onPick(event.lngLat.lat,event.lngLat.lng);return;}
    if (map.getZoom()<CLOSE) {map.flyTo({center:event.lngLat,zoom:Math.max(CLOSE+2,map.getZoom()+3),speed:1.8});return;}
    onPick(event.lngLat.lat,event.lngLat.lng);
  });
  return {
    courses(list,onSelect) {courses=list;pickCourse=onSelect;drawCourses();},
    /** onTee(hole): its number was clicked. */
    layout(holes,onTee=null) {
      for (const marker of layoutPins.splice(0)) marker.remove();
      const bounds=new gl.LngLatBounds();
      const features=holes.map(h=>{
        for (const p of h.path) bounds.extend(p);
        for (const [pos,label] of [[h.path[0],String(h.number)],[h.path.at(-1),'']]) {
          const element=document.createElement('span');
          element.className=label?'tee-pin':'basket-pin';element.textContent=label;
          element.onclick=event=>{event.stopPropagation();if (label) onTee?.(h);};
          layoutPins.push(new gl.Marker({element}).setLngLat(pos).addTo(map));
        }
        return {type:'Feature',properties:{},geometry:{type:'LineString',coordinates:h.path}};
      });
      const update=()=>map.getSource('layout')?.setData({type:'FeatureCollection',features});
      if (drawn) update();else map.once('load',update);
      if (holes.length) map.fitBounds(bounds,{padding:{top:110,left:50,right:30,bottom:110},maxZoom:17.8,duration:750});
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
    /** What is meant by the pin, drawn as it stands: rings of [lon,lat], or none. */
    area(rings=[]) {area=rings.map(r=>[[...r,r[0]]]);if (drawn) map.getSource('area').setData(shape());},
    /** All of these in what the panel leaves free, and the pins that stand on them. */
    frame(points) {
      const bounds=new gl.LngLatBounds(),u=container.clientHeight/810;
      for (const p of points) bounds.extend(p);
      map.fitBounds(bounds,{padding:{top:u*150,left:u*60,right:u*60,bottom:u*115},maxZoom:16.4,duration:900});
    },
    fly(p,zoom,jump=false) {if (jump) map.jumpTo({center:[p.lon,p.lat],zoom});else map.flyTo({center:[p.lon,p.lat],zoom,speed:1.7,curve:1.4});},
    zoom(by) {map.zoomTo(map.getZoom()+by,{duration:300});},
    /** The pin the next click sets. */
    aim(which) {if (which!==aimed) {aimed=which;point();}},
    /** Something to read beside a pin. */
    tag(node,p) {
      const u=container.clientHeight/810;
      label ??= new gl.Marker({element:node,anchor:'left',offset:[u*36,u*-34]});
      label.setLngLat([p.lon,p.lat]).addTo(map);
    },
    centre() {const c=map.getCenter();return {lat:c.lat,lon:c.lng,zoom:map.getZoom()};},
    /** Where a spot is on the map, in its own pixels. */
    project(p) {const q=map.project([p.lon,p.lat]);return [q.x,q.y];},
    resize:()=>map.resize(),
  };
}
