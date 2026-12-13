import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {pieces,INFECTED_PARS} from './infected.js';

const tar=0x191e1e,canvas=0x41413b,rubber=0x2e2e2c,rust=0x873120,steel=0x837667,
  paint=0xb36127,brass=0xb29052,tape=0xdbcca0,hot=0xff1d02,glass=0x201412;
const sides=[-1,1],pi=Math.PI;
function hose(add,path,r,tint) {
  const spline=new T.CatmullRomCurve3(path.map(q=>new T.Vector3(...q)));
  add(new T.TubeGeometry(spline,18,r,7,false),tint,0,0,0);
}

// Bone-space shell: tucked hood, burnt peak and a cracked visor. The lit
// faces lie behind the ribs, so the glow occludes correctly at oblique angles.
export function cinderHood() {
  const {parts,pad,add}=pieces();
  add(new T.SphereGeometry(1,23,13).scale(.123,.168,.149),rubber,0,-.068,.002);
  add(new T.SphereGeometry(1,24,10,0,pi*2,0,1.69).scale(.137,.125,.157),rust,0,-.009,.002,-.08);
  add(new T.CylinderGeometry(.138,.152,.018,28).scale(1,1,1.26),tar,0,-.021,.015,-.08);
  add(new T.CylinderGeometry(.153,.155,.009,28).scale(1,1,1.26),paint,0,-.016,.016,-.08);
  for(const s of sides) {
    add(new T.SphereGeometry(1,14,9,0,pi*2,0,1.51).scale(.011,.121,.156),paint,.046*s,-.008,0,-.08);
    pad(tape,s*.098,.018,.091,.062,.023,.008,0,s*.82);
    pad(tar,s*.124,-.066,.042,.034,.099,.081,.13);
    for(const [r,c,x] of [[.032,steel,.141],[.023,tar,.15],[.009,brass,.16]])
      add(new T.CylinderGeometry(r,r,.014,16),c,s*x,-.058,.054,0,0,pi/2);
    pad(rubber,.087*s,-.102,.114,.033,.14,.074,-.24,.38*s,.23*s);
    pad(steel,.097*s,-.079,.126,.021,.024,.05,-.24,.38*s);
  }
  add(new RoundedBoxGeometry(.213,.112,.066,2,.033),tar,0,-.071,.12,-.09);
  add(new RoundedBoxGeometry(.194,.088,.051,2,.024),steel,0,-.073,.137,-.09);
  add(new RoundedBoxGeometry(.184,.079,.052,2,.021),glass,0,-.073,.141,-.09);
  for(const s of sides) {
    pad(hot,.044*s,-.076,.169,.054,.009,.003,-.08,0,.14*s);
    pad(hot,.041*s,-.076,.17,.017,.015,.003,-.08,0,.14*s);
    for(let i=0;i<3;i++) pad(tar,s*(.027+i*.018),-.073,.173,.004,.068,.006,-.09,0,s*.2);
  }
  hose(add,[[.08,-.047,.171],[.058,-.064,.174],[.064,-.081,.176],[.04,-.108,.174]],.0018,0xc1af8b);
  add(new RoundedBoxGeometry(.138,.096,.075,2,.025),rubber,0,-.145,.111,-.23);
  for(let j=-2;j<=2;j++) pad(steel,j*.019,-.141,.151,.005,.062-.007*Math.abs(j),.006,-.24);
  for(let i=0;i<6;i++) {
    const r=i>3?.037:.041;
    add(new T.CylinderGeometry(r,r,.011,18),i%2?tar:paint,-.065,-.148,.132+i*.01,1.32,-.36);
  }
  pad(brass,0,.019,.156,.062,.056,.016,-.12);
  for(let j=-1;j<=1;j++) pad(tar,j*.014,.019,.166,.008,.036,.005,-.12,0,-.21);
  return parts;
}

