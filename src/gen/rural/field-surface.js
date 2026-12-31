import {distanceInside,fillPolygon,makeGrid} from '../vegetation/raster.js';
import {clamp,inside} from './layout.js';

// Annual crops. The sampler follows the parcel, including its holes, outside the
// current tile. Never use a tile average or a clipped tile edge as a headland.
export function fieldSurface(tile,fields) {
  const plots=fields.filter(o=>!o.dormant && /^(corn|soybean|cotton|sorghum|vegetable|grain|rice|sugarcane|farmland)$/.test(o.crop));
  if (!plots.length) return null;
  const grid=makeGrid(tile.bounds.map((v,i)=>v+(i<2?-16:16)),1);
  const owner=new Uint16Array(grid.size),edge=new Uint8Array(grid.size);
  for (let i=plots.length-1;i>=0;i--) {
    const {outer,holes=[]}=plots[i].shape;
    fillPolygon(grid,owner,[outer,...holes],i+1);
  }
  for (let k=0;k<owner.length;k++) {
    const p=owner[k];
    if (p && owner[k-1]===p && owner[k+1]===p && owner[k-grid.width]===p && owner[k+grid.width]===p) edge[k]=1;
  }
  const distance=distanceInside(edge,grid.width,grid.height,1,10);
  const nodes=new Map(),rgb=[0,0,0],photo=tile.imagery;
  const left=Math.floor(grid.w/8),top=Math.floor(grid.n/8);
  const width=Math.ceil(grid.e/8)-left+1,height=Math.ceil(grid.s/8)-top+1;
  // Most field tiles have one parcel. Its samples fit in a small dense
  // array, avoiding four map lookups per cover pixel and row bundle.
  const single=plots.length===1?new Float64Array(width*height).fill(NaN):null;
  const rows=plots.map(f=>!f.circle && f.across>0 && f.across<=2.55?
    [Math.round(f.yaw*180/Math.PI),Math.round(f.across*100)]:null);
  // Measure a bounded contrast, never copy photo colours. Exclude black
  // shadows, blown highlights and pixels from neighbouring parcels.
  function sample(id,i,j) {
    const key=((id-1)*height+j-top)*width+i-left;
    if (!single && nodes.has(key)) return nodes.get(key);
    let sum=0,count=0;
    for (const [a,b] of [[0,0],[3,1],[-3,-1],[1,-3],[-1,3]]) {
      const x=i*8+a,z=j*8+b;
      if (!inside(plots[id-1].shape,x,z)) continue;
      const c=photo.color(x,z,rgb);
      if (!c || c[1]<42 || c[1]>219) continue;
      const fresh=(c[1]-c[0])/Math.max(60,c[1]);
      sum+=clamp((fresh-.14)*2.8+(108-c[1])*.007,-1,1);
      count++;
    }
    const value=count?sum/count:0;
    if (single) single[key]=value;
    else nodes.set(key,value);
    return value;
  }
  function vigor(id,x,z,d) {
    let value=0;
    // (A picture of bare soil tells nothing of how well what is sown there grows.)
    if (photo?.color && !plots[id-1].unread) {
      const i=Math.floor(x/8),j=Math.floor(z/8),a=x/8-i,b=z/8-j;
      if (single) {
        const k=(j-top)*width+i-left;
        if (Number.isNaN(single[k])) sample(id,i,j);
        if (Number.isNaN(single[k+1])) sample(id,i+1,j);
        if (Number.isNaN(single[k+width])) sample(id,i,j+1);
        if (Number.isNaN(single[k+width+1])) sample(id,i+1,j+1);
        value=(single[k]*(1-a)+single[k+1]*a)*(1-b)+(single[k+width]*(1-a)+single[k+width+1]*a)*b;
      } else {
        value=(sample(id,i,j)*(1-a)+sample(id,i+1,j)*a)*(1-b)
          +(sample(id,i,j+1)*(1-a)+sample(id,i+1,j+1)*a)*b;
      }
    }
    // A healthier stand grows closer to its boundary. Use the same
    // interpolated evidence for the near plants and the distant ground.
    if (d>=8) return value;
    const edge=d+value*1.2;
    return clamp(value-.48*Math.max(0,1-edge/6)-.32*Math.max(0,1-Math.abs(edge-4)/1.5),-1,1);
  }
  return {
    at(x,z) {
      const k=grid.index(x,z);
      return owner[k]?vigor(owner[k],x,z,distance[k]):0;
    },
    mark({bounds:[w,n,e],size,data}) {
      const plane=size*size*4,cell=(e-w)/size;
      if (data.length<plane*4) return;
      for (let j=0,o=0;j<size;j++) for (let i=0;i<size;i++,o+=4) {
        const x=w+(i+.5)*cell,z=n+(j+.5)*cell,k=grid.index(x,z),id=owner[k];
        if (!id || data[plane+o+3]<100) continue;
        const row=rows[id-1],d=distance[k],m=3*plane+o;
        const wet=2*plane+o;
        data[wet]=clamp(Math.round(data[wet]+vigor(id,x,z,d)*70),0,255);
        // Without a trunk the two unused offset bytes hold whole degrees
        // and centimetres. Zero pitch means no known straight planting.
        if (!data[m+2] && row) {
          data[m]=row[0];
          data[m+1]=row[1];
        }
      }
    },
  };
}

