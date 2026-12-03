import {Model} from '../recreation/model.js';
import {fieldModels,cropBundle} from './models-field.js';
import {airModels} from './models-air.js';
import {siteModels} from './models-site.js';

// Rows are long enough for the ground and the dissolve to change between the
// ends. Mark their matte vertices in the existing finish channel. All other
// pieces sharing the factory material retain the normal instance-origin fade.
const rowMaterials=new WeakSet();
function rowPart(part) {
  const uv=part.geometry.attributes.uv;
  for (let i=0;i<uv.count;i++) uv.setY(i,-1);
  const material=part.material;
  if (!material || rowMaterials.has(material)) return part;
  rowMaterials.add(material);
  const compile=material.onBeforeCompile,key=material.customProgramCacheKey.bind(material);
  material.onBeforeCompile=function(shader,renderer) {
    compile.call(this,shader,renderer);
    shader.vertexShader=shader.vertexShader
      .replace('#include <project_vertex>','if (uv.y<-.5) transformed.y+=position.z*aVariant.y;\n#include <project_vertex>')
      .replace('vec3 at=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;',
        'vec3 at=(modelMatrix*instanceMatrix*vec4(uv.y<-.5?transformed:vec3(0.),1.)).xyz;')
      .replace('if (vDissolve<=0.)','if (uv.y>=-.5 && vDissolve<=0.)');
  };
  material.customProgramCacheKey=()=>key()+'|ruralRow';
  return part;
}

export function createRuralPrototypes({make}) {
  const out={};
  for (const [name,build] of Object.entries({...fieldModels,...airModels,...siteModels})) {
    const m=new Model();build(m);
    const crop=/^(corn|soybean|grain|cotton|vegetable|sorghum|plasticulture|bare|hay)(B|End)?$/.test(name);
    const range=crop || name.startsWith('vine')?125:name.startsWith('veteran')?195:/pivot|airliner|beacon|grainBin|rubble|jettyLight|businessJet/.test(name)?560:/Wing|twin|windmill|mausoleum/.test(name)?360:180;
    const prototype=make(m.build(),range,!crop);
    if (crop) {
      const [,kind,suffix]=name.match(/^(corn|soybean|grain|cotton|vegetable|sorghum|plasticulture|bare|hay)(B|End)?$/);
      const far=new Model();cropBundle(far,kind,0,false,suffix==='End');
      prototype.parts=[rowPart(make(far.build(),125,false)),rowPart(make(prototype.geometry,100,false))];
    }
    if (name==='pivotSpan' || name==='veteranRow') prototype.wire=true;
    out['rural.'+name]=prototype;
  }
  return out;
}
