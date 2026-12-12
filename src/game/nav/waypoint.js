// The place the player marked. Kept as latitude and longitude, so it holds wherever the world's
// frame moves; x and z follow the frame in use.
import {toWorld} from '../../data/geography.js';
import {metres,bearingTo,compass,say} from './geo.js';

/** How close counts as there, by how the player travels. */
export const REACH={drive:32,walk:14,fly:30};
const KEEP=50000,HOLD=.6;

export function createWaypoint({onArrive,onChange}={}) {
  let mark=null,origin=null,held=0,fired=false,left=false;
  const changed=why=>onChange?.(mark,why);
  const place=()=>{if (mark && origin) [mark.x,mark.z]=toWorld(mark.lat,mark.lon,origin);};
  return {
    get mark() {return mark;},
    set(p) {
      // A pending hold belongs to the previous pin, even across a map change.
      if (held>0) this.cancel();
      mark={lat:p.lat,lon:p.lon,name:p.name ?? '',title:p.title || (p.name ?? '').split(', ')[0] || 'Waypoint',hidden:false,x:0,z:0,y:null,distance:Infinity,since:0};
      left=false;
      place();
      changed('set');
    },
    clear(why='cleared') {if (!mark) return;mark=null;changed(why);},
    /** Hides or shows it without forgetting it. */
    toggle() {if (!mark) return false;mark.hidden=!mark.hidden;changed('toggle');return true;},
    /** A new place: what is still within reach stays marked, anything else is let go. */
    open(next,at) {
      if (held>0) this.cancel();
      origin=next;
      if (!mark) return;
      if (metres(mark,at)>KEEP || metres(mark,at)<60) {this.clear('teleport');return;}
      mark.y=null;mark.sure=false;mark.trust=undefined;left=false;
      place();
      changed('moved');
    },
    /** The button: a tap hides or shows, a hold clears. Returns progress of the hold, 0..1. */
    press(down,dt) {
      if (!mark) {held=0;fired=down;return 0;}
      if (down && !fired) {
        held+=dt;
        if (held>=HOLD) {fired=true;held=0;this.clear();}
        return held>.16?held/HOLD:0;
      }
      if (!down) {if (held>0 && !fired) this.toggle();held=0;fired=false;}
      return 0;
    },
    /** Lets go of the button without it counting. */
    cancel() {held=0;fired=true;},
    update(focus,mode) {
      if (!mark || !origin) return null;
      mark.distance=Math.hypot(mark.x-focus.x,mark.z-focus.z);
      const reach=REACH[mode] ?? 25;
      // Marked where one already stands: it waits until one has been away.
      if (mark.distance>reach*1.6) left=true;
      if (mark.distance<reach && left) {const done=mark;this.clear('arrived');onArrive?.(done);}
      return mark;
    },
    say:(from,units)=>mark?{distance:say(metres(from,mark),units),toward:compass(bearingTo(from,mark))}:null,
  };
}
