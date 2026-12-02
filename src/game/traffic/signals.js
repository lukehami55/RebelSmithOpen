// Deterministic traffic signal timing shared by traffic, people and the lamps that
// show it. A signal's clock depends only on its node key and the time.
import {hashString} from '../../core/rng.js';

const GREEN=16,YELLOW=3.6,ALL_RED=1.6,HALF=GREEN+YELLOW+ALL_RED,CYCLE=HALF*2;
const offsets=new Map();
const offsetOf=node=>{
  let o=offsets.get(node);
  if (o===undefined) offsets.set(node,o=hashString(String(node))%1000/1000*CYCLE);
  return o;
};
/** 'green' | 'yellow' | 'red' for an approach phase (0 or 1) at time t seconds. */
export function signalState(node,phase,t) {
  const at=(t+offsetOf(node)+(phase===1?HALF:0))%CYCLE;
  return at<GREEN?'green':at<GREEN+YELLOW?'yellow':'red';
}
/** Seconds until the phase next turns red (0 when it already is). */
export function greenLeft(node,phase,t) {
  const at=(t+offsetOf(node)+(phase===1?HALF:0))%CYCLE;
  return Math.max(0,GREEN+YELLOW-at);
}
