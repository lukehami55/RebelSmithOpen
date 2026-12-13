// One draw per distance tier, including tyres, controls and rider. Reuse
// the damage vector for spin, steering and how far the boots are down.
// The last channel still carries soot. Joint ids come from motorcycle.js.
export const RIDER_PARS=`
attribute vec2 aSkin;
vec3 bikeRotate(vec3 v,vec3 axis,float a) {
  float s=sin(a),c=cos(a);
  return c*v+s*cross(axis,v)+(1.-c)*dot(axis,v)*axis;
}
`;

// Called after beginnormal_vertex, before normal projection or instancing.
export const RIDER_POSE=`
  vec3 bikePoint=position;
  float joint=aSkin.x,weight=aSkin.y;
  float steer=aWear.y;
  if (joint==1. || joint==2.) {
    vec3 hub=vec3(0.,.315,joint==1.?-.735:.735),axis=vec3(1.,0.,0.);
    bikePoint=hub+bikeRotate(position-hub,axis,aWear.x);
    objectNormal=bikeRotate(objectNormal,axis,aWear.x);
  }
  if (joint>=2. && joint<=4.) {
    vec3 hub=vec3(0.,.315,.735),axis=vec3(0.,.9486833,-.31622777);
    float turn=steer*(joint==4.?weight:1.);
    bikePoint=hub+bikeRotate(bikePoint-hub,axis,turn);
    objectNormal=bikeRotate(objectNormal,axis,turn);
  }
  if (joint==5.) {
    vec3 knee=vec3(.062*sign(position.x),-.12,-.15);
    vec3 boot=vec3(.086*sign(position.x),-.216,.016);
    bikePoint+=max(0.,aWear.z)*(weight<=1.?weight*knee:mix(knee,boot,weight-1.));
  }
  if (joint==6.) {
    vec3 neck=vec3(0.,1.4,.05),axis=vec3(0.,1.,0.);
    bikePoint=neck+bikeRotate(position-neck,axis,steer*.85);
    objectNormal=bikeRotate(objectNormal,axis,steer*.85);
  }
  if (joint>=4. && aWear.z<0.) bikePoint=vec3(0.);
`;
