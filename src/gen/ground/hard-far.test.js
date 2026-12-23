import test from 'node:test';
import assert from 'node:assert/strict';
import {farHard,finishOf} from './hard-far.js';
import {metres} from './pixels.js';

// A grey yard 120 m by 100 m beside a hall and a street, in green country, well inside a distant patch.
const inYard=(x,z)=>x>600 && x<720 && z>500 && z<600;
const picture=()=>({color(x,z,out=[0,0,0]) {const c=inYard(x,z)?[138,136,132]:[84,112,62];for (let k=0;k<3;k++) out[k]=c[k];return out;},ndvi:(x,z)=>inYard(x,z)?-.03:.38,nir:()=>null});

test('a coarse window of the picture is read at the middles of its own cells',()=>{
  const p=picture(),px=metres(p,[400,400,800,800],4);
  assert.deepEqual([px.cols,px.rows],[100,100]);
  for (let j=0;j<100;j++) for (let i=0;i<100;i++) assert.equal(px.r[j*100+i],inYard(400+(i+.5)*4,400+(j+.5)*4)?138:84);
  assert.notEqual(metres(p,[400,400,800,800]),px);
  assert.equal(metres(p,[400,400,800,800],4),px,'kept');
});

test('distant paving stands where the yard is, and nowhere else',()=>{
  const hall={outer:[[600,440],[720,440],[720,496],[600,496]],holes:[],box:[600,440,720,496],area:6720};
  const works={kind:'industrial',subtype:'developed',outer:[[560,400],[780,400],[780,640],[560,640]],holes:[],box:[560,400,780,640]};
  const vectors={zones:[works],nearBuildings:[hall],built:[hall],water:[],farmland:[],woods:[],land:[],sand:[],wetland:[],golf:[],pitches:[]};
  const out=farHard({imagery:picture(),vectors,region:{arid:false}},[0,0,1024,1024],{shade:()=>[.1,.1,.1],taken:(x,z)=>z>604 && z<612?2:0});
  assert.ok(out);
  const {points:p,index}=out;
  let inside=0,all=0;
  for (let k=0;k<index.length;k+=3) {
    const [a,b,c]=[0,1,2].map(q=>[p[index[k+q]*2],p[index[k+q]*2+1]]),area=Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/2;
    all+=area;
    if (inYard((a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3)) inside+=area;
  }
  assert.ok(inside>.8*120*100,`${inside} m² of the yard`);
  assert.ok(all-inside<.1*120*100,`${all-inside} m² beyond it`);
});

test('a distant yard has one finish, whatever glares or stands on it',()=>{
  // Two yards of asphalt, the first with a white truck and a pale edge in the picture.
  const cols=40,rows=20,size=cols*rows,kept=new Uint8Array(size),makes=[0,1,2,3].map(()=>new Float32Array(size)),light=new Float32Array(size);
  for (let j=2;j<18;j++) for (let i=2;i<38;i++) {
    if (i>=18 && i<22) continue;
    const o=j*cols+i,pale=i<18 && (i<4 || i>8 && i<11 && j>8 && j<11);
    kept[o]=1;makes[pale?1:0][o]=.8;light[o]=pale?.2:i<18?.08:.12;
  }
  const finish=finishOf(kept,makes,{cols,rows,at:i=>[light[i],light[i],light[i]]});
  const left=new Set(),right=new Set();
  for (let j=1;j<19;j++) {for (let i=1;i<=18;i++) left.add(finish(i,j)[0].toFixed(3));for (let i=21;i<39;i++) right.add(finish(i,j)[0].toFixed(3));}
  assert.deepEqual([...left],['0.080']);
  assert.deepEqual([...right],['0.120']);
  assert.equal(finish(cols+6,5),null,'away from any yard');
});
