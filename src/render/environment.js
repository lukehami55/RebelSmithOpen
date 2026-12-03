// What every lit material shares. 0 = day, 1 = night. Values change only when the player changes the hour.
import * as THREE from 'three';

export const env={
  uNight:{value:0},
  uSun:{value:new THREE.Vector3(.5,.7,.5).normalize()},
  uSunColor:{value:new THREE.Color(1,.95,.86)},
  uTime:{value:0},
  // What shines besides standing lamps, drawn by render/light-field.js. Whoever fills a list empties it: beams are the
  // headlamps (game/fx/beams.js) {x,y,z,ux,uz,reach,rgb,k}; glows are free for anything else {x,y,z,r,high,rgb,k}.
  beams:[],glows:[],
};
