// What has been wrecked while playing: a small tab in the upper left that opens to the whole list, by kind, with how many and what
// they cost, under the time played, the throws and how far they went in all. Counted once per thing, when the projectile breaks it;
// kept for the whole visit (every place, every reload of this tab), in this window only.
import {say} from '../../game/nav/geo.js';

const KEY='rebelsmith-sandbox-tally-2',OPEN='rebelsmith-sandbox-tally-open';
/** Every line, always shown, in sections: [section, [[id, label], ...]]. */
export const SECTIONS=[
  ['Buildings',[['houses','Houses'],['buildings','Buildings'],['sheds','Garages & sheds'],['porches','Porches & decks'],['towers','Water towers']]],
  ['Vehicles',[['cars','Cars'],['trucks','Trucks & boats'],['aircraft','Aircraft']]],
  ['Nature',[['trees','Trees'],['plants','Shrubs & plants']]],
  ['Street',[['lights','Light posts'],['poles','Utility poles'],['signals','Traffic signals'],['signs','Signs'],['hydrants','Hydrants'],['mailboxes','Mailboxes'],['boxes','Utility boxes'],['fences','Fences & walls'],['furniture','Street furniture']]],
  ['Yards & parks',[['play','Playgrounds & courts'],['yard','Yard things']]],
];
export const KINDS=SECTIONS.flatMap(([,rows])=>rows);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/** What a broken thing counts as, and what it cost, about (replacement, not market value): [line, dollars], or null for what is
 *  not worth a line (field stones). Every other thing has a line of its own. Pure. */
export function priced(e) {
  const k=String(e.kind ?? '');
  if (e.type==='loose') return null;
  if (e.type==='car') return ['cars',28000];
  if (e.type==='building') {
    const b=e.b ?? {},area=Math.max(10,b.area ?? 100),floors=Math.max(1,b.floors ?? 1),kind=`${k} ${b.kind ?? ''}`;
    if (/tank|tower/i.test(kind)) return ['towers',1500000];
    if (area<45 || /garage|shed|carport/i.test(kind)) return ['sheds',Math.round(clamp(area*650,6000,60000))];
    const house=area<450 && floors<=3 && !/apartment|commercial|industrial|retail|office/i.test(kind);
    return house?['houses',Math.round(area*floors*1700)]:['buildings',Math.round(area*floors*2400)];
  }
  if (e.type==='part' || /porch|deck|canopy|steps|awning|pergola/i.test(k)) return ['porches',8000];
  if (e.type==='tree') return ['trees',Math.round(clamp(150*(e.tall ?? 8),500,8000))];
  if (e.type==='plant') return ['plants',45];
  if (e.type==='fence' || /fence|gate|guard|rail(?!road|car)|wall|hedge|bollard/i.test(k)) return ['fences',450];
  if (/^(lamp|light)|lightPole|courtLight|\.lamp/i.test(k)) return ['lights',4500];
  if (/^pylon/i.test(k)) return ['poles',60000];
  if (/^pole|utility\.pole/i.test(k)) return ['poles',7000];
  if (/^signal/i.test(k)) return ['signals',/mast/i.test(k)?40000:15000];
  if (/hydrant/i.test(k)) return ['hydrants',4000];
  if (/mailbox/i.test(k)) return ['mailboxes',180];
  if (/sign/i.test(k)) return ['signs',400];
  if (/cabinet|transformer|meter|utility\.|condenser|acUnit|hvac/i.test(k)) return ['boxes',3500];
  if (/airliner/i.test(k)) return ['aircraft',90000000];
  if (/businessJet|twin|highWing|lowWing/i.test(k)) return ['aircraft',/businessJet/.test(k)?12000000:350000];
  if (/boat|^industry\.|tractor|motorhome|wagon|planter|trailer|truck|van|bus/i.test(k)) return ['trucks',60000];
  if (/^play\.|^rec|swing|slide|climb|goal|hoop|net|court|bleacher/i.test(k)) return ['play',4000];
  if (/^yard\.|^res|grill|trampoline|shed|pool|patio|garden|planter/i.test(k)) return ['yard',800];
  return ['furniture',900];
}
/** Dollars as a player reads them: $840, $12.4K, $1.24M, $3.10B. Pure. */
export function dollars(v) {
  const fix=(n,u)=>`$${n<10?n.toFixed(2):n<100?n.toFixed(1):Math.round(n)}${u}`;
  return v<1e3?`$${Math.round(v)}`:v<1e6?fix(v/1e3,'K'):v<1e9?fix(v/1e6,'M'):fix(v/1e9,'B');
}
/** Seconds as h:mm:ss or m:ss. Pure. */
export function clock(s) {
  const h=Math.floor(s/3600),m=Math.floor(s/60)%60,ss=String(Math.floor(s)%60).padStart(2,'0');
  return h?`${h}:${String(m).padStart(2,'0')}:${ss}`:`${m}:${ss}`;
}

