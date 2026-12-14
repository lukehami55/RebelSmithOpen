import {el} from '../dom.js';
import {feet,generate,hole} from './course.js';

export function coursePicker() {
  const title=el('strong'),info=el('p'),choices=el('div',{className:'disc-options'});
  const panel=el('div',{className:'disc-picker'},title,info,choices);
  let map,say,note,play,catalog=[],pending=null,course=null,selected=[];
  function choose(round) {
    selected=round;
    map.layout(round);
    for (const button of choices.children) button.setAttribute('aria-pressed',String(Number(button.value)===round.length));
    const par=round.reduce((s,h)=>s+h.par,0),length=round.reduce((s,h)=>s+h.length,0);
    say(`Par ${par} · ${feet(length)}`+(round.some(h=>h.estimated)?' · Estimated par':''));
    play.disabled=false;
  }
  function intro() {
    title.textContent='Play the map';
    info.textContent='Green dots have mapped holes. Gold dots use a generated layout. Zoom in and click open land to create your own course.';
    note.textContent='Choose a course or search for a park';
    choices.replaceChildren();
    for (const site of catalog.filter(s=>s.routes.length>=9 && s.name!=='Disc golf course').slice(0,3)) {
      choices.append(el('button',{textContent:site.name,title:site.region,onclick:()=>pick(site)}));
    }
  }
  async function pick(site) {
    pending?.abort();
    const request=pending=new AbortController();
    course=null;selected=[];play.disabled=true;
    map.layout([]);map.put('start',null);choices.replaceChildren();
    title.textContent=site.name || 'Custom course';
    info.textContent=site.region || 'Play anywhere';
    note.textContent='Choose another dot or click open land to change locations';
    say('Checking fairways and tee positions…');
    try {
      const found=site.routes?.length?{name:site.name,holes:site.routes.map(hole),mapped:true}:
        await generate(site,request.signal);
      if (request.signal.aborted) return;
      course=found;
      title.textContent=course.name;
      const count=course.holes.length;
      info.textContent=[site.region,course.mapped?'Mapped holes':'Generated layout',count+' available'].filter(Boolean).join(' · ');
      for (const n of new Set([1,3,9,18,count])) {
        if (n>count) continue;
        choices.append(el('button',{type:'button',value:n,textContent:n===1?'Practice':n+' holes',onclick:()=>choose(course.holes.slice(0,n))}));
      }
      const single=el('select',{'aria-label':'Practice hole'});
      for (const h of course.holes) single.append(el('option',{textContent:'Hole '+h.number,value:h.number}));
      single.onchange=()=>choose([course.holes[single.selectedIndex]]);
      choices.firstChild.onclick=()=>choose([course.holes[single.selectedIndex]]);
      if (count>1) choices.append(single);
      choose(course.holes.slice(0,Math.min(9,count)));
      note.textContent='Numbered tees · Gold baskets';
    } catch (error) {
      if (!request.signal.aborted) {
        say(error.message?.startsWith('No open')?error.message:'Survey unavailable. Try again or choose a green dot.',true);
        map.fly(site,15);
        map.put('start',site);
      }
    }
  }
  return {
    panel,pick,
    clear() {
      pending?.abort();pending=course=null;
      selected=[];
      if (!map) return;
      play.disabled=true;
      map.layout([]);map.put('start',null);intro();
    },
    async init(ui) {
      ({map,say,note,play}=ui);
      intro();
      try {
        const r=await fetch(import.meta.env.BASE_URL+'disc-courses.json');
        if (!r.ok) throw new Error();
        catalog=await r.json();
        map.courses(catalog,pick);
        if (!pending) intro();
      } catch {if (!pending) say('Course list unavailable. Click open land to generate a layout.',true);}
    },
    search(text) {
      const terms=text.toLowerCase().split(/\s+/);
      return catalog.filter(c=>terms.every(t=>(c.name+' '+c.region).toLowerCase().includes(t))).slice(0,8)
        .map(c=>({...c,title:c.name,detail:c.region+' · '+(c.routes.length?c.routes.length+' mapped holes':'Generated layout')}));
    },
    start(go) {if (course && selected.length) go({...course,holes:selected});},
  };
}
