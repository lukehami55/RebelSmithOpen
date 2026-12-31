// Disc golf's setup: a course on the map, and how many of its holes. A click on a tee plays that hole alone.
import {el} from '../dom.js';
import {createChoice} from '../cards.js';
import {generate,hole} from './course.js';

const COUNTS=[1,3,9,18],picture=n=>`setup/holes-${COUNTS.findLast(c=>c<=n)}`;
const cards=list=>list.map(n=>({id:n,name:String(n),picture:picture(n)}));

export function coursePicker() {
  const choice=createChoice({label:'Holes',options:cards(COUNTS),chosen:9,onPick(n) {wished=n;if (course) choose(course.holes.slice(0,n));}});
  let map,say,place,change=()=>{},catalog=[],pending=null,busy=false,course=null,selected=[],wished=9;
  function choose(round) {
    selected=round;
    map.layout(round,h=>choose([h]));
    change();
  }
  function clear() {
    pending?.abort();pending=course=null;busy=false;selected=[];
    if (!map) return;
    map.layout([]);map.put('start',null);place('');change();
  }
  async function pick(site) {
    clear();
    const request=pending=new AbortController();
    say('');place(site.name || 'New course');map.put('start',site);busy=true;change();
    try {
      const found=site.routes?.length?{name:site.name,holes:site.routes.map(hole),mapped:true}:await generate(site,request.signal);
      if (request.signal.aborted) return;
      course=found;busy=false;
      place(course.name);map.put('start',null);
      const count=course.holes.length,list=[...new Set([...COUNTS.filter(n=>n<=count),count])],n=list.includes(wished)?wished:Math.min(9,count);
      choice.set(cards(list),list.includes(n)?n:count);
      choose(course.holes.slice(0,choice.value));
    } catch (error) {
      if (request.signal.aborted) return;
      busy=false;place('');change();
      say(error.message?.startsWith('No open')?error.message:'Survey unavailable. Try again or choose a green dot.',true);
      map.fly(site,15);
    }
  }
  return {
    rows:[el('h2',{textContent:'Holes'}),choice.node],pick,clear,
    get ready() {return Boolean(course && selected.length);},
    get busy() {return busy;},
    async init(ui) {
      ({map,say,place,change}=ui);
      try {
        const r=await fetch(import.meta.env.BASE_URL+'disc-courses.json');
        if (!r.ok) throw new Error(`Course list ${r.status}`);
        catalog=await r.json();
        map.courses(catalog,pick);
      } catch (error) {console.warn(error);if (!pending) say('Course list unavailable. Click open land to generate a layout.',true);}
    },
    search(text) {
      const terms=text.toLowerCase().split(/\s+/);
      return catalog.filter(c=>terms.every(t=>(c.name+' '+c.region).toLowerCase().includes(t))).slice(0,8)
        .map(c=>({...c,title:c.name,detail:c.region+' · '+(c.routes.length?c.routes.length+' mapped holes':'Generated layout')}));
    },
    start(go) {if (course && selected.length) go({...course,holes:selected});},
  };
}
