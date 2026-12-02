import oak from '../vendor/ez-tree/oak.json' with {type:'json'};
import aspen from '../vendor/ez-tree/aspen.json' with {type:'json'};
import pine from '../vendor/ez-tree/pine.json' with {type:'json'};
import {TreeGeometry} from '../vendor/ez-tree/tree-geometry.js';

const forms=[oak,aspen,{...oak,seed:53201},pine];
const lods=[
  {sectionStride:1,segmentFactor:.78,leafStride:1,leafScale:1.16},
  {sectionStride:2,segmentFactor:.63,branchStride:2,leafStride:5,leafScale:2.15,billboard:'single'},
  {sectionStride:4,segmentFactor:.47,branchStride:6,leafStride:17,leafScale:3.20,billboard:'single'},
];

export function buildTreeForms(dimensions) {
  return dimensions.map(({height,radii},index)=>{
    const preset=forms[index];
    const generator=new TreeGeometry({...preset,leaves:{...preset.leaves,roundedNormals:true}});
    const lod=lods.map(detail=>generator.createGeometry(detail));
    const crown=lod[0].leaves;
    crown.computeBoundingBox();
    const {min,max}=crown.boundingBox.clone();
    const scale=[radii[0]/Math.max(-min.x,max.x),height/max.y,radii[1]/Math.max(-min.z,max.z)];
    return lod.map(({branches,leaves},level)=>[branches,leaves].map((geometry,part)=>{
      if (level>0 && part===1) {
        // Larger sprays replace skipped cards. Keep the outer crown envelope
        // at every distance so the haze or camera doesn't reveal a new tree.
        const vertices=geometry.attributes.position;
        for (let i=0;i<vertices.count;i++) {
          vertices.setXYZ(i,
            Math.max(min.x,Math.min(vertices.getX(i),max.x)),
            Math.max(min.y,Math.min(vertices.getY(i),max.y)),
            Math.max(min.z,Math.min(vertices.getZ(i),max.z)));
        }
      }
      geometry.scale(...scale);
      const parts=geometry.attributes;
      return {
        position:parts.position.array,normal:parts.normal.array,uv:parts.uv.array,index:geometry.index.array,
      };
    }));
  });
}
