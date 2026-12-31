// A large set of picture layers goes to the card a few layers a frame. The plants' two sets are 155 MB with all their sizes: sent in one frame, as
// three does at a texture's first use, the card's process copied for seconds and the page, which had nothing else to do, stood with it.

/** The next frame; in a page out of sight, where there are none, soon all the same. */
export const nextFrame=()=>new Promise(done=>{
  if (typeof requestAnimationFrame==='undefined') {setTimeout(done);return;}
  const late=setTimeout(done,120);
  requestAnimationFrame(()=>{clearTimeout(late);done();});
});

/** Room on the card for a texture, with nothing in it; three does not send its data later on. */
function makeRoom(renderer,texture) {
  const {source}=texture;
  source.dataReady=false;texture.needsUpdate=true;
  try {renderer.initTexture(texture);} finally {source.dataReady=true;}
}
/** Binds it for sending bytes as they are. */
function bind(renderer,target,texture) {
  const gl=renderer.getContext(),{state}=renderer;
  state.activeTexture(gl.TEXTURE0);
  state.bindTexture(target,renderer.properties.get(texture).__webglTexture);
  for (const [k,v] of [[gl.UNPACK_FLIP_Y_WEBGL,false],[gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false],[gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE],[gl.UNPACK_ALIGNMENT,4]]) state.pixelStorei(k,v);
}

/** The same for a DataTexture of four whole numbers a texel (RGBA32UI, one size), some rows at a time. */
export async function sendRows(renderer,texture,{bytes=8e6,rest=nextFrame}={}) {
  const {data,width,height}=texture.image,{onUpdate}=texture,row=width*4,each=Math.max(1,Math.floor(bytes/(row*4))),gl=renderer.getContext();
  // (What the owner does once it is sent, letting go of the data, waits until it is.)
  texture.onUpdate=null;
  makeRoom(renderer,texture);
  for (let from=0;from<height;from+=each) {
    if (from) await rest();
    const n=Math.min(each,height-from);
    bind(renderer,gl.TEXTURE_2D,texture);
    renderer.state.texSubImage2D(gl.TEXTURE_2D,0,0,from,width,n,gl.RGBA_INTEGER,gl.UNSIGNED_INT,data.subarray(from*row,(from+n)*row));
  }
  texture.onUpdate=onUpdate;onUpdate?.(texture);
}

/** The same for a picture the browser has decoded (an ImageBitmap; one size, colours of a byte): whole when it resolves. */
export async function sendPicture(renderer,texture,{bytes=4e6,rest=nextFrame}={}) {
  const {image}=texture,gl=renderer.getContext?.(),row=image.width*4,each=Math.max(1,Math.floor(bytes/row));
  if (!gl?.texStorage2D || texture.generateMipmaps || texture.flipY || image.height<=each) {renderer.initTexture?.(texture);return;}
  makeRoom(renderer,texture);
  for (let from=0;from<image.height;from+=each) {
    if (from) await rest();
    // (Let go of meanwhile: another is wanted now.)
    if (!renderer.properties.get(texture).__webglTexture) return;
    bind(renderer,gl.TEXTURE_2D,texture);
    renderer.state.pixelStorei(gl.UNPACK_SKIP_ROWS,from);
    try {renderer.state.texSubImage2D(gl.TEXTURE_2D,0,0,from,image.width,Math.min(each,image.height-from),gl.RGBA,gl.UNSIGNED_BYTE,image);}
    finally {renderer.state.pixelStorei(gl.UNPACK_SKIP_ROWS,0);}
  }
}

/** Sends a CompressedArrayTexture of plain colours (RGBA, bytes, every size given), about `bytes` at a time, resting in between; whole when it
 *  resolves. To be awaited before anything draws with it. */
export async function sendLayers(renderer,texture,{bytes=8e6,rest=nextFrame}={}) {
  const {mipmaps}=texture,{depth}=texture.image,of=mipmaps.map(m=>m.width*m.height*4),each=Math.max(1,Math.floor(bytes/of.reduce((a,b)=>a+b)));
  makeRoom(renderer,texture);
  const gl=renderer.getContext(),{state}=renderer;
  for (let from=0;from<depth;from+=each) {
    if (from) await rest();
    const n=Math.min(each,depth-from);
    bind(renderer,gl.TEXTURE_2D_ARRAY,texture);
    mipmaps.forEach((m,l)=>state.texSubImage3D(gl.TEXTURE_2D_ARRAY,l,0,0,from,m.width,m.height,n,gl.RGBA,gl.UNSIGNED_BYTE,m.data.subarray(from*of[l],(from+n)*of[l])));
  }
}
