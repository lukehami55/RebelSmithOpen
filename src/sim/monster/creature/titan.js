// The giant that walks: what index.js must know of it. Distances are those of a creature 58 m tall, places those of its bind pose.
import {createMotion} from './motion.js';
import {WEAK} from './material.js';

// What a shot can meet: name, bone and place at either end, radius.
const BODY=[
  ['head','head',0,49.3,14.3,'head',0,47.7,22.9,3.95],['neck','neck1',0,44.2,3.8,'head',0,48.1,12.7,5.9],['chest','chest',0,42.8,.6,'chest',0,36.6,1.8,9.9],
  ['belly','spine2',0,34,-.2,'spine1',0,28,-.4,9.3],['hips','hips',4.2,23.2,-3,'hips',-4.2,23.2,-3,7.8],
  ...[['L',1],['R',-1]].flatMap(([m,s])=>[['arm'+m,'arm'+m,s*11.4,40.6,3.5,'arm'+m,s*16.6,31.9,1.6,3.8],['arm'+m,'fore'+m,s*17.1,31,1.8,'hand'+m,s*20.8,18.6,7.8,3],
    ['thigh'+m,'thigh'+m,s*7.1,21.6,-2.2,'thigh'+m,s*9.2,13.6,2,4.9],['shin'+m,'shin'+m,s*9.3,12.2,2.2,'foot'+m,s*9.3,2.4,0,3.5]]),
  ...[[0,21.8,-8,6.3],[0,18.6,-13,5.4],[0,15,-17.8,4.6],[0,11.6,-22.6,3.9],[0,8.6,-27.6,3.2],[0,6.2,-32.8,2.6],[0,4.4,-38.2,2.1],[0,3.2,-43.6,1.6],[0,1.8,-53.6,1]].slice(0,-1).map((a,k,l)=>{
    const b=[[0,18.6,-13],[0,15,-17.8],[0,11.6,-22.6],[0,8.6,-27.6],[0,6.2,-32.8],[0,4.4,-38.2],[0,3.2,-43.6],[0,1.8,-53.6]][k];
    return ['tail'+k,'tail'+k,a[0],a[1],a[2],'tail'+k,...b,a[3]];
  }),
];
const COVER={chest:['coverChestL','coverChestR'],throat:['coverThroatL','coverThroatR'],kneeL:['coverKneeL'],kneeR:['coverKneeR'],back:['coverBackL','coverBackR']};
// How each plate swings aside when its place opens: degrees about up, across and ahead, and how far it lifts.
const SWING={coverChestL:[0,46,0,0,.2,.9],coverThroatL:[14,40,0,0,0,.4],coverKneeL:[-64,0,0,0,.6,1.1],coverBackL:[0,-44,0,.2,.2,-.8]};

export const TITAN={
  file:'creature.glb',tall:58,reach:27,stride:13,body:BODY,weak:WEAK,cover:COVER,swing:SWING,motion:createMotion,
  /** Where its breath and its voice come from, and which way. */
  mouth:{at:[0,46,23.4],way:[0,-.16,1]},
  /** What is about all of it, for whether it is seen: between which bones, metres. */
  about:['spine1','tail3',50],
};