export function createTally() {
  const read=()=>{try {return JSON.parse(sessionStorage.getItem(KEY) ?? 'null');} catch {return null;}};
  const t=Object.assign({time:0,value:0,throws:0,metres:0,counts:{},costs:{}},read() ?? {});
  let open=false,dirty=true,saved=0;
  try {open=localStorage.getItem(OPEN)==='1';} catch {/* private window */}

  const el=(tag,cls,text='')=>{const e=document.createElement(tag);if (cls) e.className=cls;if (text) e.textContent=text;return e;};
  const root=el('aside','tally'),tab=el('button','tally-tab'),total=el('b','tally-total');
  tab.type='button';tab.setAttribute('aria-expanded','false');tab.title='What has been wrecked';
  tab.append(el('span','tally-name','Wreckage'),total,el('i','tally-chev'));
  const body=el('div','tally-body'),time=el('b'),throws=el('b'),far=el('b');
  const fact=(label,value)=>{const d=el('div','tally-fact');d.append(el('small','',label),value);return d;};
  const facts=el('div','tally-facts');
  facts.append(fact('Played',time),fact('Throws',throws),fact('Distance',far));
  const list=el('div','tally-list'),rows=new Map();
  for (const [section,lines] of SECTIONS) {
    list.append(el('h3','tally-section',section));
    for (const [id,label] of lines) {
      const row=el('div','tally-row'),n=el('b','tally-n'),cost=el('span','tally-cost');
      row.append(el('span','tally-label',label),n,cost);
      list.append(row);
      rows.set(id,{row,n,cost,last:-1});
    }
  }
  body.append(facts,list);
  root.append(tab,body);root.hidden=true;
  document.body.append(root);
  function draw() {
    dirty=false;
    total.textContent=dollars(t.value);
    time.textContent=clock(t.time);throws.textContent=String(t.throws);far.textContent=t.metres<1?'0 ft':say(t.metres,'imperial');
    for (const [id,r] of rows) {
      const n=t.counts[id] ?? 0;
      if (r.last===n) continue;
      r.n.textContent=String(n);r.cost.textContent=n?dollars(t.costs[id] ?? 0):'—';
      r.row.classList.toggle('none',!n);
      if (r.last>=0 && n>r.last) {r.row.classList.remove('up');void r.row.offsetWidth;r.row.classList.add('up');}
      r.last=n;
    }
  }
  function set(v) {
    open=v;root.classList.toggle('open',v);tab.setAttribute('aria-expanded',String(v));
    try {localStorage.setItem(OPEN,v?'1':'0');} catch {/* private window */}
  }
  tab.addEventListener('click',()=>set(!open));
  set(open);draw();
  const save=()=>{try {sessionStorage.setItem(KEY,JSON.stringify(t));} catch {/* private window */}};
  return {
    show(on) {root.hidden=!on;},
    /** A thing broken. */
    add(e) {
      const p=priced(e);
      if (!p) return;
      t.counts[p[0]]=(t.counts[p[0]] ?? 0)+1;t.costs[p[0]]=(t.costs[p[0]] ?? 0)+p[1];t.value+=p[1];dirty=true;
      total.classList.remove('up');void total.offsetWidth;total.classList.add('up');
    },
    /** A throw taken. */
    threw() {t.throws++;dirty=true;},
    /** How far one went, metres, from where it left the hand to where it lay. */
    went(m) {if (Number.isFinite(m)) {t.metres+=m;dirty=true;}},
    /** Seconds of play, only while it is being played. */
    tick(dt) {t.time+=dt;if (Math.floor(t.time)!==Math.floor(t.time-dt)) dirty=true;const now=performance.now();if (dirty) draw();if (now-saved>2000) {saved=now;save();}},
    toggle:()=>set(!open),
    get state() {return {...t,counts:{...t.counts},costs:{...t.costs}};},
  };
}
