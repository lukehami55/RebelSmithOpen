// Main thread only. Draw once from simple shapes. No network requests,
// image files, page fonts or per-store textures.
import * as THREE from 'three';
import {surfaceMaterial} from '../buildings/shaders/common.js';
import {recipeById} from './catalogue.js';
import {ATLAS_SIZE,COL,ROW,ICON,WORD,MARK_RANGE,emblemIds} from './emblems.js';

const white='#fffdf7',red='#db1024',gold='#ffca09',black='#201d1b',green='#00754a';
const block='900 64px "Arial Black", Arial, sans-serif',lean='italic '+block,
  script='italic bold 64px "Brush Script MT", "Segoe Script", "URW Chancery L", cursive',
  serif='italic bold 64px Georgia, serif';

// Work in a square of 100 units. Size by the ink, not by the font's
// advance width, so substitutions keep the worker's reserved box.
function artwork(g,id,word) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const oval=(x,y,w,h,c)=>{g.beginPath();g.ellipse(x,y,w,h,0,0,2*Math.PI);g.fillStyle=c;g.fill();};
  const dot=(x,y,r,c)=>oval(x,y,r,r,c);
  const path=(d,c,stroke=0)=>{
    const p=new Path2D(d);
    if (stroke) {g.strokeStyle=c;g.lineWidth=stroke;g.stroke(p);}
    else {g.fillStyle=c;g.fill(p);}
  };
  const type=(t,c,x=4,y=16,w=92,h=68,font=block)=>{
    g.save();g.font=font;
    const m=g.measureText(t);
    g.translate(x,y);g.scale(w/(m.actualBoundingBoxRight+m.actualBoundingBoxLeft),h/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent));
    g.fillStyle=c;g.fillText(t,m.actualBoundingBoxLeft,m.actualBoundingBoxAscent);g.restore();
  };
  const paired=fn=>{for (const sign of [1,-1]) {g.save();g.translate(50,0);g.scale(sign,1);fn();g.restore();}};
  const t=recipeById(id).text;
  if (id==='culvers') {
    oval(50,50,50,49,white);oval(50,50,48,46,'#00549f');
    if (word) type(t,white,11,20,78,56,script);
    else type('C',white,21,16,61,65,script);
    path('M25 79 Q49 75 74 80 Q43 78 25 82Z',white);
    return;
  }
  if (word) {
    switch (id) {
      case 'walgreens': case 'chickfila': type(t,red,1,9,98,82,script);break;
      case 'wendys': case 'pizzahut': type(t,white,2,10,96,80,script);break;
      case 'arbys': type(t,red,2,11,96,78,serif);break;
      case 'cvs': type('CVS',red,0,16,38,68);type('pharmacy',red,40,30,60,53);break;
      case 'subway': type('SUB',gold,1,17,43,66);type('WAY',white,45,17,54,66);break;
      case 'burgerking': type('BURGER KING','#ce3013');break;
      case 'target': type(t,'#ce0019');break;
      case 'speedway': type(t,white,1,12,98,76,lean);break;
      case 'autozone': type(t,'#ed261b',0,16,99,68,lean);break;
      case 'dollargeneral': type(t,black,1,14,98,72);break;
      case 'oreilly': type("O'Reilly",white,1,8,62,84,serif);type('AUTO',white,66,13,32,32);type('PARTS',white,64,54,35,32);break;
      case 'seveneleven': type('7',red,1,14,13,72);type('ELEVEN',green,16,18,83,64);break;
      case 'dunkin': type('DUN','#ff6815',1,16,48,68);type("KIN'",'#ed1685',50,16,49,68);break;
      case 'shell': type(t,red);break;
      case 'kfc': type(t,white,2,13,96,74,serif);break;
      case 'kwiktrip': type(t,white,1,17,98,66,lean);break;
      default:type(t,white,1,16,98,68);
    }
    return;
  }
  switch (id) {
    case 'mcdonalds':
      paired(()=>path('M-5 89 C-5 42 5 3 23 3 C40 3 48 44 49 94 L36 94 C35 44 30 13 23 13 C16 13 7 47 6 89 Z',gold));
      break;
    case 'target': dot(50,50,49,'#cf0017');dot(50,50,33,white);dot(50,50,16,'#cf0017');break;
    case 'shell':
      path('M6 62 C-11 -13 111 -13 94 62 L72 80 L71 92 H57 L50 97 L43 92 H29 L28 80 Z','#dd1820');
      path('M13 58 C1 -5 99 -5 87 58 L67 74 L64 85 H36 L33 74 Z','#ffd300');
      paired(()=>{for (const [x,y] of [[7,10],[20,15],[33,26],[41,42]]) path('M3 78 L'+(x-3)+' '+y+' H'+(x+2)+' Z',red);});
      break;
    case 'starbucks':
      dot(50,50,49,white);dot(50,50,46,'#00754a');
      paired(()=>{
        path('M1 32 C25 27 10 65 33 73 M6 25 C31 23 16 53 40 60 M5 56 Q21 80 24 85',white,4);
        path('M28 35 Q35 30 40 24 L40 39 Q47 45 41 57 Q32 53 28 35 M4 24 L15 17 L13 28 L0 27 Z',white);
      });
      path('M50 7 L53 14 L61 14 L55 19 L57 26 L50 22 L43 26 L45 19 L39 14 L47 14 Z',white);
      oval(50,43,11,14,white);dot(45,41,1.8,green);dot(55,41,1.8,green);
      path('M46 49 Q50 52 54 49',green,1.7);path('M39 60 Q50 67 61 60 L68 89 Q50 99 32 89 Z',white);
      break;
    case 'walgreens':dot(50,50,48,red);type('W',white,10,18,80,64,script);break;
    case 'cvs': path('M50 93 L3 46 V26 L22 7 H35 L50 22 L65 7 H78 L97 26 V46Z','#cd001b');break;
    case 'dollargeneral':rect(1,10,98,80,black);rect(5,14,90,72,'#ffda16');type('DG',black,9,22,82,56);break;
    case 'subway':
      path('M0 25 L21 8 V18 H63 Q83 18 83 36 H66 Q66 32 60 32 H21 V43 Z',gold);
      path('M100 75 L79 92 V82 H37 Q17 82 17 64 H34 Q34 68 40 68 H79 V57 Z',white);
      path('M21 27 C16 58 84 40 78 75',gold,14);break;
    case 'tacobell':
      g.translate(50,50);g.rotate(-.33);
      path('M-43 25 Q-31 15 -29 -9 C-26 -51 25 -51 29 -9 Q32 13 43 25 Z',white);
      oval(0,25,44,12,white);oval(0,24,38,8,'#a77bd3');dot(0,29,12,white);dot(0,-38,6,white);break;
    case 'burgerking':
      dot(50,50,49,'#ffe8bc');
      path('M11 31 C14 -3 86 -3 89 31 Z M11 69 C14 103 86 103 89 69 Z','#ff8620');
      type('BURGER','#ce3013',8,32,84,17);type('KING','#ce3013',12,51,76,17);break;
    case 'wendys': case 'kfc': {
      const girl=id==='wendys',hair=girl?'#db252b':white;
      if (!girl) {rect(3,2,94,96,white);for (const x of [7,78]) rect(x,2,15,96,red);}
      dot(50,50,44,white);dot(50,45,34,black);dot(50,44,32,hair);
      if (girl) paired(()=>{dot(32,52,14,hair);dot(40,61,9,hair);dot(30,44,6,'#399acc');});
      oval(50,49,24,26,girl?'#ffe2c0':white);
      paired(()=>{dot(10,44,3,black);if (!girl) {oval(11,44,11,9,black);oval(11,44,8,6,white);dot(10,44,2,black);}
        else path('M0 20 Q13 38 25 36 L25 20 Z',hair);});
      path('M40 60 Q50 69 60 60',black,2.7);
      if (!girl) path('M26 60 Q50 47 74 60 Q50 57 26 60 M44 68 L50 80 L56 68Z',black);
      path('M28 74 L50 80 L72 74 L70 89 L50 83 L30 89Z',girl?'#2695d1':black);break;
    }
    case 'chickfila':
      type('C',red,15,24,74,72,script);dot(61,44,5,red);
      for (const [x,y,r] of [[24,22,5],[35,13,7],[52,10,8],[69,13,7]]) dot(x,y,r,red);
      path('M78 31 Q96 32 96 47 L80 43 Z',red);break;
    case 'walmart':
      g.translate(50,50);
      for (let i=0;i<6;i++) {g.rotate(Math.PI/3);path('M-5 -17 L-8 -40 Q-8 -49 0 -49 Q8 -49 8 -40 L5 -17 Q0 -14 -5 -17Z','#ffc220');}
      break;
    case 'kwiktrip':oval(50,50,50,39,white);oval(50,50,46,34,red);type('KT',white,14,29,70,42,lean);break;
    case 'caseys': path('M3 43 L17 20 L50 4 L83 20 L97 43 H90 V92 H10 V43Z',white);
      path('M10 40 L21 24 L50 10 L79 24 L90 40 H85 V87 H15 V40Z',red);type("CASEY'S",white,18,43,64,22);break;
    case 'speedway':
      for (const y of [9,22,35,48,61,74,87]) rect(3,y,94,5,white);
      type('S',red,13,5,74,90,lean);type('S',white,22,12,56,76,lean);break;
    case 'autozone':
      for (let i=0;i<5;i++) {g.translate(13,0);path('M-12 82 L19 18 H28 L-3 82Z',i<3?'#ff7a10':'#ec2718');}break;
    case 'oreilly':
      dot(50,50,47,white);dot(50,50,42,red);dot(50,50,36,white);
      for (const [x,y] of [[50,34],[36,52],[64,52]]) dot(x,y,13,green);
      path('M50 48 Q50 72 60 77',green,6);break;
    case 'seveneleven':
      rect(3,2,94,96,green);path('M12 9 H88 L82 90 H18Z',white);
      path('M22 15 H78 V30 H22Z','#ff7a12');path('M78 30 Q54 44 54 84 H34 Q34 53 57 30 Z',red);
      rect(17,47,66,18,white);type('ELEVEN',green,18,49,64,14);break;
    case 'dunkin':
      path('M28 28 L37 94 H70 L78 28 Z','#ff7014');path('M20 31 H84 L79 19 H25Z','#ed1685');
      rect(29,43,48,32,white);type('D','#ff7014',33,48,18,22);type('D','#ed1685',53,48,18,22);break;
    case 'arbys':
      path('M27 67 C30 -14 70 -14 73 67 Q97 66 96 78 C96 98 4 98 4 78 Q3 66 27 67Z',red,7);
      type("Arby's",red,15,57,70,19,serif);break;
    case 'pizzahut':
      dot(50,50,48,white);dot(50,50,44,red);
      path('M8 60 Q32 54 36 30 L65 25 Q70 49 93 53 Q58 76 8 60 M23 70 Q48 81 79 65 Q50 88 23 70Z',white);break;
    case 'dominos':
      g.translate(50,50);g.rotate(Math.PI/4);rect(-24,-45,48,90,white);rect(-21,-42,42,40,'#e31937');rect(-21,2,42,40,'#006491');
      for (const [x,y] of [[0,-22],[-10,12],[10,32]]) dot(x,y,7,white);break;
  }
}

