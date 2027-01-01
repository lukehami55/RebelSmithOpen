import test from 'node:test';
import assert from 'node:assert/strict';
import {solid,envelope,planeAt,heightAt,within} from './roof.js';
import {gableWalls} from './massroof.js';
import {placement} from './shell.js';
import {Sink} from './mesh.js';

test('the roofs of one hall leave no loose boards over or under each other, and no gap',()=>{
  const over=[.5,.5,.5,.5],half=(v0,v1,rise,eave)=>solid({rect:[0,v0,30,v1],eave,slope:.4,axis:'v',type:'shed',rise,over});
  const ridge=[half(0,8,1,6),half(8,16,3,6.25)],gable=[solid({rect:[0,0,40,12],eave:5,slope:.5,axis:'u',type:'hip',hip:[true,true],over}),solid({rect:[30,-6,40,18],eave:5,slope:.3,axis:'u',type:'gable',over})];
  const inP=(g,u,v)=>{let c=false;g.forEach(([a,b],i)=>{const [x,y]=g[(i+1)%g.length];if (b>v!==y>v && u<(x-a)*(v-b)/(y-b)+a) c=!c;});return c;};
  for (const solids of [ridge,gable]) {
    const pieces=envelope(solids,true);
    for (let u=.13;u<40;u+=.71) for (let v=-5.9;v<18;v+=.37) {
      const own=solids.filter(s=>within(s,u,v)),at=pieces.filter(q=>inP(q.poly,u,v));
      if (!own.length) continue;
      // Where a higher roof hangs over, there are two.
      assert.equal(at.filter(q=>Math.abs(planeAt(q.plane,u,v)-Math.max(...own.map(s=>heightAt(s,u,v))))<.01).length,1,`${u} ${v}`);
    }
  }
  const on=(solids,i,u,v,flush)=>envelope(solids,flush).some(q=>q.solid===i && inP(q.poly,u,v));
  // The upper half roof stands a hand higher: its edge does not run on over the ridge.
  assert.ok(on(ridge,1,15,7.8,false) && !on(ridge,1,15,7.8,true));
  // Two roofs end in one wall: the eave of the lower does not hang across the gable of the higher.
  assert.ok(on(gable,0,40.3,6.1,false) && !on(gable,0,40.3,6.1,true));
  // What hangs over open ground stays.
  assert.ok(on(ridge,0,15,-.3,true) && on(ridge,1,15,16.3,true) && on(gable,0,15,-.3,true) && on(gable,1,40.3,1,true));
});

test('a low step between two roofs of a hall is shut with roofing, a high one with wall, and neither stays open',()=>{
  const over=[.5,.5,.5,.5],half=(v0,v1,rise,eave)=>solid({rect:[0,v0,30,v1],eave,slope:.4,axis:'v',type:'shed',rise,over});
  const shut=(step,roof)=>{
    const sink=new Sink(),solids=[half(0,8,1,6),half(8,16,3,6+step)],m2={};
    gableWalls(sink,placement({world:(u,v)=>[u,v],dir:(u,v)=>[u,v]},0),{solids,eave:6},{code:1,colour:[.4,.2,.1],seed:3,roof});
    for (const {material,position:p,index:q} of sink.output().meshes) for (let i=0;i<q.length;i+=3) {
      const at=k=>[p[q[i+k]*3],p[q[i+k]*3+1],p[q[i+k]*3+2]],[a,b,c]=[at(0),at(1),at(2)];
      if ([a,b,c].every(w=>Math.abs(w[2]-8)<.01)) m2[material]=(m2[material] ?? 0)+Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/2;
    }
    return m2;
  },roof={roof:[.2,.2,.2],roofCode:2};
  const low=shut(.6,roof),high=shut(1.6,roof),plain=shut(.6,null);
  assert.ok(low.bldgRoof>17.5 && !low.bldgWall,JSON.stringify(low));
  assert.ok(high.bldgWall>47 && !high.bldgRoof,JSON.stringify(high));
  assert.ok(plain.bldgWall>17.5 && !plain.bldgRoof,JSON.stringify(plain));
});
