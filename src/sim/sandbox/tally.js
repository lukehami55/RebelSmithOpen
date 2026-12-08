// What has been wrecked while playing: a small tab in the upper left that opens to the count by kind, the time played and a rough
// cost of it all. Counted once per thing, when the projectile breaks it; kept for the whole visit (every place, every reload of this
// tab), in this window only.

const KEY='rebelsmith-sandbox-tally',OPEN='rebelsmith-sandbox-tally-open';
/** Kinds in the order they are listed, and what one costs, about, in dollars (replacement, not market value). */
export const KINDS=[
  ['houses','Houses'],['buildings','Buildings'],['towers','Water towers'],['cars','Cars'],['vehicles','Trucks & boats'],['aircraft','Aircraft'],
  ['trees','Trees'],['fences','Fences'],['lights','Light posts'],['poles','Utility poles'],['signals','Traffic signals'],['hydrants','Hydrants'],
  ['signs','Signs'],['play','Playground'],['plants','Shrubs'],['other','Other'],
];
/** Always listed, even at nought; the rest only once one of them has gone. */
const ALWAYS=new Set(['houses','cars','trees']);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/** What a broken thing counts as, and what it cost: [kind, dollars] or null for what is not worth a line (field stones). Pure. */
export function priced(e) {
  const k=String(e.kind ?? '');
  if (e.type==='loose') return null;
  if (e.type==='car') return ['cars',28000];
  if (e.type==='building') {
    const b=e.b ?? {},area=Math.max(10,b.area ?? 100),floors=Math.max(1,b.floors ?? 1);
    if (/tank|tower/i.test(k) || /tank|tower/i.test(b.kind ?? '')) return ['towers',1500000];
    const house=area<450 && floors<=3 && !/apartment|commercial|industrial|retail|office/i.test(b.kind ?? '');
    return house?['houses',Math.round(area*floors*1700)]:['buildings',Math.round(area*floors*2400)];
  }
  if (e.type==='tree') return ['trees',Math.round(clamp(150*(e.tall ?? 8),500,8000))];
  if (e.type==='plant') return ['plants',45];
  if (e.type==='fence' || /fence|gate|rail(?!road)|guard/i.test(k)) return ['fences',450];
  if (/^(lamp|light)|lightPole|courtLight|\.lamp/i.test(k)) return ['lights',4500];
  if (/^pylon/i.test(k)) return ['poles',60000];
  if (/^pole|utility\.pole/i.test(k)) return ['poles',7000];
  if (/^signal/i.test(k)) return ['signals',/mast/i.test(k)?40000:15000];
  if (/hydrant/i.test(k)) return ['hydrants',4000];
  if (/sign/i.test(k)) return ['signs',400];
  if (/airliner/i.test(k)) return ['aircraft',90000000];
  if (/businessJet|twin|highWing|lowWing/i.test(k)) return ['aircraft',/businessJet/.test(k)?12000000:350000];
  if (/boat|^industry\.|tractor|motorhome|wagon|planter|trailer/i.test(k)) return ['vehicles',60000];
  if (/^play\.|swing|slide|climb/i.test(k)) return ['play',4000];
  return ['other',e.type==='part'?6000:600];
}
/** Dollars as a player reads them: $840, $12.4K, $1.24M, $3.1B. Pure. */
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
  const t=Object.assign({time:0,value:0,throws:0,most:0,counts:{}},read() ?? {});
  let open=false,dirty=true,saved=0;
  try {open=localStorage.getItem(OPEN)==='1';} catch {/* private window */}

  const el=(tag,cls,text='')=>{const e=document.createElement(tag);if (cls) e.className=cls;if (text) e.textContent=text;return e;};
  const root=el('aside','tally'),tab=el('button','tally-tab'),total=el('b','tally-total'),chev=el('i','tally-chev');
  tab.type='button';tab.setAttribute('aria-expanded','false');tab.title='What has been wrecked';
  tab.append(el('span','tally-name','Wreckage'),total,chev);
  const body=el('div','tally-body'),time=el('b'),throws=el('b'),most=el('b'),list=el('dl','tally-list');
  const fact=(label,value)=>{const d=el('div','tally-fact');d.append(el('small','',label),value);return d;};
  body.append(el('div','tally-facts'),list);
  body.firstChild.append(fact('Played',time),fact('Throws',throws),fact('Largest',most));
  root.append(tab,body);root.hidden=true;
  document.body.append(root);
  const rows=new Map();
  function draw() {
    dirty=false;
    total.textContent=dollars(t.value);
    time.textContent=clock(t.time);throws.textContent=String(t.throws);most.textContent=t.mostText ?? '—';
    for (const [id,label] of KINDS) {
      const n=t.counts[id] ?? 0;
      let row=rows.get(id);
      if (!row && (n || ALWAYS.has(id))) {
        row={dt:el('dt','',label),dd:el('dd','',String(n)),n};
        rows.set(id,row);
        // In the listed order, whenever a kind first appears.
        const after=KINDS.slice(0,KINDS.findIndex(k=>k[0]===id)).map(k=>rows.get(k[0])).filter(Boolean).at(-1);
        if (after) after.dd.after(row.dt,row.dd);else list.prepend(row.dt,row.dd);
      }
      if (row && row.n!==n) {row.n=n;row.dd.textContent=String(n);row.dd.classList.remove('up');void row.dd.offsetWidth;row.dd.classList.add('up');}
      else if (row && row.dd.textContent!==String(n)) row.dd.textContent=String(n);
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
      t.counts[p[0]]=(t.counts[p[0]] ?? 0)+1;t.value+=p[1];dirty=true;
      total.classList.remove('up');void total.offsetWidth;total.classList.add('up');
    },
    /** A throw taken; m: its width as it is now, and the text of it. */
    threw() {t.throws++;dirty=true;},
    grew(m,text) {if (m>t.most) {t.most=m;t.mostText=text;dirty=true;}},
    /** Seconds of play, only while it is being played. */
    tick(dt) {t.time+=dt;if (Math.floor(t.time)!==Math.floor(t.time-dt)) dirty=true;const now=performance.now();if (dirty) draw();if (now-saved>2000) {saved=now;save();}},
    toggle:()=>set(!open),
    get state() {return {...t,counts:{...t.counts}};},
  };
}
