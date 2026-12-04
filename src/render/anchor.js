// Noise and patterns on world positions are read in a frame fixed on the Earth (core/anchor.js), so a place shows the
// same mottling from any start: n = world.xz*uAnchor.xy+uAnchor.zw. Set once when a place opens, before anything is drawn.
import * as THREE from 'three';
import {shaderAnchor} from '../core/anchor.js';

export const uAnchor={value:new THREE.Vector4(1,1,0,0)};
export const setAnchor=origin=>uAnchor.value.set(...shaderAnchor(origin));
export const ANCHOR_PARS='uniform vec4 uAnchor;\n';
