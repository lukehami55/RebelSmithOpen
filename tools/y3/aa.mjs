// S4 check: does road paint alias or blur at 25–150 m? At each driver pose, renders a short creep (camera steps forward) twice in
// one synchronous block (nothing moves between): once as the game draws it (pixel ratio 1, MSAA) and once supersampled 3× (then
// box-filtered back to 1280×800) as the reference. Saves frames as PNG; tools/y3/aa.py scores the far-road band.
//   node tools/y3/aa.mjs [--places basslake,nwblvd,zachary] [--look islands,wear] [--steps 6] [--stride .15] [--nobuild]
import {mkdir,writeFile} from 'node:fs/promises';
import {session,open,pose,still,PLACES} from './shoot.mjs';
const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1];};
const out='work/y3/aa';
await mkdir(out,{recursive:true});
const s=await session();
try {
  for (const place of arg('places','basslake,nwblvd,zachary').split(',')) {
    const {page,P}=await open(s,place,{look:arg('look','islands,wear')});
    await pose(page,P,P.poses.driver);
    await still(page,2500);
    const r=await page.evaluate(({steps,stride})=>{
      const R=window.rebel,{renderer,camera,view}=R,gl=renderer.getContext(),W=1280,H=800;
      const fwd=new R.THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);fwd.y=0;fwd.normalize();
      const p0=camera.position.clone(),ratio0=renderer.getPixelRatio();
      const row=d=>{const v=p0.clone().addScaledVector(fwd,d);v.y=R.world.groundAt(v.x,v.z)?.y ?? p0.y-1.6;v.project(camera);return Math.round((1-v.y)/2*H);};
      const grab=k=>{
        const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,px=new Uint8Array(w*h*4);
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);
        const img=new ImageData(W,H),f=w/W;
        for (let y=0;y<H;y++) for (let x=0;x<W;x++) {
          const o=(y*W+x)*4;let r=0,g=0,b=0;
          for (let j=0;j<f;j++) for (let i=0;i<f;i++) {const q=((h-1-(y*f+j))*w+x*f+i)*4;r+=px[q];g+=px[q+1];b+=px[q+2];}
          img.data[o]=r/(f*f);img.data[o+1]=g/(f*f);img.data[o+2]=b/(f*f);img.data[o+3]=255;
        }
        const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').putImageData(img,0,0);return c.toDataURL('image/png');
      };
      const frames={x1:[],x3:[]};
      for (let k=0;k<steps;k++) {
        camera.position.copy(p0).addScaledVector(fwd,k*stride);camera.updateMatrixWorld();
        for (const [key,ratio] of [['x1',1],['x3',3]]) {
          renderer.setPixelRatio(ratio);renderer.setSize(W,H,false);
          view.render();frames[key].push(grab(k));
        }
      }
      renderer.setPixelRatio(ratio0);renderer.setSize(W,H,false);camera.position.copy(p0);
      return {frames,band:{d25:row(25),d50:row(50),d100:row(100),d150:row(150)}};
    },{steps:Number(arg('steps','6')),stride:Number(arg('stride','.15'))});
    for (const key of ['x1','x3']) for (const [k,url] of r.frames[key].entries())
      await writeFile(`${out}/${place}-${key}-${k}.png`,Buffer.from(url.split(',')[1],'base64'));
    await writeFile(`${out}/${place}-band.json`,JSON.stringify(r.band));
    console.log(place,JSON.stringify(r.band));
    await page.close();
  }
} finally {await s.close();}
