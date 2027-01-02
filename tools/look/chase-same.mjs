// Is a slow picture of the chase slow because of what is in it, or because the graphics card runs slowly at that moment?
// The same picture is drawn six times more straight after it was shown: what it costs then, at full speed, is what it holds.
// Then once more, thing by thing: which things in the world cost it.
// node tools/look/chase-same.mjs [--width 3840 --height 2160 --quality high --seconds 30 --at a,b --to a,b] [lib.mjs options]
import {spawn} from 'node:child_process';
import {arg,launch} from './lib.mjs';

const at=arg('at','44.9778,-93.265').split(',').map(Number),to=arg('to','44.9715,-93.2595').split(',').map(Number),seconds=Number(arg('seconds','30'));
// The clock of the card meanwhile, where its maker's tool is installed.
const clocks=[],smi=spawn('nvidia-smi',['--query-gpu=clocks.gr,utilization.gpu','--format=csv,noheader,nounits','-lms','100'],{windowsHide:true,stdio:['ignore','pipe','ignore']});
smi.on('error',()=>{});
smi.stdout.on('data',b=>{for (const line of String(b).trim().split(/\r?\n/)) {const [mhz,used]=line.split(',').map(Number);if (mhz>0) clocks.push({t:Date.now(),mhz,used});}});
const session=await launch({width:Number(arg('width','3840')),height:Number(arg('height','2160'))}),page=await session.context.newPage();
page.on('pageerror',e=>console.error('pageerror',e.message));
try {
  await page.addInitScript(()=>{window.chrome=Object.assign(window.chrome ?? {},{webview:{postMessage() {},addEventListener:(type,f)=>window.send=data=>f({data})}});});
  await page.goto(session.url.replace(/index\.html$/,'')+'simulator.html?mode=chase&qa&sound=off&quality='+arg('quality','high'),{timeout:180000});
  await page.waitForFunction(()=>window.chase?.setup.map,null,{timeout:120000});
  for (let k=0;k<6;k++) {
    await page.evaluate(([a,b])=>{window.chase.setup.map.fly({lat:a[0],lon:a[1]},15);window.chase.setup.set('start',...a);window.chase.setup.set('target',...b);},[at,to]);
    await page.waitForSelector('.play:enabled,.setup .bad',{timeout:60000});
    if (await page.locator('.play').isEnabled()) break;
    console.log('route',await page.locator('.setup .status').textContent());await page.waitForTimeout(15000);
  }
  await page.click('.play');
  await page.waitForFunction(()=>window.chase.state==='opening' || window.chase.state==='setup',null,{timeout:900000,polling:50});
  await page.evaluate(()=>window.send({type:'shot',x:.5,y:.4,speed:11}));
  await page.waitForFunction(()=>window.chase.state==='playing',null,{timeout:90000,polling:50});
  await page.evaluate(()=>{
    const {stage}=window.chase,{renderer,scene,camera}=stage,gl=renderer.getContext(),X=gl.getExtension('EXT_disjoint_timer_query_webgl2'),open=[];
    let query=null,sort=null,into=null,fine=false,label='';
    window.moments=[];
    const end=()=>{if (query) {gl.endQuery(X.TIME_ELAPSED_EXT);query=null;}},begin=(add)=>{query=gl.createQuery();gl.beginQuery(X.TIME_ELAPSED_EXT,query);open.push([query,add]);};
    const render=renderer.render.bind(renderer),known=new WeakSet();
    const nameOf=o=>{const m=Array.isArray(o.material)?o.material[0]:o.material;let p=o,s=o.name;while (!s && (p=p.parent)) s=p.name;return `${s || '-'} / ${m?.name || m?.type}${m?.alphaTest?' cut':''}${m?.transparent?' through':''}`.replace(/-?\d+(\.\d+)?/g,'#');};
    const watch=()=>scene.traverse(o=>{
      if (!o.material || known.has(o)) return;
      known.add(o);
      const before=o.onBeforeRender,name=nameOf(o);
      o.onBeforeRender=function(...a) {
        before.apply(this,a);
        if (fine && name!==label) {label=name;const list=into.things;end();begin(ms=>{list[name]=(list[name] ?? 0)+ms;});}
      };
    });
    renderer.render=(what,eye)=>{
      if (!into || what!==scene || eye!==camera) return render(what,eye);
      const m=into,kind=sort;
      if (kind==='things') {fine=true;label='';begin(ms=>{m.things.start=(m.things.start ?? 0)+ms;});}
      else begin(ms=>m[kind].push(ms));
      try {return render(what,eye);} finally {end();fine=false;}
    };
    const draw=stage.draw;let n=0;
    stage.draw=dt=>{
      while (open.length && gl.getQueryParameter(open[0][0],gl.QUERY_RESULT_AVAILABLE)) {const [q,add]=open.shift();add(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);gl.deleteQuery(q);}
      n++;
      if (n%30!==0) {draw(dt);return;}
      watch();
      into={t:Date.now(),shown:[],again:[],things:{},eye:camera.position.toArray().map(v=>Math.round(v))};window.moments.push(into);
      sort='shown';draw(dt);into.triangles=renderer.info.render.triangles;into.calls=renderer.info.render.calls;
      sort='again';for (let k=0;k<6;k++) draw(0);
      sort='things';draw(0);
      into=null;
    };
    window.thrower=setInterval(()=>window.send({type:'shot',x:.5,y:.4,speed:11}),2500);
  });
  await page.waitForFunction(()=>window.chase.state!=='playing',null,{timeout:seconds*1000,polling:200}).catch(()=>{});
  await page.waitForTimeout(1500);
  const moments=(await page.evaluate(()=>window.moments)).filter(m=>m.again.length===6 && m.shown.length);
  const mid=list=>[...list].sort((a,b)=>a-b)[list.length>>1],f=(v,n=1)=>v.toFixed(n);
  console.log('the world of a picture, ms: as shown | drawn again at once (least, middle, most) | clock of the card before it');
  for (const m of moments) {const c=clocks.filter(c=>c.t<=m.t).at(-1);m.mhz=c?.mhz ?? 0;console.log(`  ${f(m.shown[0]).padStart(5)} | ${f(Math.min(...m.again))} ${f(mid(m.again))} ${f(Math.max(...m.again))} | ${m.mhz} MHz | at ${m.eye}`);}
  const shown=moments.map(m=>m.shown[0]),again=moments.map(m=>mid(m.again));
  console.log(`${moments.length} moments: shown, middle ${f(mid(shown))}, most ${f(Math.max(...shown))}; drawn again, middle ${f(mid(again))}, most ${f(Math.max(...again))}`);
  const table=(title,list)=>{
    const sum={};for (const m of list) for (const [k,v] of Object.entries(m.things)) sum[k]=(sum[k] ?? 0)+v/list.length;
    console.log(title);for (const [k,v] of Object.entries(sum).sort((a,b)=>b[1]-a[1]).slice(0,16)) console.log(`  ${f(v,2)}  ${k}`);
  };
  const order=[...moments].sort((a,b)=>mid(a.again)-mid(b.again)),part=Math.max(1,Math.round(order.length/8));
  table('things in the lightest eighth, ms',order.slice(0,part));table('things in the heaviest eighth, ms',order.slice(-part));
} finally {smi.kill();await session.close();}
process.exit(0);
