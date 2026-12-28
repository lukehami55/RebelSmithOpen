// The first picture, made in pieces behind the loading screen. All at once it stopped the page for one to three seconds: the buffers of all
// that stands, the vertex arrays of every mesh for every pass, each program's first use and the shadow maps, all in one frame. Here each
// frame draws only what the card has not had yet, as much as a frame bears, and nobody sees it. What comes after that is a picture like any other.
const LEAST=5e5,MOST=2.4e7,LONG=34,SHORT=20; // bytes a piece; ms of a frame that was too long, or had room

export function createFirstPicture(together) {
  let share=2.5e6,most=0;
  const first={
    /** What a fresh place starts with. */
    reset() {most=0;first.left=Infinity;},
    /** Meshes that still wait for the card; Infinity before the first piece. */
    left:Infinity,
    /** How much of it is done, 0..1. */
    get done() {return first.left===Infinity?0:most?1-first.left/most:1;},
    /** One piece. draw(): the scene, as play will draw it. took: ms the frame before took, by which the next piece is measured. */
    piece(draw,took) {
      if (took>LONG) share=Math.max(LEAST,share*.6);else if (took<SHORT) share=Math.min(MOST,share*1.35);
      Object.assign(together,{share,whole:true,only:true});
      try {draw();} finally {Object.assign(together,{share:Infinity,whole:false,only:false});}
      first.left=together.unsent;
      most=Math.max(most,first.left);
      return first.left;
    },
    get share() {return share;},
  };
  return first;
}
