// Every catalogue shelf in one list. Read by tools/catalogue only.
import * as rooftop from './rooftop.js';
import * as industry from './industry.js';
import * as rural from './rural.js';
import * as streetscape from './streetscape.js';
import * as commercial from './commercial.js';
import * as existing from './existing/index.js';

const list=module=>Object.values(module).find(Array.isArray) ?? [];
export const entries=[rooftop,industry,rural,streetscape,commercial].flatMap(m=>list(m).map(e=>({isNew:true,...e}))).concat(existing.existing ?? list(existing));
export const defaults=e=>Object.fromEntries((e.options ?? []).map(o=>[o.key,o.default]));
