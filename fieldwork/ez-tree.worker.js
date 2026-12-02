import {buildTreeForms} from './ez-tree-forms.js';

self.onmessage=({data})=>{
  try {
    const forms=buildTreeForms(data);
    const transfer=forms.flat(2).flatMap(part=>Object.values(part).map(array=>array.buffer));
    postMessage({forms},transfer);
  } catch (error) {
    postMessage({error:error.message});
  }
};
