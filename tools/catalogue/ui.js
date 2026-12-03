// The catalogue page: shelves of thumbnails, and one piece at a time in 3D with its options.
import {entries,defaults} from '../../src/catalogue/index.js';
import {createStage} from './stage.js';
import {SCHEMES} from '../../src/gen/recreation/palette.js';
import {paints} from '../../src/gen/industry/spec.js';

const SET={observed:['From imagery or LiDAR','o'],map:['From the map','m'],region:['Set by region','r'],seeded:['Stable random pick','s'],context:['From surroundings','c'],manual:['Supported, not used yet','n'],fixed:['Fixed today','n']};
// The kits are written in British spelling; the page is American.
const US=[[/([Cc])olour/g,'$1olor'],[/\b([Gg])rey/g,'$1ray'],[/\b([Tt])yre/g,'$1ire'],[/\b([Kk])erb/g,(_,k)=>k==='K'?'Curb':'curb'],[/([Cc])entre(line|d)?\b/g,'$1enter$2'],[/([Ss])torey(s?)\b/g,(_,s,p)=>s+(p?'tories':'tory')],[/([Mm])etre/g,'$1eter'],[/\b([Ss])leepers\b/g,(_,s)=>s==='S'?'Ties':'ties'],[/([Aa])luminium/g,'$1luminum'],[/([Gg])alvanised/g,'$1alvanized'],[/([Aa])rmour/g,'$1rmor'],[/([Pp])lough/g,'$1low']];
const us=t=>US.reduce((v,[a,b])=>v.replace(a,b),String(t ?? ''));
for (const e of entries) {
  const dead=window.DEAD?.[e.id] ?? [];
  Object.assign(e,{name:us(e.name),what:us(e.what),family:us(e.family),evidence:e.evidence?.map(us),fixed:e.fixed?.map(us)});
  e.options=(e.options ?? []).filter(o=>!dead.includes(o.key));
  for (const o of e.options) {o.label=us(o.label);o.note=o.note && us(o.note);for (const c of o.choices ?? []) if (c.label) c.label=us(c.label);}
}
// A colour named in words is shown as a swatch when its paint is known.
const NAMED={...paints,black:'#1d1f21',navy:'#1f3a63',cream:'#e3dcc5',cedar:'#8f6d4f',weathered:'#857a6d',galvanized:'#a9adb0',painted:'#7d8a7a','acrylic-grey':'#80837f','acrylic-blue':'#3d62a0',cooldeck:'#c2b59c',concrete:'#a9a59b',brick:'#8b5443'};
const cap=t=>String(t).replace(/^./,c=>c.toUpperCase()).replace(/-/g,' ');
for (const e of entries) for (const o of e.options) {
  if (o.type==='range' && o.step===1 && o.min>=0 && o.max<SCHEMES.length && /paint|livery|color scheme|palette|colors?/i.test(o.label)) {
    o.type='color';
    o.choices=Array.from({length:o.max-o.min+1},(_,i)=>({value:o.min+i,label:`Scheme ${o.min+i+1}`,hexes:[...new Set(SCHEMES[o.min+i])].slice(0,4)}));
  }
  if (!o.choices?.length) continue;
  if (o.type==='choice' && /color|paint|livery|finish|stone|band/i.test(o.label) && o.choices.every(c=>NAMED[c.value] || /#[\da-f]{6}/i.test(c.label ?? ''))) {
    o.type='color';
    for (const c of o.choices) c.hexes??=[NAMED[c.value] ?? c.label.match(/#[\da-f]{6}/i)[0]];
  }
  for (const c of o.choices) c.label=cap(c.label ?? c.value).replace(/ #[\da-f]{6}$/i,'');
}
const isPlace=o=>o.key==='yaw' && /^(context|map|seeded)$/.test(o.set),group=o=>isPlace(o)?2:o.set==='manual' || o.set==='fixed'?1:0;
const real=e=>e.options.filter(o=>group(o)===0).length;
const thumbs=window.THUMBS ?? {},$=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);for (const [k,v] of Object.entries(props)) if (k.includes('-')) e.setAttribute(k,v);e.append(...kids.filter(k=>k!=null));return e;};
const root=document.getElementById('kit');
const families=[...new Set(entries.map(e=>e.family))].sort((a,b)=>count(b,true)-count(a,true) || a.localeCompare(b));
function count(f,fresh) {return entries.filter(e=>e.family===f && (!fresh || e.isNew)).length;}
const state={q:'',family:'',fresh:false,at:null};

const search=$('input',{type:'search',placeholder:'Search pieces or traits','aria-label':'Search pieces or traits'});
const shelf=$('select',{'aria-label':'Shelf'},$('option',{value:'',textContent:'All shelves'}),...families.map(f=>$('option',{value:f,textContent:`${f} (${count(f)})`})));
const fresh=$('label',{className:'chk'},$('input',{type:'checkbox'}),'New only');
const tally=$('div',{className:'tally'}),grid=$('div',{className:'shelves'}),list=$('section',{className:'list'},$('div',{className:'bar'},search,shelf,fresh),tally,grid);
const detail=$('section',{className:'detail',hidden:true});
root.append(list,detail);
search.oninput=()=>{state.q=search.value.trim().toLowerCase();draw();};
shelf.onchange=()=>{state.family=shelf.value;draw();};
fresh.firstChild.onchange=e=>{state.fresh=e.target.checked;draw();};

const text=e=>`${e.name} ${e.id} ${e.family} ${e.what ?? ''} ${(e.kinds ?? []).join(' ')} ${(e.options ?? []).map(o=>o.label).join(' ')}`.toLowerCase();
const shown=()=>entries.filter(e=>(!state.family || e.family===state.family) && (!state.fresh || e.isNew) && state.q.split(/\s+/).every(w=>!w || text(e).includes(w)));
function draw() {
  const pick=shown();
  tally.textContent=`${pick.length} of ${entries.length} pieces, ${entries.filter(e=>e.isNew).length} new`;
  grid.replaceChildren(...families.filter(f=>pick.some(e=>e.family===f)).map(f=>{
    const own=pick.filter(e=>e.family===f);
    return $('div',{className:'shelf'},$('h3',{},f,$('span',{textContent:` ${own.length}`})),$('div',{className:'grid'},...own.map(e=>{
      const t=thumbs[e.id];
      return $('button',{type:'button',className:'tile',onclick:()=>open(e)},
        t?$('img',{src:t,alt:'',loading:'lazy',width:160,height:120}):$('div',{className:'none',textContent:e.preview?'':'Site-shaped'}),
        $('strong',{textContent:e.name}),$('small',{textContent:real(e)?`${real(e)} game option${real(e)===1?'':'s'}`:e.options.length?'Manual options':'No options'}),e.isNew?$('em',{textContent:'New'}):null);
    })));
  }));
  if (!pick.length) grid.replaceChildren($('p',{className:'empty',textContent:'Nothing matches. Clear the search or pick another shelf.'}));
}

let stage=null,canvas=null,values={},pending=false,job=0,raf=0,scroll=0;
function open(e) {
  scroll=list.querySelector('.shelves').scrollTop;
  state.at=e;values=defaults(e);
  list.hidden=true;detail.hidden=false;
  const pick=shown(),i=pick.indexOf(e),go=d=>open(pick[(i+d+pick.length)%pick.length]);
  canvas??=$('canvas',{'aria-label':'3D view, drag to turn'});
  const note=$('div',{className:'note'}),panel=$('div',{className:'panel'}),view=$('div',{className:'view'},e.preview?canvas:$('p',{className:'empty',textContent:'This piece takes its whole shape from each site, so there is no single model to show.'}),note);
  detail.replaceChildren(
    $('div',{className:'head'},$('button',{type:'button',textContent:'← All pieces',onclick:back}),$('div',{className:'steps'},$('button',{type:'button',textContent:'Previous',onclick:()=>go(-1)}),$('button',{type:'button',textContent:'Next',onclick:()=>go(1)}))),
    $('div',{className:'title'},$('h2',{textContent:e.name}),$('span',{className:'fam',textContent:e.family}),e.isNew?$('em',{textContent:'New'}):null),
    $('p',{className:'what',textContent:e.what ?? ''}),
    $('div',{className:'split'},view,panel));
  const opts=e.options ?? [];
  panel.append($('div',{className:'ph'},$('h3',{textContent:opts.length?'What can change':'Nothing varies'}),opts.length && e.preview?$('button',{type:'button',textContent:'Reset',onclick:()=>open(e)}):null));
  ['The game varies these','Supported, not used by the game yet','Placement'].forEach((title,k)=>{
    const own=opts.filter(o=>group(o)===k);
    if (!own.length) return;
    panel.append($('h4',{className:'grp',textContent:title}),...own.map(o=>control(o,()=>queue(e,note,false))));
  });
  const facts=(h,rows)=>rows?.length?$('div',{className:'facts'},$('h4',{textContent:h}),$('ul',{},...rows.map(r=>$('li',{textContent:r})))):null;
  for (const f of [facts('Fixed today',e.fixed),facts('What decides it in the game',e.evidence),facts('Source',e.source),facts('Kinds',e.kinds?.length?[e.kinds.join(', ')]:null)]) if (f) panel.append(f);
  if (e.preview) queue(e,note,true);
  else cancelAnimationFrame(raf);
}
function back() {
  cancelAnimationFrame(raf);job++;
  detail.hidden=true;list.hidden=false;state.at=null;
  list.querySelector('.shelves').scrollTop=scroll;
}
function control(o,changed) {
  const tag=SET[o.set],id=`o-${o.key}`,head=$('div',{className:'ol'},$('label',{htmlFor:id,textContent:o.label}),tag && group(o)!==1?$('span',{className:`set ${tag[1]}`,textContent:tag[0]}):null);
  const set=v=>{values[o.key]=v;changed();};
  let body;
  if (o.type==='range') {
    const fmt=v=>`${Math.round(v*1000)/1000}${o.unit?` ${o.unit}`:''}`,out=$('output',{textContent:fmt(o.default)}),r=$('input',{id,type:'range',min:o.min,max:o.max,step:o.step ?? 'any',value:o.default});
    r.value=o.default;
    r.oninput=()=>{out.textContent=fmt(Number(r.value));set(Number(r.value));};
    body=$('div',{className:'range'},r,out);
  } else if (o.type==='color') {
    const choices=o.choices?.length?o.choices:[{value:o.default,label:'Default'}],name=$('span',{className:'cn'}),isHex=v=>/^#[0-9a-f]{3,8}$/i.test(String(v));
    const label=v=>{const c=choices.find(c=>String(c.value)===String(v));name.textContent=c?.label ?? String(v);};
    body=$('div',{className:'sw',role:'group','aria-label':o.label},...choices.map(c=>{
      const hexes=c.hexes ?? (c.hex?[c.hex]:isHex(c.value)?[c.value]:isHex(c.color)?[c.color]:[]),b=$('button',{type:'button',title:c.label ?? String(c.value),'aria-label':c.label ?? String(c.value),className:String(c.value)===String(o.default)?'on':''});
      b.style.background=hexes.length>1?`linear-gradient(90deg,${hexes.map((h,i)=>`${h} ${i/hexes.length*100}% ${(i+1)/hexes.length*100}%`).join(',')})`:hexes[0] ?? 'transparent';
      if (!hexes.length) {b.classList.add('word');b.textContent=c.label ?? String(c.value);}
      b.onclick=()=>{for (const x of body.querySelectorAll('button')) x.classList.remove('on');b.classList.add('on');label(c.value);set(c.value);};
      return b;
    }),name);
    label(o.default);
  } else if (o.type==='toggle') {
    const c=$('input',{id,type:'checkbox'});c.checked=Boolean(o.default);c.onchange=()=>set(c.checked);
    body=$('label',{className:'chk'},c,'On');
  } else {
    const s=$('select',{id},...(o.choices ?? []).map(c=>$('option',{textContent:c.label ?? String(c.value)})));
    s.selectedIndex=Math.max(0,(o.choices ?? []).findIndex(c=>c.value===o.default));
    s.onchange=()=>set(o.choices[s.selectedIndex].value);
    body=s;
  }
  return $('div',{className:'opt'},head,body,o.note?$('small',{textContent:o.note}):null);
}
function queue(e,note,fit) {
  if (pending) {pending=fit || pending;return;}
  pending=fit || 'keep';
  requestAnimationFrame(async()=>{
    const f=pending===true;pending=false;
    const mine=++job;
    try {
      if (!stage) {stage=createStage(canvas);stage.orbit();}
      const made=await stage.show(e.preview(values));
      if (mine!==job) return;
      size();
      if (f || grew(made.box)) stage.frame();
      note.textContent=`${made.triangles.toLocaleString()} triangles${made.pieces>1?`, ${made.pieces} parts`:''}. Drag to turn, scroll to zoom.`;
      loop();
    } catch (error) {console.error(error);note.textContent='This view failed to load: '+error.message;}
  });
}
let held=0;
function grew(box) {const s=box.max.distanceTo(box.min),big=s>held*1.25 || s<held*.6;held=s;return big;}
function size() {const r=canvas.getBoundingClientRect();if (r.width) stage.resize(Math.round(r.width),Math.round(r.height));}
function loop() {
  cancelAnimationFrame(raf);
  const controls=stage.controls;
  const tick=t=>{raf=requestAnimationFrame(tick);controls?.update();stage.render(t/1000);};
  raf=requestAnimationFrame(tick);
}
addEventListener('resize',()=>{if (stage && state.at) size();});
draw();

// Used by build.mjs to bake thumbnails and to audit every option.
window.catalogue={entries,defaults,createStage,open:id=>open(entries.find(e=>e.id===id))};
