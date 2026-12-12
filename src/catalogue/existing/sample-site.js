import {makeFrame,region,cut} from '../../gen/recreation/geometry.js';
import {assemble,surfaceAttributes} from '../../gen/recreation/assemble.js';
import {meshRegion,surfacePacket} from '../../gen/ground/mesh.js';
import {packets} from './descriptor.js';

const layers='roads paths rails water streams woods land zones parking pitches pools playgrounds farmland wetland sand golf crossings stops signals treeRows landmarks trees buildings nearBuildings grounds built places sites discGolf'.split(' ');
const zero=()=>0;
export function site(half=128) {
  const bounds=[-half,-half,half,half],padded=bounds.map((v,i)=>v+(i<2?-64:64)),side=(half+64)/2+1;
  return {key:'sample',tx:0,tz:0,bounds,padded,seed:1,origin:{},region:{biome:'midwest',warm:false,arid:false,palms:false,snow:true},
    vectors:Object.fromEntries(layers.map(k=>[k,[]])),height:zero,rawHeight:zero,far:zero,surfaceAt:()=>'ground',clearance:()=>12,
    imagery:null,lidar:null,dem:{bounds:padded,step:4,side,heights:new Float32Array(side*side)}};
}
export const frame=(length,width)=>makeFrame(0,0,1,0,length/2,width/2);
export function rectangle(length,width,x=0,z=0) {
  const box=[x-length/2,z-width/2,x+length/2,z+width/2];
  return {id:'sample',outer:[[box[0],box[1]],[box[2],box[1]],[box[2],box[3]],[box[0],box[3]]],holes:[],box,area:length*width};
}
export function road(points,extra={}) {
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
  return {id:'street',points,cls:'residential',service:'',link:false,oneway:0,bridge:false,level:0,surface:'',name:'Oak',
    box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],...extra};
}
export const emptyRecipe=()=>({kind:'sample',id:'sample',regions:[],pieces:[],paint:[],fences:[]});
export function recipePreview(list,tile=site()) {
  const recipes=Array.isArray(list)?list:[list],out=packets(assemble(recipes,tile)),covered=[];
  // The ground stage owns these flat finishes. Subtract earlier cuts (e.g. green inside collar).
  for(const r of recipes) for(const g of r.regions ?? []) {
    if(g.kind==='pool') continue;
    const patches=r.kind==='golf'&&covered.length?cut(g,...covered):[g];
    for(const p of patches) {
      const geo=meshRegion(region(p),tile.bounds,8),mesh=surfacePacket(geo,'recSurface',{height:zero,normal:()=>{}});
      if(mesh) out.meshes.push(Object.assign(mesh,surfaceAttributes(g.finish,mesh.position.length/3,0,mesh.position)));
    }
    if(r.kind==='golf') covered.push(g);
  }
  return out;
}
