import {at,register} from './layout.js';
import {planeOf} from '../recreation/grade.js';

export function minorGround(tile,r) {
  for (const f of r.flats) {
    let plane;
    if (f.ramp) {
      const {x,z,yaw,slope}=r.ramp;
      plane={x,z,y:tile.rawHeight(...at(x,z,yaw,0,1)),sx:-Math.sin(yaw)*slope,sz:-Math.cos(yaw)*slope};
    } else plane=planeOf(tile.rawHeight,f.shape.outer,.045);
    register(tile,f.shape,f.finish,plane);
  }
}
