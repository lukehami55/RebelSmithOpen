import {axle,body,frame,glass,light,steel,stripe,tyre,vessel,wood} from './model.js';

function trailer(m,l,open=false) {
  m.box(open?.55:1.05,.34,l-.45,0,1.13,0,frame);
  for (const z of [-l/2+2.05,-l/2+3.36]) axle(m,z);
  for (const s of [-1,1]) {
    m.box(.13,1.18,.17,s*.84,.62,l*.26,steel).box(.37,.07,.33,s*.84,.035,l*.26,frame);
    m.box(.1,.65,.11,s*.87,.83,-l/2+.18,frame);
  }
  m.box(2.3,.14,.13,0,.48,-l/2+.14,steel);
}
function van(m,cold=false) {
  const l=16.15;
  trailer(m,l);m.box(2.56,2.62,l,0,2.75,0,body);
  m.box(2.59,.1,l,0,4.06,0,steel).box(2.59,.15,l,0,1.44,0,steel);
  for (const s of [-1,1]) for (let z=-6.9;z<7.8;z+=2.14) m.box(.026,2.39,.035,s*1.284,2.78,z,steel);
  if (cold) {
    m.bar([-.91,.81,2.15],[.91,.81,2.15],.29,steel,8,true);
  }
}
function roadBody(m,l,w,h,school=false,camper=false,short=false) {
  const cab=school?1.65:short?.66:.18,back=l-cab;
  const shoulder=school?1.61:camper?1.4:1.32;
  for (const z of [-l*.30,l*.31]) axle(m,z,w/2-.035,short?.36:.48);
  m.box(w,.72,l-.2,0,.90,0,body);
  m.box(w,h-1.12,back,0,(h+1.12)/2,-cab/2,body);
  m.box(w+.015,.13,back-.05,0,h-.06,-cab/2,steel);
  const nose=l/2-cab+.02;
  m.box(w*.89,h*.24,.045,0,h*.71,nose,glass);
  if (cab>.5) m.box(w*.95,.44,cab,0,1.37,l/2-cab*.5,body);
  for (const s of [-1,1]) {
    const n=camper?3:short?1:8,span=short?1.15:back*.91/n;
    for (let i=0;i<n;i++) m.box(.034,.71,span*.88,s*w/2,shoulder+.41,short?nose-.65:-l/2+back*.044+(i+.5)*span,glass);
    m.box(.035,school?.21:.24,back*.97,s*w/2,1.35,-cab/2,stripe);
    m.box(.27,.18,.06,s*w*.35,1.09,l/2-.07,light);
  }
  if (camper) {
    for (const side of [-1,1]) {
      m.box(.13,.16,back*.66,side*w*.51,h-.20,-.4,body);
      for (const z of [-2.3,-.7,.9]) m.box(.04,.46,1.35,side*w*.5,.95,z,steel);
    }
    m.box(w*.91,.89,.11,0,h*.73,nose+.06,glass,{rx:-.10});
    m.box(1.18,.28,1.36,0,h+.14,2.2,body);
  }
  if (!school) m.box(w*.52,.22,l*.23,0,h+.08,-.8,steel);
  if (school) {
    m.box(w*.53,.53,.06,0,1.33,l/2,frame);
    m.box(.94,1.75,.04,0,1.89,-l/2,frame).box(.78,.73,.054,0,2.27,-l/2,glass);
    for (const s of [-1,1]) {
      m.box(.52,.70,.04,s*.84,2.26,-l/2,glass);
      m.box(.20,.15,.05,s*1.01,2.91,-l/2,{c:'#952c22'});
      m.box(.15,.14,.05,s*.98,1.13,-l/2,{c:'#952c22'});
    }
  }
}
export const fleetModels={
  dryVan:m=>van(m),reefer:m=>van(m,true),
  flatbed(m) {trailer(m,16.15);m.box(2.59,.21,16.15,0,1.4,0,wood);},
  chassis(m) {trailer(m,16.15,true);for (const z of [-7.92,-2.35,5,7.92]) m.box(2.43,.15,.22,0,1.31,z,steel);},
  tanker(m) {trailer(m,16.15);vessel(m,2.49,15.75,1.18);m.box(.57,.13,9.8,0,3.66,0,steel);for (const z of [-3,2.9]) m.post(0,3.62,z,.18,.29,frame,8);},
  reeferUnit(m) {m.box(1.95,1.78,.59,0,.90,0,body);
    for (let i=0;i<5;i++) m.box(1.4,.11,.045,0,.45+i*.21,.3,frame);
  },
  rollDoor(m) {m.box(2.46,2.64,.08,0,1.33,0,body);
    for (let i=0;i<9;i++) m.box(2.35,.034,.05,0,.2+i*.28,-.044,steel);
    m.box(.48,.12,.09,0,.42,-.064,frame);
  },
  doors(m) {for (const s of [-1,1]) {m.box(1.21,2.61,.07,s*.62,1.35,0,body);m.box(.043,2.5,.09,s*.59,1.35,-.042,steel);m.box(.3,.06,.10,s*.49,.71,-.07,frame);}},
  container(m) {
    m.box(2.41,2.52,12.15,0,1.295,0,body);
    for (const s of [-1,1]) {
      for (let i=0;i<20;i++) m.box(.045,2.30,.095,s*1.199,1.29,-5.64+i*.591,body);
      for (const y of [.062,2.526]) m.box(.08,.124,12.19,s*1.18,y,0,steel);
      m.box(.04,2.34,.08,s*.66,1.29,-6.065,steel);
    }
  },
  schoolBus:m=>roadBody(m,11.6,2.55,3.2,true),transitBus:m=>roadBody(m,12.2,2.59,3.18),
  rv:m=>roadBody(m,9,2.5,3.17,false,true),cargoVan:m=>roadBody(m,6.1,2.03,2.63,false,false,true),
  boat(m) {
    axle(m,-.6,.99,.32);m.beam([0,.42,3.65],[0,.42,-3],.21,.14,frame);
    // V-bottom hull, flared stern and a pinched bow. Cockpit sits inside the gunwale.
    const stations=[[-3,1.04,.7],[-1.8,1.18,.55],[.8,1.12,.6],[2.35,.78,.92],[3.22,.025,1.58]];
    for (const s of [-1,1]) m.sheet(stations.map(([z,w,y])=>[[0,y,z],[s*w,1.63,z]]),.09,body);
    m.box(2.1,.16,3.4,0,1.49,-.55,steel).box(1.55,.52,1.8,0,1.77,.11,body);
    m.box(1.51,.52,.11,0,2.23,.82,glass,{rx:-.32}).box(.45,.83,.46,0,1.49,-3.12,tyre);
  },
};
