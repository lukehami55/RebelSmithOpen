// The flyer: what creature/index.js must know of it. Metres, places those of its bind pose: hanging in the air, wings spread, its middle at
// HUB (tools/creature/flyer/rig.py).
import {FEET,HUB,createFlight} from './motion.js';

export {FEET,HUB};

// What a shot can meet, and what the town gives way to: name, bone and place at either end, radius.
const BODY=[
  ['head','head',0,37,18.6,'head',0,35.4,27.6,2.6],['neck','neck1',0,32,7.6,'neck2',0,33.6,13,3.1],['neck','neck2',0,33.6,13,'head',0,36,18,2.6],
  ['chest','chest',0,30.6,7.4,'chest',0,30.6,.6,5.2],['belly','spine',0,30.4,-1.4,'hips',0,30.2,-8.6,4],
  ...[['L',1],['R',-1]].flatMap(([m,s])=>[
    ['arm'+m,'arm'+m,s*5.8,33.1,4.4,'arm'+m,s*14.6,34.4,-1,2.3],['arm'+m,'fore'+m,s*14.6,34.4,-1,'hand'+m,s*24.6,35,7,1.6],
    ['wing'+m,'fb1'+m,s*25.4,35,4.8,'fb3'+m,s*35.3,33.8,-12.7,1.7],['wing'+m,'fore'+m,s*15.4,33.6,-4.4,'fc2'+m,s*24.2,33.6,-10.4,2.2],
    ['thigh'+m,'thigh'+m,s*3,29,-8,'thigh'+m,s*5,23.8,-4.2,2.1],['shin'+m,'shin'+m,s*5,23.8,-4.2,'foot'+m,s*5.3,15,-7,1.4],
  ]),
  ...[0,2,4,6].map(k=>{const z=[-12.4,-18.8,-25.2,-31.6,-38],y=[30.6,30.9,30.8,30.3,29.7],r=[2.1,1.5,1.1,.8];return ['tail'+k,'tail'+k,0,y[k/2],z[k/2],'tail'+(k+1),0,y[k/2+1],z[k/2+1],r[k/2]];}),
];
/** The places that can open. The rules know them by the giant's names (round.js): its wing joints are what the giant's knees are. */
const WEAK=[
  {id:'chest',at:[0,25.7,7.6],way:[0,-.45,.9],r:3.3,glow:4.1,bone:'keel'},
  {id:'throat',at:[0,30.9,13.4],way:[0,-.8,.6],r:2.4,glow:2.9,bone:'neck2'},
  {id:'kneeL',at:[7,33.3,6.6],way:[.12,.05,1],r:2.7,glow:3,bone:'armL'},
  {id:'kneeR',at:[-7,33.3,6.6],way:[-.12,.05,1],r:2.7,glow:3,bone:'armR'},
  {id:'back',at:[0,35.6,1],way:[0,1,-.1],r:3.3,glow:4,bone:'chest'},
];
const COVER={chest:['coverChestL','coverChestR'],throat:['coverThroatL','coverThroatR'],kneeL:['coverJointL'],kneeR:['coverJointR'],back:['coverBackL','coverBackR']};
// How each shield swings aside: degrees about across, up and ahead, and how far it lifts.
const SWING={coverChestL:[0,0,58,.5,-.2,.3],coverThroatL:[0,0,54,.3,-.1,.1],coverJointL:[-78,0,0,0,.3,.5],coverBackL:[0,0,-62,.4,.3,0]};

export const FLYER={
  file:'flyer.glb',tall:34,reach:12,stride:0,body:BODY,weak:WEAK,cover:COVER,swing:SWING,motion:createFlight,
  mouth:{at:[0,34.8,28.6],way:[0,-.08,1]},
  about:['chest','tail2',50],
  eye:[2.23,36.29,21.75,.5],gullet:[0,31.6,13.6],face:[30,38,10,22],
};
