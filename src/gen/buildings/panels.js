// Main thread only. A single exposed face for markings and fittings backed by
// a solid prototype. Same paint and pose as Model.box, looking along +z.
import {PlaneGeometry} from 'three';

export function panel(m,w,h,x,y,z,paint,{rx=0,ry=0,rz=0}={}) {
  return m.add(m.place(new PlaneGeometry(w,h),x,y,z,rx,ry,rz),paint);
}
