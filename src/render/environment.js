// What every lit material shares. 0 = day, 1 = night. Values change only when the player changes the hour.
import * as THREE from 'three';

export const env={
  uNight:{value:0},
  uSun:{value:new THREE.Vector3(.5,.7,.5).normalize()},
  uSunColor:{value:new THREE.Color(1,.95,.86)},
  uTime:{value:0},
};
