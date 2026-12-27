import test from 'node:test';
import assert from 'node:assert/strict';
import {playProfile} from './play.js';
import {readSurvey,kindOf} from '../../gen/recreation/read-play-survey.js';
import {planPlayground} from '../../gen/recreation/plan-playground.js';
import {readPlayground} from '../../gen/recreation/read-playground.js';

const ring=[[-20,-14],[20,-14],[20,14],[-20,14]];
/** Returns of a survey: a grid of ground hits, and whatever is added. */
function survey(...things) {
  const at=[];
  for (let x=-26;x<26;x+=.7) for (let z=-20;z<20;z+=.7) at.push([x+.1,z+.1,.02]);
  for (const t of things) at.push(...t);
  return {n:at.length,x:at.map(p=>p[0]),z:at.map(p=>p[1]),hag:at.map(p=>p[2])};
}
const beam=(x,z,length,h=2.4)=>Array.from({length:Math.round(length/.6)+1},(_,k)=>[x+k*.6,z+(k%2)*.1,h]);
const box=(x,z,w,d,h,step=.6)=>{const o=[];for (let i=0;i<=w;i+=step) for (let j=0;j<=d;j+=step) o.push([x+i,z+j,typeof h==='function'?h(i,j):h]);return o;};
const tower=(x,z)=>box(x,z,6,4,(i,j)=>i<3?1.4+(j>2?1.2:0):.7+i*.1);

test('a swing beam is a thin even line at head height, and its length is measured',()=>{
  const p=playProfile(survey(beam(-15,6,9)),ring,2);
  assert.equal(p.beams.length,1);
  assert.ok(Math.abs(p.beams[0].long-9)<.7 && Math.abs(p.beams[0].x+10.5)<.4 && Math.abs(p.beams[0].z-6)<.3);
  assert.ok(Math.abs(p.beams[0].ux)>.99);
  assert.equal(p.groups.length,0);
});

test('the edge of a roof is no beam, and a roof on posts reads as shade',()=>{
  const p=playProfile(survey(box(-4,-4,8,7,3.4)),ring,2),r=readSurvey(p);
  assert.equal(p.beams.length,0);
  assert.equal(kindOf(p.groups[0]).kind,'canopy');
  assert.equal(r.canopies.length,1);
  // Nobody shades bare ground.
  assert.equal(r.wishes[0].kind,'structure');
});

test('trees are not equipment, and neither is what stands under them',()=>{
  const p=playProfile(survey(box(-10,-10,9,9,(i,j)=>7+(i+j)%3),box(-8,-8,3,3,1.5)),ring,2);
  assert.ok(p.shade>.05);
  assert.ok(p.groups.every(g=>kindOf(g)===null));
  assert.equal(readSurvey(p),null);
});

test('without the ground under it no height is believed',()=>{
  const all=survey(tower(0,0)),p=playProfile({...all,hag:all.hag.map(h=>h+1.7)},ring,2);
  assert.ok(p.seen<.1);
  assert.equal(readSurvey(p),null);
});

const pad=(profile,extra={})=>({region:{},bounds:[-128,-128,128,128],vectors:{landmarks:[],paths:[]},imagery:null,lidar:{grounds:profile?{1:profile}:{}},...extra});
const plan=profile=>planPlayground(readPlayground(pad(profile),{id:1,outer:ring,holes:[]}));
const centre=l=>[l.reduce((s,p)=>s+p.x,0)/l.length,l.reduce((s,p)=>s+p.z,0)/l.length];

test('a playground is built from what the survey saw, where it saw it, and nothing is added',()=>{
  const p=playProfile(survey(beam(-15,8,9),tower(4,-6)),ring,2),r=plan(p),swings=r.pieces.filter(q=>/play\.swing/.test(q.kind)),decks=r.pieces.filter(q=>q.kind==='play.deck');
  assert.equal(swings.length,3);
  const [sx,sz]=centre(swings),[dx,dz]=centre(decks);
  assert.ok(Math.hypot(sx+10.5,sz-8)<1,`swings at ${sx},${sz}`);
  assert.ok(Math.hypot(dx-7,dz+4)<2.5,`decks at ${dx},${dz}`);
  assert.deepEqual(Object.keys(r.counts).sort(),['structure','swing']);
  assert.deepEqual(r.home,[0,0]);
});

test('no swings where the survey saw none; the usual arrangement only where there is no survey to go by',()=>{
  const bare=plan(null),seen=plan(playProfile(survey(tower(-3,-2)),ring,2));
  assert.ok(bare.pieces.some(q=>/play\.swing/.test(q.kind)));
  assert.ok(!seen.pieces.some(q=>/play\.swing/.test(q.kind)));
});

test('a fence round the outline is seen as one, and a bare outline as none',()=>{
  const line=[];
  for (let i=0;i<ring.length;i++) {const a=ring[i],b=ring[(i+1)%4],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for (let t=0;t<l;t+=.8) line.push([a[0]+(b[0]-a[0])*t/l,a[1]+(b[1]-a[1])*t/l,1.2]);}
  const fenced=readSurvey(playProfile(survey(line,tower(-3,-2)),ring,2)),open=readSurvey(playProfile(survey(tower(-3,-2)),ring,2));
  assert.ok(fenced.fenced && Math.abs(fenced.fenced.height-1.2)<.15);
  assert.equal(open.fenced,false);
});

test('a row of returns with things standing close on either side is no swing',()=>{
  const at=(extra)=>readSurvey(playProfile(survey(beam(-15,8,6),tower(4,-6),extra),ring,2)).wishes.filter(w=>w.kind==='swing').length;
  assert.equal(at([]),1);
  assert.equal(at(box(-14,10,4,1,1.6)),0);
});

test('swings alone get a structure where one could hide from the survey, or where the ground is large',()=>{
  const small=[[-16,2],[6,2],[6,14],[-16,14]],structures=(q,outer)=>planPlayground(readPlayground(pad(q),{id:1,outer,holes:[]})).pieces.filter(a=>a.kind==='play.deck' || a.kind==='play.steelSlide').length;
  const p=playProfile(survey(beam(-15,8,9)),small,2);
  assert.equal(structures(p,small),0);
  assert.ok(structures({...p,shade:.3},small)>0);
  assert.ok(structures(playProfile(survey(beam(-15,8,9)),ring,2),ring)>0);
});
