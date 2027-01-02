// What the graphics card spends a picture of the chase on, part by part, and which parts make the slowest pictures slow.
// node tools/look/chase-parts.mjs [--width 3840 --height 2160 --quality high --seconds 25 --at a,b --to a,b] [lib.mjs options]
// Every drawing of the page is timed by itself: the world, its shadows, the mirror in the water, each pass over the whole picture.
import {arg,launch} from './lib.mjs';

const at=arg('at','44.9778,-93.265').split(',').map(Number),to=arg('to','44.9715,-93.2595').split(',').map(Number),seconds=Number(arg('seconds','25'));
const session=await launch({width:Number(arg('width','3840')),height:Number(arg('height','2160'))}),page=await session.context.newPage();
page.on('pageerror',e=>console.error('pageerror',e.message));
try {
  await page.addInitScript(()=>{window.chrome=Object.assign(window.chrome ?? {},{webview:{postMessage() {},addEventListener:(type,f)=>window.send=data=>f({data})}});});
  await page.goto(session.url.replace(/index\.html$/,'')+'simulator.html?mode=chase&qa&sound=off&quality='+arg('quality','high'),{timeout:180000});
  await page.waitForFunction(()=>window.chase?.setup.map,null,{timeout:120000});
  // The street map answers slowly or not at all now and then: asked again.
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
    const {stage}=window.chase,{renderer,scene,camera}=stage,gl=renderer.getContext(),X=gl.getExtension('EXT_disjoint_timer_query_webgl2');
    const stack=[],open=[];let on=false,frame=null,query=null;
    window.pictures=[];
    const end=()=>{if (query) {gl.endQuery(X.TIME_ELAPSED_EXT);query=null;}};
    const begin=label=>{query=gl.createQuery();gl.beginQuery(X.TIME_ELAPSED_EXT,query);open.push([query,label,frame]);frame.left++;};
    const inside=(label,run)=>{
      if (!on) return run();
      end();stack.push(label);begin(label);
      try {return run();} finally {end();stack.pop();if (stack.length) begin(stack.at(-1));}
    };
    const draw=stage.draw,render=renderer.render.bind(renderer),shadows=renderer.shadowMap.render.bind(renderer.shadowMap);
    renderer.render=(what,eye)=>{
      const m=what.children?.[0]?.material ?? what.material,t=renderer.getRenderTarget();
      const label=what===scene?(eye===camera?'world':'mirror'):`pass ${m?.name || m?.type || 'other'}${t?` ${t.width}`:' screen'}`;
      return inside(label,()=>render(what,eye));
    };
    renderer.shadowMap.render=(lights,s,c)=>inside('shadows',()=>shadows(lights,s,c));
    // What is seen through, one by one: smoke, fire, glass, glow.
    const known=new WeakSet(),label=o=>{let p=o,s=o.name || o.material?.name;while (!s && (p=p.parent)) s=p.name;return `through ${s || o.material?.type || o.type}`;};
    const watch=()=>scene.traverse(o=>{
      const m=o.material;
      if (!m || known.has(o) || !(Array.isArray(m)?m.some(k=>k.transparent):m.transparent)) return;
      known.add(o);
      const name=label(o),before=o.onBeforeRender,after=o.onAfterRender;let open=false;
      o.onBeforeRender=function(...a) {before.apply(this,a);if (on) {end();stack.push(name);begin(name);open=true;}};
      o.onAfterRender=function(...a) {if (open) {end();stack.pop();if (stack.length) begin(stack.at(-1));open=false;}after.apply(this,a);};
    });
    let n=0,last=0;
    stage.draw=dt=>{
      if (n%30===0) watch();
      while (open.length && gl.getQueryParameter(open[0][0],gl.QUERY_RESULT_AVAILABLE)) {
        const [q,label,f]=open.shift(),ms=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;
        gl.deleteQuery(q);f.parts[label]=(f.parts[label] ?? 0)+ms;
        if (!--f.left && f.closed && !gl.getParameter(X.GPU_DISJOINT_EXT)) window.pictures.push(f);
      }
      const now=performance.now();
      if (n++%3 || open.length>1500) {last=now;draw(dt);return;}
      on=true;frame={left:0,parts:{},closed:false,gap:now-last,calls:0};last=now;
      const mine=frame;
      inside('rest',()=>draw(dt));
      mine.closed=true;mine.calls=renderer.info.render.calls;on=false;
    };
    window.thrower=setInterval(()=>window.send({type:'shot',x:.5,y:.4,speed:11}),2500);
  });
  await page.waitForFunction(()=>window.chase.state!=='playing',null,{timeout:seconds*1000,polling:200}).catch(()=>{});
  const pictures=await page.evaluate(()=>window.pictures.map(({parts,gap,calls})=>({parts,gap,calls,all:Object.values(parts).reduce((a,b)=>a+b,0)})));
  pictures.sort((a,b)=>a.all-b.all);
  const q=k=>pictures[Math.min(pictures.length-1,Math.floor(pictures.length*k))].all.toFixed(1),names=[...new Set(pictures.flatMap(p=>Object.keys(p.parts)))];
  const mean=(list,name)=>list.reduce((s,p)=>s+(p.parts[name] ?? 0),0)/list.length,most=pictures.slice(Math.floor(pictures.length*.95)),middle=pictures.slice(Math.floor(pictures.length*.3),Math.floor(pictures.length*.7));
  console.log(`${pictures.length} pictures timed: median ${q(.5)} ms, 90 % ${q(.9)}, 95 % ${q(.95)}, 99 % ${q(.99)}, most ${q(1)}`);
  console.log('part: ms in the middle ones | in the slowest twentieth');
  for (const name of names.sort((a,b)=>mean(most,b)-mean(most,a))) if (mean(most,name)>.05) console.log(`  ${name}: ${mean(middle,name).toFixed(2)} | ${mean(most,name).toFixed(2)}`);
  console.log('shadows drawn in',(pictures.filter(p=>(p.parts.shadows ?? 0)>.2).length/pictures.length*100).toFixed(0),'% of them; mirror in',(pictures.filter(p=>p.parts.mirror).length/pictures.length*100).toFixed(0),'%');
} finally {await session.close();}
process.exit(0);
