// The first picture, made in pieces behind the loading screen. All at once it stopped the page for one to three seconds: the buffers of all
// that stands, the vertex arrays of every mesh for every pass, each program's first use and the shadow maps, all in one frame. Here each
// frame draws only what the card has not had yet, as much as a frame bears, and nobody sees it. What comes after that is a picture like any other.
const LEAST=5e5,MOST=2.4e7,LONG=34,SHORT=20; // bytes a piece; ms of a frame that was too long, or had room
const STUCK=3000; // ms after which a card that says nothing is not waited for

/** gl: the card's context. The driver makes a kind truly ready when it is first drawn, on the card's side, and any question asked meanwhile stops
 *  the page: so each piece waits until the card is through with the one before (busy), and what that took measures the next. */
export function createFirstPicture(together,gl=null) {
  let share=2.5e6,most=0,fence=null,since=0,few=4;
  const mark=()=>{if (!gl) return;fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();since=performance.now();};
  const first={
    /** What a fresh place starts with. */
    reset() {most=0;first.left=Infinity;},
    /** Meshes that still wait for the card; Infinity before the first piece. */
    left:Infinity,
    /** How much of it is done, 0..1. */
    get done() {return first.left===Infinity?0:most?1-first.left/most:1;},
    /** Is the card still at the last piece? */
    get busy() {
      if (!fence) return false;
      const took=performance.now()-since;
      if (gl.getSyncParameter(fence,gl.SYNC_STATUS)!==gl.SIGNALED && took<STUCK) return true;
      gl.deleteSync(fence);fence=null;
      if (first.kind) few=took>60?Math.max(1,Math.floor(few*.6)):Math.min(24,few+2);
      return false;
    },
    kind:false,
    /** Kinds: draw(met, most) draws that many of those not met yet, and says how many it drew (render/warm.js). True when all have been. */
    met:new Set(),
    kinds(draw) {
      first.kind=true;
      const n=draw(first.met,few);
      if (n) mark();
      return !n;
    },
    /** One piece. draw(): the scene, as play will draw it. took: ms the frame before took, by which the next piece is measured. */
    piece(draw,took) {
      if (took>LONG) share=Math.max(LEAST,share*.6);else if (took<SHORT) share=Math.min(MOST,share*1.35);
      Object.assign(together,{share,whole:true,only:true});
      try {draw();} finally {Object.assign(together,{share:Infinity,whole:false,only:false});}
      first.kind=false;mark();
      first.left=together.unsent;
      most=Math.max(most,first.left);
      return first.left;
    },
    get share() {return share;},
  };
  return first;
}