// Read the discrete row parameters without interpolating bearings. The pitch
// and zero phase are the ones used in fieldRuns. Filter across the rows only:
// at a grazing angle the pixel footprint along the row may be very long.
export const FIELD_SURFACE=`
    if (B.w>.02) {
      float rowContrast=0.;
      if (coverMarks>0.) {
        vec2 texel=(w-coverBox.xy)*coverBox.zw*coverMarks;
        ivec2 cell=ivec2(clamp(floor(texel),vec2(0.),vec2(coverMarks-1.)));
        vec3 row=floor(texelFetch(cover,ivec3(cell,3),0).rgb*255.+.5);
        if (row.b==0. && row.g>0.) {
          float angle=row.r*.01745329252;
          vec2 normalRow=vec2(cos(angle),-sin(angle))*(100./row.g);
          float across=dot(w,normalRow);
          float widthRow=abs(dot(gDx,normalRow))+abs(dot(gDy,normalRow));
          rowContrast=cos(6.2831853*across)*(1.-smoothstep(.17,.65,widthRow));
        }
      }
      // Fields keep their own year (render/season-climate.js cropYear): green, tan as they ripen, then stubble and litter over the soil, thin
      // or ploughed in on some land and thick on other, and bare earth about sowing. The change from land to land is slow, for the far
      // country, which knows no parcels, to agree with the near.
      vec3 cStraw=vec3(.268,.234,.158)*mix(.84,1.12,patchy)*mix(.94,1.06,broad);
      cCrop=mix(cCrop,cStraw*vec3(.92,.9,.86),uCrop.y)*(1.+.19*rowContrast);
      float gKept=mix(.6,.98,smoothstep(.3,.56,gNoise(w*.0043+3.)))*uCrop.z;
      // Close by the litter is pale husks and stalks lying across dark ground.
      float gHusk=max(length(gDx),length(gDy));
      if (gHusk<.07 && gKept>0.) cStraw*=1.+(smoothstep(.42,.74,gNoise(w*vec2(9.,13.)+gNoise(w*3.)*2.))*1.15-.42)*(1.-smoothstep(.02,.07,gHusk));
      // Worked soil is greyer than the clods and cut banks the palette's earth is of.
      vec3 cBare=mix(mix(dot(pal[4],vec3(.3,.6,.1))*vec3(1.05,1.,.84),pal[4],.35)*mix(.87,1.07,macro),cStraw*(1.+.34*rowContrast),gKept);
      cCrop=mix(cBare,cCrop,.13*(1.-max(uCrop.y,uCrop.z))+(.87+.13*max(uCrop.y,uCrop.z))*uCrop.x);
    }`;
