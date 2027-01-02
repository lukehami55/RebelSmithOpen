// Runs in the page: a round of Save the City from where it stands, stepped and never drawn, and how well the monster is seen in it
// (monster-view.mjs, and oneshot.mjs --view after its own rounds). film [from,to,step]: pictures of it between those seconds (window.shot).
export const measure=async({kind,most,film=null})=>{
  const m=window.monster,{fight,stage,view}=m,c=stage.camera,P=new c.position.constructor(),N=new c.position.constructor(),R=Math.random,rows=[];
  // Not drawn, but what a drawn picture lets go of is let go of all the same.
  const draw=stage.drawn ??= stage.draw;let filmed=film?.[0] ?? Infinity;
  stage.draw=()=>{stage.scene.dispatchEvent({type:'viewdrawn',target:stage.scene,camera:c,secondary:false});};
  const every={usual:7,weak:9,none:1e9}[kind],spread={usual:.03,weak:.05,none:0}[kind];
  let block={};const veiled=[];
  const sees=()=>{
    block={};
    const e=c.position;let all=0,shown=0,head=false;
    for (const q of fight.creature.volumes()) if (!q.part.startsWith('tail')) for (const k of [0,.5,1]) {
      P.set(q.ax+(q.bx-q.ax)*k,q.ay+(q.by-q.ay)*k,q.az+(q.bz-q.az)*k);all+=q.r;
      const d=P.distanceTo(e);N.copy(P).project(c);
      if (Math.abs(N.x)>1 || Math.abs(N.y)>1 || N.z>1) continue;
      const h=view.raycast(e.x,e.y,e.z,(P.x-e.x)/d,(P.y-e.y)/d,(P.z-e.z)/d,d);
      if (h && h.t<d-q.r-1.5) {const k=`b ${h.collider?.id ?? h.kind}@${Math.round(h.t/10)*10}`.slice(0,46);block[k]=(block[k] ?? 0)+1;continue;}
      shown+=q.r;if (q.part==='head') head=true;
    }
    return [shown/all,head];
  };
  // How much of it is inside what stands.
  const gap=(ring,x,z)=>{let best=1e9,on=false;for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const [ax,az]=ring[j],[bx,bz]=ring[i],ux=bx-ax,uz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*ux+(z-az)*uz)/(ux*ux+uz*uz || 1)));best=Math.min(best,Math.hypot(x-ax-ux*t,z-az-uz*t));if (bz>z!==az>z && x<(ax-bx)*(z-bz)/(az-bz)+bx) on=!on;}return on?best:-1;};
  const when=[],parts={},houses={},within=()=>{
    const at=fight.giant.at,near=view.colliders(at.x,at.z,70).filter(c=>!c.gone && (c.kind ?? 'building')==='building' && c.ring?.length>2);
    let all=0,inside=0;const now={};
    for (const q of fight.creature.volumes()) for (const k of [0,.25,.5,.75,1]) {
      const x=q.ax+(q.bx-q.ax)*k,y=q.ay+(q.by-q.ay)*k,z=q.az+(q.bz-q.az)*k,w=q.r*q.r;all+=w;
      // A house of steps is as high as its highest only there: something of it has to be over this place.
      const c=near.find(c=>y>c.y0 && y<c.y1-1 && gap(c.ring,x,z)>1 && (view.raycast(x,c.y1+2,z,0,-1,0,c.y1+2-y,{posts:false,ground:false,sheer:false})?.t ?? Infinity)<c.y1+1-y);
      if (c) {inside+=w;const p=q.part.replace(/\d+$/,'');parts[p]=(parts[p] ?? 0)+1;houses[c.id]=(houses[c.id] ?? 0)+1;const e=(fight.town ?? []).find(e=>e.id===c.id),how=p.replace(/[LR]$/,'')+(e?.kept?' kept':e?.fall?e.fall.ready?e.fall.go?' going':' ready':' making':fight.destruct.build.state.get(c.id)?.coming?' coming':'');now[how]=(now[how] ?? 0)+1;}
    }
    if (inside/all>.03) when.push(`${clock.toFixed(1)} ${(inside/all*100).toFixed(0)}% ${fight.round.state}/${fight.round.act?.name ?? ''} ${fight.giant.mode ?? ''} ${JSON.stringify(fight.giant.way ?? 0)} at ${[at.x,at.y,at.z].map(Math.round)} ${Object.entries(now).map(q=>q.join(' ')).join(', ')} moving ${fight.destruct.wreck.moving} jobs ${fight.destruct.jobs?.length ?? '?'}`);
    return inside/all;
  };
  // Shapes that cannot be: corners at no number or kilometres off, triangles longer than any wall, pieces that would be stretched.
  const seenShapes=new WeakMap(),strange=new Map(),odd=()=>{
    const tell=(name,text)=>{if (strange.size<40 && !strange.has(name)) {strange.set(name,text);console.info(`at ${clock.toFixed(1)} s: strange ${name}: ${text}`);}};
    const D=fight.destruct,all=[];
    D.wreck.group.parent.traverse(o=>{if (o.isMesh && o.visible && /^(patch|fallen)/.test(o.name)) all.push(o);});
    for (const o of all) {
      const g=o.geometry,p=g.attributes.position,ix=g.index,n=Math.min(g.drawRange.count,ix?ix.count:p.count),was=seenShapes.get(p);
      // Once drawn (film) a shape is on the graphics card and no longer here to be read.
      if (!p.array || ix && !ix.array) continue;
      if (was===n) continue;seenShapes.set(p,n);
      let far=0,long=0,at='';
      for (let t=was<n?was-was%3:0;t<n-2;t+=3) {
        const v=[0,1,2].map(k=>{const i=(ix?ix.array[t+k]:t+k)*3;return [p.array[i],p.array[i+1],p.array[i+2]];});
        if (v.some(q=>q.some(x=>!(Math.abs(x)<30000)))) {far++;at||=JSON.stringify(v);continue;}
        const e=Math.max(...[0,1,2].map(k=>Math.hypot(...v[k].map((x,i)=>x-v[(k+1)%3][i]))));
        if (e>260) {long++;at||=JSON.stringify(v.map(q=>q.map(x=>+x.toFixed(1))));}
      }
      if (far || long) tell(o.name+' '+o.id,`far ${far} long ${long} of ${n/3}: ${at}`);
    }
    for (const h of D.wreck.handles) if (!h.baked && h.page && !h.told) {
      const d=h.page.data;
      for (let k=h.at;k<h.at+h.count;k++) {
        const o=k*24,r=d.subarray(o,o+24);let bad='';
        if (r.some(x=>!Number.isFinite(x))) bad='no number';
        else if (r[19]!==0) {
          if (Math.abs(Math.hypot(r[8],r[9],r[10],r[11])-1)>.4) bad='not a turn';
          if (r[7]>40 || Math.abs(r[5])>3000 || Math.hypot(r[4]-r[0],r[6]-r[2])>600) bad='far flight';
        }
        if (bad) {h.told=true;tell('piece '+h.at,`${bad} ${k-h.at} of ${h.count} owner ${h.owner}: ${[...r].map(x=>+x.toPrecision(5)).join(' ')}`);break;}
      }
      const s=h.box.max.clone().sub(h.box.min);if (!(Math.max(s.x,s.y,s.z)<900)) tell('box '+h.at,JSON.stringify(h.box)+' owner '+h.owner);
    }
    for (const [k,q] of [['chest',fight.creature.group ?? fight.creature.root]]) if (q) {const e=q.matrixWorld.elements,s=Math.hypot(e[0],e[1],e[2]);if (!(s>.01 && s<100)) tell(k,'scale '+s);}
  };
  const deep=[],ups=[],off={least:99,at:0},passes=[],trail=[];let pass=null,held=null;
  let next=2.5,clock=0,sample=0,probe=0;
  const from=performance.now();
  let told=0,looked=0;
  while (fight.state!=='over' && clock<most && performance.now()-from<260000) {
    for (let n=0;n<12;n++) {
      const eye=c.position.toArray();fight.update(1/30);clock+=1/30;
      if (!Number.isFinite(c.position.x+c.position.y+c.position.z)) throw Error(`the eye is nowhere at ${clock.toFixed(1)}: was ${eye}, ${fight.state} ${fight.round.act?.name ?? ''} stand ${JSON.stringify(fight.stand.position)} riding ${fight.stand.riding} it ${JSON.stringify(fight.giant.at)} thrown ${JSON.stringify(fight.stand.ship.thrown)}`);
      {const at=c.position,d=Math.min(...fight.creature.volumes().map(v=>{const ux=v.bx-v.ax,uy=v.by-v.ay,uz=v.bz-v.az,k=Math.max(0,Math.min(1,((at.x-v.ax)*ux+(at.y-v.ay)*uy+(at.z-v.az)*uz)/(ux*ux+uy*uy+uz*uz || 1)));return Math.hypot(at.x-v.ax-ux*k,at.y-v.ay-uy*k,at.z-v.az-uz*k)-v.r;}));if (d<off.least) Object.assign(off,{least:+d.toFixed(1),at:+clock.toFixed(1),state:fight.state});
        // Every time it comes near: in what, with what, and whether the helicopter was on its way then, or had been moved since that act began.
        const a=fight.round.act,name=fight.state+' '+(a?a.name+'/'+a.stage:fight.round.state);if (held?.a!==a) held={a,x:at.x,y:at.y,z:at.z};
        {const g=fight.giant,e=fight.stand.position,r=v=>+v.toFixed(1);trail.push([r(clock),name,g.mode ?? '',r(d),[r(g.at.x-at.x),r(g.at.y-at.y),r(g.at.z-at.z)],[r(at.x-held.x),r(at.y-held.y),r(at.z-held.z)],[r(at.x-e.x),r(at.y-e.y),r(at.z-e.z)],g.way]);if (trail.length>75) trail.shift();}
        if (d<12) {if (!pass || d<pass.d) {const v=fight.creature.volumes().map(v=>{const ux=v.bx-v.ax,uy=v.by-v.ay,uz=v.bz-v.az,k=Math.max(0,Math.min(1,((at.x-v.ax)*ux+(at.y-v.ay)*uy+(at.z-v.az)*uz)/(ux*ux+uy*uy+uz*uz || 1)));return [v.part,Math.hypot(at.x-v.ax-ux*k,at.y-v.ay-uy*k,at.z-v.az-uz*k)-v.r];}).sort((p,q)=>p[1]-q[1])[0][0];pass={d:+d.toFixed(1),at:+clock.toFixed(1),in:name,part:v,mode:fight.giant.mode ?? '',riding:fight.stand.riding,moved:Math.round(Math.hypot(at.x-held.x,at.y-held.y,at.z-held.z))};}}
        else if (pass) {if (pass.d<6) pass.trail=trail.filter((q,n)=>n%3===0 || q[3]<9);passes.push(pass);pass=null;}}
      if (clock>=filmed && clock<=film[1]) {filmed+=film[2];const [body]=sees();window.drawn=true;draw.call(stage,0);window.drawn=false;await window.shot(`${clock.toFixed(1)}-seen${Math.round(body*100)}${fight.stand.riding?'-riding':''}`);}
      if (fight.state!=='play') continue;
      const r=fight.round;
      if ((next-=1/30)<=0) {
        next=every*(.8+.4*R());c.updateMatrixWorld();
        const id=m.opened.id,w=id && R()<.6?id==='rock'?fight.hurled.spot:fight.creature.weak().find(q=>q.id===id):null,v=fight.creature.volumes().find(q=>q.part==='chest'),q=w ?? {x:(v.ax+v.bx)/2,y:(v.ay+v.by)/2,z:(v.az+v.bz)/2};
        N.set(q.x,q.y,q.z).project(c);
        fight.launch({x:(N.x+1)/2+(R()-.5)*spread*2,y:(N.y+1)/2+(R()-.5)*spread*2,speed:9+7*R(),contactX:null,height:null});
      }
      if ((probe-=1/30)<=0) {probe=.25;deep.push([+clock.toFixed(1),within()]);}
      if ((sample-=1/30)<=0 && r.state==='walk') {sample=.25;const [body,head]=sees();ups.push([c.rotation.x*180/Math.PI,c.rotation.x-c.fov*Math.PI/360>.01?1:0,c.position.y-fight.giant.at.y]);if (body<.35 && veiled.length<60) {const o=Object.entries(block).sort((a,b)=>b[1]-a[1])[0];veiled.push(`at ${clock.toFixed(1)} ${body.toFixed(2)} ${r.act?.name ?? 'walk'}/${r.act?.stage ?? ''} stand ${fight.stand.at}${fight.stand.riding?' riding':''} eye ${[c.position.x,c.position.y-(view.groundAt(c.position.x,c.position.z)?.y ?? 0),c.position.z].map(v=>Math.round(v))} it ${Math.round(fight.giant.at.x)},${Math.round(fight.giant.at.y)},${Math.round(fight.giant.at.z)} ${fight.giant.mode ?? ''} ${fight.giant.about ?? ''} by ${o?.join(' x') ?? 'out of the picture'}`);}rows.push([+r.clock.toFixed(2),+body.toFixed(3),head?1:0,fight.stand.riding?1:0,r.act?.name ?? '']);}
    }
    if (clock>=looked) {looked+=2;odd();}
    if (clock>=told) {
      told+=10;const big={};
      D_:{const all=o=>{for (const c of o.children) {const g=c.geometry;if (g && !big[g.uuid]) {let n=0;for (const a of [g.index,...Object.values(g.attributes)]) n+=a?.array?.byteLength ?? 0;big[g.uuid]=[/^(patch|fallen|toppling)/.exec(c.name)?.[1] ?? 'rest',n];}all(c);}};all(stage.scene);}
      const sum={};for (const [k,n] of Object.values(big)) sum[k]=(sum[k] ?? 0)+n/1e6;
      console.info(`at ${clock.toFixed(0)} s of play, ${((performance.now()-from)/1000).toFixed(0)} s taken, ${fight.state} ${fight.round.state}, ${Object.entries(sum).map(([k,n])=>k+' '+n.toFixed(0)).join(' ')} MB`);
    }
    await new Promise(r=>setTimeout(r));
  }
  let run=0,longest=0;for (const [,b] of rows) {run=b<.35?run+.25:0;longest=Math.max(longest,run);}
  const share=f=>+(rows.filter(f).length/Math.max(1,rows.length)).toFixed(3),sorted=rows.map(r=>r[1]).sort((a,b)=>a-b);
  let on=0,long=0;for (const [,v] of deep) {on=v>.03?on+.25:0;long=Math.max(long,on);}
  const lean=ups.map(u=>u[0]).sort((a,b)=>a-b),nth=k=>Math.round(lean[Math.min(lean.length-1,lean.length*k|0)] ?? 0),under=ups.map(u=>u[2]).sort((a,b)=>a-b);
  const worst=[...deep].sort((a,b)=>b[1]-a[1]),town=fight.town ?? [];
  return {off,passes:passes.sort((a,b)=>a.d-b.d).slice(0,12),monster:fight.foe?.id ?? '',up:[nth(.5),nth(.9),nth(1)],sky:+(ups.reduce((s,u)=>s+u[1],0)/Math.max(1,ups.length)).toFixed(3),over:Math.round(under[under.length>>1] ?? 0),wait:+(fight.wrecking?.wait ?? 0).toFixed(2),in:{mean:+(deep.reduce((s,d)=>s+d[1],0)/Math.max(1,deep.length)).toFixed(4),deep:+(worst[0]?.[1] ?? 0).toFixed(3),at:worst.slice(0,4).map(d=>d[0]),share:+(deep.filter(d=>d[1]>.03).length/Math.max(1,deep.length)).toFixed(3),long,parts,houses:Object.entries(houses).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([id,n])=>{const e=town.find(e=>String(e.id)===id);return [id,n,e?Math.round(e.height)+' high '+Math.round(e.area)+(e.kept?' kept':''):'?'];})},down:town.filter(e=>e.c.gone).length,when:when.slice(0,40),veiled,slow:(fight.destruct?.slow ?? []).slice(-6),way:Math.round(m.way.length),from:m.route?.from,stands:fight.stand.stands.length,seconds:+(rows.length/4).toFixed(0),mean:+(sorted.reduce((s,v)=>s+v,0)/Math.max(1,sorted.length)).toFixed(3),p10:sorted[sorted.length*.1|0],
    hidden:share(r=>r[1]<.35),half:share(r=>r[1]<.6),noHead:share(r=>!r[2]),longest,cuts:fight.stand.cuts,acts:[...new Set(rows.map(r=>r[4]).filter(Boolean))],end:fight.round.state,result:fight.round.result,hp:Math.round(fight.round.hp),took:Math.round((performance.now()-from)/1000)};
};
