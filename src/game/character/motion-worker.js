// Bakes the motion of one body at a time, away from the page.
import {bake} from './motion.js';
onmessage=({data:{name,bones}})=>{const out=bake(bones);postMessage({name,...out},[out.data.buffer]);};
