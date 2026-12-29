import {inflateSync} from 'fflate';

/** The run lengths of a map in public/assets: deflated, then base64 (tools/packed.py). They ride in the script of every worker, so they are packed tight. */
export function unpack(text) {
  const raw=atob(text),bytes=new Uint8Array(raw.length);
  for (let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
  return inflateSync(bytes);
}
