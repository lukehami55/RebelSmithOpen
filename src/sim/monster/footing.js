// What carries it: the lowest ground there is. A bridge does not (wrecking.js takes the stretch it walks through), so where one
// passes overhead the street or the river bed under it is its floor, and stays so when the deck is gone.
export function footing(view) {
  return (x,z,hint)=>{
    let g=view.groundAt(x,z,hint);
    for (let k=0;k<3 && g;k++) {
      const under=view.groundAt(x,z,g.y-1.5);
      if (!under || under.y>g.y-1.5) break;
      g=under;
    }
    return g;
  };
}
