import {examples} from './kits.js';
import {createViewer} from './scene.js';

const by=id=>document.getElementById(id),pick=new URL(location.href).searchParams.get('kit');
const make=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e;};
const settings={},hidden=new Set();let key=Object.hasOwn(examples,pick)?pick:'buildings',viewer,frame=0;
const failed=message=>{by('failure').textContent=message;by('failure').hidden=false;};
try{viewer=createViewer(by('viewport'),failed);}catch{failed('This preview needs WebGL 2. You can still browse the kits and see their generated piece counts.');}
const defs=k=>Object.fromEntries(Object.entries(examples[k].inputs).map(([id,d])=>[id,d.value]));
const label=k=>k.replace(/^[^:.]+[.:]/,'').replace(/([a-z])([A-Z])/g,'$1 $2').replaceAll('.',' / ');
const countOnly=data=>{
 const counts=new Map(),add=(k,n=1)=>counts.set(k,(counts.get(k)??0)+n);
 for(const p of data.packets?.meshes??[])add(p.material);
 for(const p of data.packets?.instances??[])add(p.kind,p.count);
 for(const p of data.objects??[])add(p.kind);
 for(const p of [...(data.surfaces??[]),...(data.lines??[])])add(p.kind);
 if(data.points?.length)add('lidar.sampled returns',data.points.length);
 for(const [i,p] of (data.planes??[]).entries())if(p.ring.length>2)add('lidar.fitted plane '+(i+1));
 return {counts,missing:new Set()};
};
function render(reframe=false){
 const ex=examples[key];
 try{
 const data=ex.run(settings[key]),{counts,missing}=viewer?viewer.install(data,{reframe}):countOnly(data);
 if(viewer)by('failure').hidden=true;
 by('summary').textContent=[data.details,counts.size+' piece groups',missing.size?missing.size+' without preview geometry':null].filter(Boolean).join(' · ');
 const list=by('pieces'),existing=new Map([...list.children].map(e=>[e.dataset.kind,e]));
 for(const [kind,n] of counts){
  let b=existing.get(kind);
  if(!b){b=make('button');b.type='button';b.dataset.kind=kind;b.title=kind;b.append(make('span',label(kind)),make('span'));b.addEventListener('click',()=>{
    if(hidden.has(kind))hidden.delete(kind);else hidden.add(kind);
    viewer?.visible(kind,!hidden.has(kind));b.setAttribute('aria-pressed',String(!hidden.has(kind)));
  });list.append(b);}
  b.lastChild.textContent=n;b.setAttribute('aria-pressed',String(!hidden.has(kind)));viewer?.visible(kind,!hidden.has(kind));existing.delete(kind);
 }
 for(const b of existing.values())b.remove();
 }catch(error){console.error(error);by('summary').textContent='Preview unavailable';failed('This sample could not be built. Try resetting the kit.');by('pieces').replaceChildren();}
}
function controls(){
 const host=by('controls');host.replaceChildren();
 for(const [id,d] of Object.entries(examples[key].inputs)){
  if(key==='recreation'&&settings[key].type==='Playground'&&['count','finish','fenced','lit'].includes(id))continue;
  const wrap=make('label',undefined,'control'),row=make('span'),name=make('strong',d.label);row.append(name);wrap.append(row);
  let input;
  if(d.options){input=make('select');for(const x of d.options){const option=make('option',x);option.value=x;input.append(option);}input.value=settings[key][id];wrap.append(input);}
  else{
   input=make('input');input.type=typeof d.value==='boolean'?'checkbox':'range';
   if(input.type==='checkbox'){input.checked=settings[key][id];row.append(input);}
   else{Object.assign(input,{min:d.min,max:d.max,step:d.step,value:settings[key][id]});row.append(make('output',input.value));wrap.append(input);}
  }
  input.id='opt-'+id;
  input.addEventListener('input',()=>{
   settings[key][id]=input.type==='checkbox'?input.checked:input.type==='range'?input.valueAsNumber:input.value;
   if(input.type==='range')row.querySelector('output').textContent=input.value;
   if(key==='recreation'&&id==='type'){controls();by('opt-type').focus();}
   cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>render(true));
  });host.append(wrap);
 }
}
function select(next){
 cancelAnimationFrame(frame);key=next;settings[key]??=defs(key);hidden.clear();by('pieces').replaceChildren();
 const ex=examples[key];by('title').textContent=ex.name;by('stageKind').textContent=ex.scope;
 by('src').href='https://github.com/lukehami55/RebelSmithOpen/blob/main/'+ex.source;
 by('pipeline').replaceChildren(...ex.guide.map((text,i)=>{const e=make('div');e.append(make('strong',['Read','Plan','Assemble'][i]),make('p',text));return e;}));
 for(const button of by('kits').children)button.setAttribute('aria-pressed',String(button.dataset.kit===key));
 const u=new URL(location.href);u.searchParams.set('kit',key);history.replaceState(null,'',u);
 controls();render(true);
}
Object.entries(examples).forEach(([id,ex],i)=>{const b=make('button');b.append(make('span',String(i+1).padStart(2,'0')),document.createTextNode(ex.name));b.dataset.kit=id;b.addEventListener('click',()=>select(id));by('kits').append(b);});
for(const type of ['orbit','top'])by(type).onclick=()=>{viewer?.view(type);for(const key of ['orbit','top'])by(key).setAttribute('aria-pressed',String(key===type));};
by('zoomIn').onclick=()=>viewer?.zoom(.8);by('zoomOut').onclick=()=>viewer?.zoom(1.25);
by('reset').onclick=()=>{settings[key]=defs(key);hidden.clear();controls();render(true);};
by('all').onclick=()=>{hidden.clear();for(const b of by('pieces').children){viewer?.visible(b.dataset.kind,true);b.setAttribute('aria-pressed','true');}};
select(key);