export function emblemTexture() {
  const c=document.createElement('canvas');c.width=c.height=ATLAS_SIZE;
  const g=c.getContext('2d');
  emblemIds.forEach((id,i)=>{
    for (const word of [false,true]) {
      g.save();g.translate(i%2*COL+(word?COL-WORD-5:5),Math.floor(i/2)*ROW+5);
      g.scale((word?WORD:ICON)/100,ICON/100);
      g.beginPath();g.rect(0,0,100,100);g.clip();artwork(g,id,word);g.restore();
    }
  });
  const map=new THREE.CanvasTexture(c);
  map.colorSpace=THREE.SRGBColorSpace;
  return map;
}

export function emblemMaterial(uniforms) {
  return surfaceMaterial('chain-emblem',{uniforms:{...uniforms,uMarks:{value:emblemTexture()}},
    options:{polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-8},
    vertexPars:'attribute vec2 aVariant; varying vec2 vMark;',
    vertexMain:`
      float w=mix(${ICON}.,${WORD}.,aVariant.y);
      vec2 cell=vec2(mod(aVariant.x,2.)*${COL}.,floor(aVariant.x*.5)*${ROW}.);
      vec2 corner=cell+vec2(mix(5.,${COL-WORD-5}.,aVariant.y),5.);
      vMark=(corner+vec2(uv.x,1.-uv.y)*vec2(w,${ICON}.))/${ATLAS_SIZE}.;
      vMark.y=1.-vMark.y;
      // Program warmup also draws a plain mesh with this material.
      #ifdef USE_INSTANCING
      vWPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      vWNrm=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);
      #endif
    `,
    pars:'uniform sampler2D uMarks; varying vec2 vMark;',
    surface:`
      // Limit the last mip to avoid bleeding from adjacent signs.
      float level=min(4.,log2(max(.001,length(fwidth(vMark))*${ATLAS_SIZE}.*.65)));
      vec4 ink=textureLod(uMarks,vMark,level);
      float fade=1.-smoothstep(.68,1.,distance(vWPos,cameraPosition)/${MARK_RANGE}.);
      if (ink.a<.39 || fade<=bDither(gl_FragCoord.xy)) discard;
      diffuseColor.rgb=ink.rgb;
      gRough=.50;
      gEmissive=ink.rgb*(.23+uNight*1.4);
    `});
}