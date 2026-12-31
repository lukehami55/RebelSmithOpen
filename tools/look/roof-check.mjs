// Do the roofs and fronts of real buildings stand as the survey has them, and no worse than in another version of the game?
//   node tools/look/roof-check.mjs <repo A> <repo B> [<repo C> ...] [--inputs DIR] [--sites 60|all] [--jobs 4] [--all] [--json FILE]
// Reads the drawn triangles, not the plans, so it does not matter which kit made a roof. Nothing is fetched: the inputs are kept outside the repo
// (docs/ROOF-CHECK.md). Exit code 1 when the last repo is clearly worse than the first one.
import {readFileSync,writeFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {registerHooks} from 'node:module';
import {spawn} from 'node:child_process';

const HERE=fileURLToPath(import.meta.url),args=process.argv.slice(2),opt=(name,other)=>{const i=args.indexOf(name);return i<0?other:args.splice(i,2)[1];};
const flag=name=>{const i=args.indexOf(name);return i>=0 && Boolean(args.splice(i,1));};
const inputs=resolve(opt('--inputs',process.env.ROOF_CHECK_INPUTS ?? 'roof-check-inputs')),places=opt('--sites','60'),count=places==='all'?1e9:+places,jobs=+opt('--jobs',4),json=opt('--json',null),part=opt('--part',null),out=opt('--out',null),every=flag('--all');

/** A tile from what was kept of it: typed arrays, maps and sets come back, and the few readers the kits ask. */
function revive(text) {
  const T={Float32Array,Float64Array,Uint8Array,Uint8ClampedArray,Uint16Array,Int16Array,Int8Array,Uint32Array,Int32Array};
  return JSON.parse(text,(k,x)=>{
    if (!x || typeof x!=='object') return x;
    if (x.$t) {const b=Buffer.from(x.b,'base64'),u=new Uint8Array(b.length);u.set(b);return x.$t==='Uint8Array'?u:new T[x.$t](u.buffer);}
    return x.$m?new Map(x.$m):x.$s?new Set(x.$s):x.$n?NaN:x;
  });
}
function tileOf(d) {
  const {dem:{bounds:[w,n],side,step,heights}}=d,own=new Set(d.vectors.buildings),m=d.img;
  const height=(x,z)=>{const u=Math.max(0,Math.min(side-1.001,(x-w)/step)),v=Math.max(0,Math.min(side-1.001,(z-n)/step)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*side+i;return (heights[o]*(1-a)+heights[o+1]*a)*(1-b)+(heights[o+side]*(1-a)+heights[o+side+1]*a)*b;};
  const px=(x,z)=>{const i=Math.floor(x-m.w),j=Math.floor(z-m.n);return i<0 || j<0 || i>=m.W || j>=m.H?-1:j*m.W+i;};
  const imagery=m && {blocks:new Map(),color:(x,z,c=[0,0,0])=>{const o=px(x,z);if (o<0) return null;for (let k=0;k<3;k++) c[k]=m.rgb[o*3+k];return c;},ndvi:(x,z)=>{const o=px(x,z);return o<0 || !m.cir[o*2]?null:m.cir[o*2+1]/127-1;},nir:()=>null,blockAt:()=>null};
  const near=(x,z)=>{let b=null,q=1e9;for (const a of d.at) {const r=Math.hypot(a.x-x,a.z-z);if (r<q) {q=r;b=a;}}return b;};
  const middle=r=>{const x=r.map(p=>p[0]),z=r.map(p=>p[1]);return [(Math.min(...x)+Math.max(...x))/2,(Math.min(...z)+Math.max(...z))/2];};
  return {...d,vectors:{...d.vectors,sites:[],buildings:d.vectors.nearBuildings.filter(b=>own.has(b.id))},height,rawHeight:height,far:height,surfaceAt:()=>'ground',clearance:()=>12,imagery,decisions:{},
    housing:{at:(x,z)=>near(x,z)?.at ?? {year:0},hall:r=>near(...middle(r))?.hall ?? null}};
}

const GROUP={house:'homes',tripledecker:'homes',garage:'garages, sheds',shed:'garages, sheds','strip-garage':'garages, sheds',school:'schools',civic:'clubs, public',office:'offices',apartment:'flats, rows',midrise:'flats, rows',rowhouse:'flats, rows',townhouse:'flats, rows',church:'churches'};
const GYM=/\b(armou?ry|military|drill|field ?house|gymnasium|gym|hangar|arena|rink|recreation)\b/i;
const ridgeShort=s=>{const w=s.rect[2]-s.rect[0],d=s.rect[3]-s.rect[1],long=Math.max(w,d);return s.walls && !s.decor && !s.dormer && s.type==='gable' && !s.hip?.some(Boolean) && long>14 && long>Math.min(w,d)*1.6 && (s.axis==='u')!==(w>d);};

/** What one version of the game draws at one place: a line for every building the survey met with a sloped roof, and for every hall. */
function measure(M,text,place) {
  const t=tileOf(revive(text)),roofs=globalThis.__roofs=[],walls=globalThis.__walls=[],lines=[];
  t.buildingPlan=M.plan(t);
  const drawn=M.draw(t),list=t.buildingPlan.buildings.filter(p=>p.owned).map(p=>{const r=p.reg.ring,x=r.map(q=>q[0]),z=r.map(q=>q[1]);return {p,r,box:[Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)],top:-Infinity,tris:[],turned:null};});
  const under=(x,z)=>list.find(b=>x>b.box[0] && x<b.box[2] && z>b.box[1] && z<b.box[3] && M.inside(x,z,b.r));
  for (const m of drawn.meshes) if (m?.material==='bldgRoof') {
    const P=m.position,I=m.index;
    for (let i=0;i<I.length;i+=3) {
      const q=[I[i]*3,I[i+1]*3,I[i+2]*3].map(o=>[P[o],P[o+1],P[o+2]]),b=under((q[0][0]+q[1][0]+q[2][0])/3,(q[0][2]+q[1][2]+q[2][2])/3);
      if (b) {b.tris.push(q);b.top=Math.max(b.top,q[0][1],q[1][1],q[2][1]);}
    }
  }
  for (const {place:at,solids} of roofs) for (const s of solids) if (ridgeShort(s)) {
    const u=(s.rect[0]+s.rect[2])/2,v=(s.rect[1]+s.rect[3])/2,[x,,z]=at.at(s.rot?u*s.cos-v*s.sin:u,s.rot?u*s.sin+v*s.cos:v,0),b=under(x,z),rise=M.ridgeOf(s)-s.eave;
    if (b && rise>1.5 && !(b.turned?.[1]>rise)) b.turned=[Math.round(Math.max(s.rect[2]-s.rect[0],s.rect[3]-s.rect[1])),+rise.toFixed(1)];
  }
  for (const {p:plan,box,top,tris,turned} of list) {
    const p=M.hydrate(plan),o=p.obs,sloped=o?.good && !o.flat,hall=Boolean(p.campus?.age),x=(box[0]+box[2])/2,z=(box[1]+box[3])/2;
    if (!sloped && !hall) continue;
    const l={id:String(p.b.id),name:p.b.name ?? '',kind:hall?'campus halls':GROUP[p.kind] ?? 'shops, other',lat:+(place.lat-(z-128)/111200).toFixed(6),lon:+(place.lon+(x-128)/(111300*Math.cos(place.lat*Math.PI/180))).toFixed(6)};
    if (sloped) l.sloped=1;
    if (sloped && tris.length) {
      l.over=+(top-o.ground-o.ridge).toFixed(2);
      if (turned) l.turned=turned;
      if (l.kind==='garages, sheds' && top-o.ground>8.5) l.tower=+(top-o.ground).toFixed(1);
      // The drawn roof against the planes the survey fitted, at up to 170 points.
      let sum=0,n=0;
      for (const [u,v,y,w] of M.samples(o,(u,v)=>M.inside(u,v,p.reg.local))) {
        const [X,Z]=p.reg.frame.world(u,v);let h=-Infinity;
        for (const [a,b,c] of tris) {
          const k=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if (Math.abs(k)<1e-9) continue;
          const i=((b[2]-c[2])*(X-c[0])+(c[0]-b[0])*(Z-c[2]))/k,j=((c[2]-a[2])*(X-c[0])+(a[0]-c[0])*(Z-c[2]))/k;
          if (i>-1e-6 && j>-1e-6 && i+j<1.000001) h=Math.max(h,i*a[1]+j*b[1]+(1-i-j)*c[1]);
        }
        sum+=w*(h===-Infinity?3:Math.min(8,Math.abs(h-o.ground-y)));n+=w;
      }
      if (n) l.miss=+(sum/n).toFixed(3);
    }
    if (hall) {
      const front=walls.filter(([look,w])=>look.wall===p.campus.wall && w.main && w.ground),long=front.reduce((n,[,w])=>n+w.len,0);
      if (long>20 && !front.some(([,,v])=>v.fields.some(f=>f.bay && (f.hi-f.lo)/f.fh>.98))) l.blind=Math.round(long);
      if (p.campus.vault && !p.campus.town && p.campus.use!=='rec' && !GYM.test(l.name) && (l.name || p.f.wid<=24)) l.arch=1;
      try {
        // Metres of a front with bare wall between the top of its windows and the eave over them.
        const h=p.parts || !M.hall?null:M.hall(p,t);
        if (h) {
          l.pitched=1;
          const low=h.pitch.solids.filter(s=>s.walls && !s.decor);let run=0;
          for (const e of h.edges) if (e.i===h.front?.i) {
            let now=0;
            for (let i=0;i<Math.floor(e.len);i++) {const [u,v]=p.reg.frame.local(...e.at(i+.5,-.3)),bare=Math.max(h.pitch.eave,...low.filter(s=>M.within(s,u,v)).map(s=>s.eave))-h.top(e)>2.5;now=bare?now+1:0;run=Math.max(run,now);}
          }
          if (run>=5) l.blank=run;
        }
      } catch (e) {l.fault=String(e.message).slice(0,80);}
    }
    lines.push(l);
  }
  return {lines,errors:drawn.meta.errors?.length ?? 0};
}

async function work() {
  const own=pathToFileURL(resolve(HERE,'../../../src/x.js')).href;
  registerHooks({
    resolve:(s,c,next)=>next(s,/^[a-z@]/i.test(s) && !/^(node|file|data):/.test(s)?{...c,parentURL:own}:c),
    // The one place where every kit hands over its roof: what it hands over is noted there.
    load(url,c,next) {const r=next(url,c);if (/\/gen\/buildings\/campus-kit\.js$/.test(url)) return {...r,source:String(r.source).replace('export function campusWall(look,w) {','export function campusWall(look,w) {const v=layWall(look,w);globalThis.__walls?.push([look,w,v]);return v;}\nfunction layWall(look,w) {')};
      return /\/gen\/buildings\/shell\.js$/.test(url)?{...r,source:String(r.source).replace(/(export function emitRoof\(sink,\{[^}]*\}\) \{)/,'$1globalThis.__roofs?.push({place,solids});')}:r;}
  });
  const versions=[];
  for (const root of args) {
    const at=p=>import(pathToFileURL(resolve(root,'src/gen/buildings',p)).href),[K,P,C,R,Y,S]=await Promise.all(['index.js','plan.js','campus-build.js','roof.js','poly.js','read.js'].map(at));
    versions.push({plan:K.planBuildings,draw:K.generateBuildings,hydrate:P.hydrate,hall:C.pitchedCampus,ridgeOf:R.ridgeOf,within:R.within,inside:Y.inside,samples:S.roofSamples});
  }
  const [pi,pn]=part.split('/').map(Number),sites=JSON.parse(readFileSync(join(inputs,'sites.json'),'utf8')).slice(0,count),result=[];
  for (const [i,s] of sites.entries()) {
    const file=join(inputs,s.q+'.json.gz');
    if (i%pn!==pi || !existsSync(file)) continue;
    const text=gunzipSync(readFileSync(file)).toString();
    result.push({q:s.q,place:s.name,by:versions.map(M=>measure(M,text,s))});
  }
  writeFileSync(out,JSON.stringify(result));
  process.exit(0);
}

const KINDS=['campus halls','offices','clubs, public','schools','flats, rows','shops, other','churches','homes','garages, sheds'];
const MEASURES=[['roofs > 2 m over the survey',l=>l.over>2],['roofs > 4 m over the survey',l=>l.over>4],['roof turned the short way over a long side',l=>Boolean(l.turned)],['front bare for 5 m or more under its eave',l=>Boolean(l.blank)],['front over 20 m without a window',l=>Boolean(l.blind)],['garage or shed as high as three storeys',l=>Boolean(l.tower)],['arched roof on a hall that is no gym',l=>Boolean(l.arch)]];

async function run() {
  if (args.length<2 || !existsSync(join(inputs,'sites.json'))) {console.error(`usage: node tools/look/roof-check.mjs <repo A> <repo B> [--inputs DIR]\nno inputs at ${inputs}: see docs/ROOF-CHECK.md`);process.exit(2);}
  const T0=Date.now(),dir=mkdtempSync(join(tmpdir(),'roof-check-')),files=Array.from({length:jobs},(_,i)=>join(dir,`${i}.json`));
  const codes=await Promise.all(files.map((f,i)=>new Promise(done=>spawn(process.execPath,[HERE,...args,'--inputs',inputs,'--sites',places,'--part',`${i}/${jobs}`,'--out',f],{stdio:['ignore','ignore','inherit']}).on('exit',done))));
  if (codes.some(Boolean)) {rmSync(dir,{recursive:true});console.error('a part failed');process.exit(2);}
  const sites=files.flatMap(f=>JSON.parse(readFileSync(f,'utf8')));
  rmSync(dir,{recursive:true});
  const names=args.map((a,i)=>String.fromCharCode(65+i)),rows=new Map();
  sites.forEach(s=>s.by.forEach((v,i)=>v.lines.forEach(l=>{const k=s.q+l.id;if (!rows.has(k)) rows.set(k,{place:s.place,q:s.q,by:[]});rows.get(k).by[i]=l;})));
  const all=[...rows.values()].filter(r=>r.by.filter(Boolean).length===args.length);
  args.forEach((a,i)=>console.log(`${names[i]} = ${a}`));
  console.log(`${sites.length} places, ${all.length} buildings, ${Math.round((Date.now()-T0)/1000)} s, errors ${args.map((_,i)=>sites.reduce((n,s)=>n+s.by[i].errors,0)).join(' | ')}\n`);
  const total=[];
  for (const [title,say] of MEASURES) {
    console.log(`${title}\n  ${'kind'.padEnd(16)}${'n'.padStart(6)}${names.map(n=>n.padStart(7)).join('')}`);
    const sum=args.map(()=>0);
    for (const kind of KINDS) {
      const of=all.filter(r=>r.by[0].kind===kind && (/^arched|window$/.test(title) || r.by.some(l=>l.sloped))),n=args.map((_,i)=>of.filter(r=>say(r.by[i])).length);
      n.forEach((v,i)=>{sum[i]+=v;});
      if (of.length && (n.some(Boolean) || /over the survey|turned/.test(title))) console.log(`  ${kind.padEnd(16)}${String(of.length).padStart(6)}${n.map(v=>String(v).padStart(7)).join('')}`);
    }
    console.log(`  ${'all'.padEnd(22)}${sum.map(v=>String(v).padStart(7)).join('')}\n`);
    total.push(sum);
  }
  console.log(`mean distance of the drawn roof from the survey, m; and buildings ${names.at(-1)} has over .3 m farther / nearer than ${names[0]}\n  ${'kind'.padEnd(16)}${'n'.padStart(6)}${names.map(n=>n.padStart(7)).join('')}   farther nearer`);
  let far=0,near=0;const mean=[];
  for (const kind of [...KINDS,'all']) {
    const of=all.filter(r=>(kind==='all' || r.by[0].kind===kind) && r.by.every(l=>l.miss!==undefined));
    if (!of.length) continue;
    const m=args.map((_,i)=>of.reduce((n,r)=>n+r.by[i].miss,0)/of.length),d=of.map(r=>r.by.at(-1).miss-r.by[0].miss);
    far=d.filter(v=>v>.3).length;near=d.filter(v=>v<-.3).length;mean.splice(0,9,...m);
    console.log(`  ${kind.padEnd(16)}${String(of.length).padStart(6)}${m.map(v=>v.toFixed(3).padStart(7)).join('')}${String(far).padStart(10)}${String(near).padStart(7)}`);
  }
  const worse=r=>{const [a,b]=[r.by[0],r.by.at(-1)];return Math.max((b.over ?? 0)>1?(b.over ?? 0)-Math.max(0,a.over ?? 0):0,b.turned && !a.turned?b.turned[1]:0,((b.miss ?? 0)-(a.miss ?? 0))*2,b.blank && !a.blank?3:0,b.blind && !a.blind?3:0,b.tower && !a.tower?b.tower-5:0,b.arch && !a.arch?3:0);};
  const list=all.map(r=>[worse(r),r]).filter(([w])=>w>.6).sort((a,b)=>b[0]-a[0]),say=l=>[l.over!==undefined && `over ${l.over}`,l.turned && `turned ${l.turned.join(' m wide, ')} m high`,l.miss!==undefined && `off ${l.miss}`,l.blank && `bare ${l.blank} m`,l.blind && `no window on ${l.blind} m`,l.tower && `${l.tower} m high`,l.arch && 'arched'].filter(Boolean).join(', ');
  console.log(`\n${names.at(-1)} worse than ${names[0]}: ${list.length} buildings${list.length>10 && !every?', the ten worst':''}`);
  for (const [,r] of every?list:list.slice(0,10)) {const b=r.by.at(-1);console.log(`  ${b.lat},${b.lon}  ${(b.name || '-').slice(0,36)} (${b.kind}; ${r.place.slice(0,36)})\n      ${names[0]}: ${say(r.by[0])}\n      ${names.at(-1)}: ${say(b)}`);}
  if (json) writeFileSync(json,JSON.stringify({repos:args,rows:all}));
  // Clearly worse: any count up by more than two and a tenth, or the roofs farther from the survey by a twentieth.
  const bad=total.some(s=>s.at(-1)>s[0]+2 && s.at(-1)>s[0]*1.1) || mean.at(-1)>mean[0]*1.05;
  console.log(bad?`\nWORSE: ${names.at(-1)} must not go out before these are looked at.`:`\nOK: ${names.at(-1)} is no worse than ${names[0]}.`);
  process.exit(bad?1:0);
}
await (part?work():run());