export function cinderMantle() {
  const {parts,pad,add}=pieces();
  // Heavy canvas bib. Pad the outside, leaving the centre of the neck
  // open so a head turn doesn't drag the chest with it.
  add(new RoundedBoxGeometry(.398,.394,.336,2,.102),canvas,0,.107,.2,-.1);
  for(let j=0;j<3;j++)
    add(new T.TorusGeometry(.134+.013*j,.029,7,25).scale(1,1.07,1),j===1?paint:tar,
      0,.34-.03*j,.219,pi/2,0,-.08);
  for(const s of sides) {
    const x=s*.139;
    pad(tar,x,.144,.354,.06,.342,.04,-.11,0,-.15*s);
    pad(paint,x,.188,.376,.039,.192,.012,-.11,0,-.15*s);
    pad(steel,x,.091,.385,.061,.062,.017,-.11,0,-.15*s);
    pad(tar,x,.091,.396,.042,.036,.009,-.11,0,-.15*s);
    for(let j=0;j<3;j++) {
      const r=.078-.006*j;
      add(new RoundedBoxGeometry(.151,.109,.286,2,.041),j===0?rust:rubber,
        s*(.176+.025*j),.263-j*.051,.204,-.05,0,-s*(.32+j*.11));
      pad(j===1?tape:steel,s*(.199+.027*j),.271-j*.051,.343,.078,.018,.01,0,s*.23,-s*.42);
      add(new T.SphereGeometry(.011,8,6),brass,s*(.175+.024*j),.274-j*.051,.35);
      add(new T.CylinderGeometry(r,r,.059,18),tar,.086*s,.048+.144*j,-.064);
    }
    add(new T.CapsuleGeometry(.068,.303,6,16),s>0?paint:steel,.086*s,.152,-.066);
    for(const y of [.048,.243]) add(new T.CylinderGeometry(.073,.073,.029,18),tar,.086*s,y,-.066);
    pad(brass,.086*s,.389,-.066,.057,.057,.048);
  }
  for(let j=0;j<4;j++) {
    pad(j===1?paint:tar,0,.175-j*.039,.376,.218,.037,.052,-.13);
    pad(j===1?tape:steel,.004,.18-j*.039,.406,.199,.005,.008);
  }
  for(const [r,z,col] of [[.055,.398,tar],[.048,.412,brass],[.042,.424,0xc59e6b]])
    add(new T.CylinderGeometry(r,r,.014,21),col,.078,.226,z,pi/2);
  pad(tar,.079,.237,.434,.005,.041,.006,0,0,.61);
  hose(add,[[-.105,.231,.36],[-.167,.139,.409],[-.13,-.007,.402],[.012,-.046,.395],[.16,-.009,.35],[.191,.103,.148],[.122,.199,-.054]],.013,tar);
  hose(add,[[.071,.236,.409],[.137,.281,.38],[.178,.314,.276],[.17,.347,.072],[.101,.385,-.063]],.01,brass);
  return parts;
}

export function distressEquipment(material) {
  material.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCladding;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvCladding=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCladding;\n'+INFECTED_PARS)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 p=vCladding;
        float wear=mottling(p*28.)*.61+mottling(p*124.)*.39;
        float pitting=mottling(p*404.);
        float heated=step(.97,diffuseColor.r)*(1.-step(.04,diffuseColor.g));
        float chip=smoothstep(.68,.8,wear+.18*(pitting-.5));
        float soot=smoothstep(.44,.77,wear);
        diffuseColor.rgb=mix(diffuseColor.rgb*(.76+.37*pitting-.63*soot),vec3(.13,.09,.057),chip);
        diffuseColor.rgb*=.89+.11*sin(p.y*449.+p.x*371.);`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=.66+.22*soot-.25*chip;`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        totalEmissiveRadiance+=heated*vec3(4.1,.28,.035);`);
  };
  material.customProgramCacheKey=()=>'distressed-field-gear';
}
