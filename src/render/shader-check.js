// Did a program link? three asks every program for its three logs at its first use, and each question waits for all that the card still has to
// do: up to a second a program behind the loading picture. Here a program is asked only whether it linked, together with its first questions,
// and its logs are read where it did not. ?shaderlog=1: three's own way, which also tells what a driver merely remarks on.
export const LOGS=Boolean(import.meta.env?.DEV) || typeof location!=='undefined' && new URLSearchParams(location.search).has('shaderlog');
const checked=new WeakSet();

/** Once for each program that is linked; the tools read the console for these words. False: it did not link. */
export function checkLink(gl,p) {
  if (checked.has(p) || !p.program) return true;
  checked.add(p);
  if (gl.getProgramParameter?.(p.program,gl.LINK_STATUS)!==false || gl.isContextLost()) return true;
  const logs=[gl.getProgramInfoLog(p.program),gl.getShaderInfoLog(p.vertexShader),gl.getShaderInfoLog(p.fragmentShader)].map(l=>l?.trim()).filter(Boolean);
  console.error(`Shader Error: ${p.name || p.cacheKey?.slice(-60)} (${p.type}) did not link\n${logs.join('\n')}`);
  return false;
}
/** For a page that has nobody who asks (render/prepare.js does): each frame, the programs that have come since and are linked. */
export function createLinkCheck(renderer) {
  let counted=0,open=[];
  return ()=>{
    const {programs}=renderer.info;
    if (programs.length!==counted) {counted=programs.length;open=programs.filter(p=>!checked.has(p));}
    if (open.length) open=open.filter(p=>p.program && (!p.isReady() || !checkLink(renderer.getContext(),p) && false));
  };
}
