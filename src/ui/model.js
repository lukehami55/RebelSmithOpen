// Page side of the arriving model (model-scene.js): gathers what the world and the far country have made and passes it
// on, a little each frame. The model draws in a worker where the browser allows it, on the page otherwise.
import {FORM_SIZE} from '../gen/vegetation/species.js';

const PITCH=-.105,NEAR=1700;

/** The first view of the world, as the page's glide expects it: behind and above where the player will stand. */
export function poseOf(start) {
  const s=Math.sin(start.yaw),k=Math.cos(start.yaw),back=start.back ?? 52,up=start.up ?? 27;
  return {x:start.x-s*back,y:start.y+up,z:start.z-k*back,yaw:start.yaw,pitch:PITCH};
}

export function createModel() {
  let line=null,scene=null,canvas=null,seen=new Set(),patches=[],pose=null,there=false,listAt=0,base=null,streets=null,down=false;
  const send=(message,transfer=[])=>{
    if (line) line.postMessage(message,transfer);
    else if (scene) {
      const {type}=message;
      if (type==='patch') scene.patch(message.patch);else if (type==='tile') scene.tile(message.tile);
      else if (type==='pending') scene.pending(message.list);else if (type==='arrive') scene.arrive(message.pose);else if (type==='size') scene.resize(message.w,message.h,message.dpr);
      else if (type==='streets') scene.streets(message.lines);else if (type==='descend') scene.descend();
    }
  };
  const size=()=>send({type:'size',w:innerWidth,h:innerHeight,dpr:devicePixelRatio || 1});
  /** A far patch as the horizon worker made it, before the page lets go of its arrays. */
  function patch(data) {
    if (!canvas || data.level!==0) return;
    const [w,n,e,s]=data.bounds;
    if (Math.hypot(Math.max(w,0,-e),Math.max(n,0,-s))>NEAR) return;
    const side=73,step=(e-w)/(side-1),h=data.terrain.position,height=(x,z)=>{
      const u=Math.min(side-1.001,Math.max(0,(x-w)/step)),v=Math.min(side-1.001,Math.max(0,(z-n)/step)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*side+i;
      return (h[o*3+1]*(1-a)+h[(o+1)*3+1]*a)*(1-b)+(h[(o+side)*3+1]*(1-a)+h[(o+side+1)*3+1]*a)*b;
    };
    base ??=height(0,0);
    const blocks=(data.blocks ?? []).map(b=>{
      const position=b.position.slice(),foot=new Float32Array(position.length/3);
      for (let i=0;i<foot.length;i++) foot[i]=height(position[i*3],position[i*3+2]);
      return {key:`${b.tx},${b.tz}`,position,normal:b.normal.slice(),base:foot};
    });
    const out={key:`${w},${n}`,base,terrain:{position:h.slice(),index:data.terrain.index.slice()},
      ribbons:data.ribbons?.index.length?{position:data.ribbons.position.slice(),index:data.ribbons.index.slice(),shade:data.ribbons.shade.slice()}:null,blocks};
    send({type:'patch',patch:out},[out.terrain.position.buffer,out.terrain.index.buffer,...(out.ribbons?[out.ribbons.position.buffer,out.ribbons.index.buffer,out.ribbons.shade.buffer]:[]),...blocks.flatMap(b=>[b.position.buffer,b.normal.buffer,b.base.buffer])]);
  }
  function tile(t) {
    const prisms=[],lanes=[],trees=[];
    for (const q of t.colliders ?? []) if (q.kind==='building' && q.type==='prism' && q.ring.length<=80) prisms.push({ring:q.ring,y0:q.y0,y1:q.y1});
    for (const l of t.meta?.lanes ?? []) {
      if (l.points.length<2 || l.from) continue;
      const P=new Float32Array(l.points.length*2);
      l.points.forEach((p,i)=>{P[i*2]=p[0];P[i*2+1]=p[2];});
      const y=l.points.find(p=>Number.isFinite(p[1]))?.[1];
      lanes.push({points:P,y,big:l.minor?0:l.rank>=5?1:.45});
    }
    for (const p of t.instances ?? []) {
      if (!p.kind.startsWith('veg:') || /shrub|bush|hedge|flower/.test(p.kind)) continue;
      const form=FORM_SIZE[p.kind.slice(4)] ?? [9,3];
      for (let i=0;i<p.count;i+=2) {const o=i*12;trees.push(p.data[o],p.data[o+1]+form[0]*p.data[o+5]*.5,p.data[o+2],Math.max(3,form[1]*(p.data[o+4]+p.data[o+6])));}
    }
    send({type:'tile',tile:{key:t.key,bounds:t.bounds,base:base ?? t.colliders?.[0]?.y0 ?? 0,prisms,lanes,trees:new Float32Array(trees)}});
  }
  return {
    /** A fresh canvas for a new arrival; the worker's, when the browser can hand one over. */
    begin({fov=60,reduced=false}={}) {
      this.end();
      canvas=document.createElement('canvas');
      canvas.setAttribute('aria-hidden','true');
      seen=new Set();patches=[];pose=null;there=false;base=null;streets=null;down=false;
      const w=innerWidth,h=innerHeight,dpr=devicePixelRatio || 1;
      if (canvas.transferControlToOffscreen && typeof Worker!=='undefined') {
        try {
          const off=canvas.transferControlToOffscreen();
          line=new Worker(new URL('./model-worker.js',import.meta.url),{type:'module'});
          line.onmessage=({data})=>{if (data.type==='frame') there=data.there;};
          line.postMessage({type:'begin',canvas:off,w,h,dpr,fov,reduced},[off]);
        } catch (error) {console.warn('Arriving model:',error);line=null;}
      }
      if (!line) import('./model-scene.js').then(m=>{
        scene=m.createModelScene(canvas,{reduced});scene.resize(w,h,dpr);scene.fov=fov;
        let last=performance.now();
        const loop=now=>{if (!scene) return;if (now-last>1000/30-4) {scene.draw(Math.min(.05,(now-last)/1000));last=now;there=scene.there;}requestAnimationFrame(loop);};
        requestAnimationFrame(loop);
      });
      addEventListener('resize',size);
      return canvas;
    },
    patch:data=>patches.push(data),
    /**
     * Each frame: the streets of the map first (they come in a second or two), one new tile, the patches that came, and every
     * quarter second the tiles under way. descend: the world is nearly whole; the camera comes down to its first view.
     */
    feed({world,start,source,descend=false}) {
      if (!canvas) return;
      if (!streets && source?.works) streets=source.streets(0,0,1500).then(lines=>{if (canvas) send({type:'streets',lines});});
      for (const data of patches.splice(0)) patch(data);
      for (const [key,t] of world.tiles) if (!seen.has(key)) {seen.add(key);tile(t);break;}
      const now=performance.now();
      if (now-listAt>250) {
        listAt=now;
        const share={sent:.1,fetch:.3,evidence:.6,build:.9};
        send({type:'pending',list:[...world.pending.values()].filter(p=>Math.hypot((p.tx+.5)*256,(p.tz+.5)*256)<1100).map(p=>[p.tx,p.tz,share[p.stage] ?? .1])});
      }
      if (start && !pose) {pose=poseOf(start);send({type:'arrive',pose});}
      if (descend && pose && !down) {down=true;send({type:'descend'});}
    },
    get pose() {return pose;},
    /** The model's camera stands where the world's first view will be. */
    get there() {return there;},
    end() {
      removeEventListener('resize',size);
      line?.postMessage({type:'end'});line=null;
      scene?.end();scene=null;
      canvas?.remove();canvas=null;
    },
  };
}
