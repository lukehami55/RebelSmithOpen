import {withinLower48} from '../src/data/lower48.js';

export function benchPoint(params,fallback) {
  const point=params.get('at')?.split(',',3).map(Number);
  return point?.length===2 && withinLower48(...point)?point:fallback;
}
