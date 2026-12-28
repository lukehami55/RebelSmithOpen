// The first picture, made in pieces behind the loading screen. All at once it stopped the page for one to three seconds: the buffers of all
// that stands, the vertex arrays of every mesh for every pass, each program's first use and the shadow maps, all in one frame. Here each
// frame draws only what the card has not had yet, as much as a frame bears, and nobody sees it. What comes after that is a picture like any other.
const LEAST=4e6,MOST=3.2e7,FEW=8,LONG=30,SHORT=14; // bytes a piece; ms of script that were too long, or left room
const SLOW=90,QUICK=50; // ms the card took over a piece, likewise
const STUCK=3000,ASKED=30; // a card that has said nothing after so many ms and so many questions never will: it is not waited for again
const LIMIT=4000; // ms the pieces may take once the place stands; then the rest is done in one, as it used to be

/** gl: the card's context. The driver makes a kind truly ready when it is first drawn, on the card's side, and any question asked meanwhile stops
 *  the page: so each piece waits until the card is through with the one before (busy), and what that one took measures the next: not the whole
 *  frame, which on a slow machine is long whatever the piece. */
export function createFirstPicture(together,gl=null) {
  let share=8e6,most=0,same=0,few=FEW,fence=null,since=0,polls=0,script=0,kind=false;
  const mark=()=>{if (!gl) {measure(0);return;} fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();since=performance.now();polls=0;};
  // (On a busy card a piece is slow however small it is: below LEAST and FEW nothing is gained but more of them.)
  function measure(card) {
    const less=script>LONG || card>SLOW,more=script<SHORT && card<QUICK;
    if (kind) few=less?Math.max(FEW,few>>1):more?Math.min(64,few*2):few;
    else share=less?Math.max(LEAST,share*.6):more?Math.min(MOST,share*1.6):share;
  }
  const draw=(f,asKind)=>{const t=performance.now();kind=asKind;try {return f();} finally {script=performance.now()-t;}};
  const first={
    /** What a fresh place starts with. */
    reset() {most=same=0;first.left=Infinity;first.hurried=false;Object.assign(first.stats,{kinds:0,slices:0,pieces:0,held:0});},
    /** Meshes that still wait for the card; Infinity before the first piece. */
    left:Infinity,
    /** All that is left at once: set when the pieces have had LIMIT ms. */
    hurried:false,LIMIT,
    /** For tools: kinds drawn, in how many slices, pieces of buffers, frames held back because the card was still at the last one. */
    stats:{kinds:0,slices:0,pieces:0,held:0},
    /** How much of it is done, 0..1. */
    get done() {return first.left===Infinity?0:most?1-first.left/most:1;},
    /** Nothing waits for the card any more, or what waits cannot be sent: some pieces in a row took none of it. */
    get over() {return !together.unsent || same>=4;},
    /** Is the card still at the last piece? */
    get busy() {
      if (!fence) return false;
      const took=performance.now()-since,through=gl.getSyncParameter(fence,gl.SYNC_STATUS)===gl.SIGNALED;
      // (A page out of sight asks nothing: time alone says nothing about the card.)
      if (!through && !(took>STUCK && ++polls>ASKED)) {first.stats.held++;return true;}
      gl.deleteSync(fence);fence=null;
      if (through) measure(took);else gl=null;
      return false;
    },
    /** Kinds: draw(met, most) draws that many of those not met yet, and says how many it drew (render/warm.js). True when all have been. */
    met:new Set(),
    kinds(f) {
      const n=draw(()=>f(first.met,first.hurried?Infinity:few),true);
      if (!n) return true;
      first.stats.kinds+=n;first.stats.slices++;
      mark();
      return false;
    },
    /** One piece. f(): draws the scene, as play will draw it. */
    piece(f) {
      Object.assign(together,{share:first.hurried?1e12:share,whole:true,only:true});
      try {draw(f,false);} finally {Object.assign(together,{share:Infinity,whole:false,only:false});}
      first.stats.pieces++;
      mark();
      const was=first.left;
      first.left=together.unsent;
      same=first.left===was?same+1:0;
      most=Math.max(most,first.left);
      return first.left;
    },
    get share() {return share;},
  };
  return first;
}
