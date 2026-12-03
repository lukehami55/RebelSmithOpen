// The kit's leaf finishes. Imagery only chooses between them: no observed colour
// is ever drawn.
export const FINISHES={
  mid:[1,1,1],dark:[.85,.88,.87],yellow:[1.1,1.07,.86],blue:[.93,1.02,1.2],purple:[.86,.34,1.15],drought:[1.2,1.07,.84],
};

/** Typical tone of this photo's crowns, so a finish means "unlike its neighbours", not "a warm photo". */
export function toneOf(crowns) {
  const at=(list,p)=>list[Math.min(list.length-1,Math.floor(list.length*p))];
  const stat=f=>{
    const v=crowns.map(f).sort((a,b)=>a-b);
    return v.length?[at(v,.5),Math.max(.02,(at(v,.84)-at(v,.16))/2)]:[0,1];
  };
  return {rg:stat(c=>c.rgb[0]/(c.rgb[1]+1)),bg:stat(c=>c.rgb[2]/(c.rgb[1]+1)),luma:stat(c=>c.luma)};
}

/** Quantise an observed crown into one finish. */
export function finishOf(crown,tone) {
  const [r,g,b]=crown.rgb,rg=r/(g+1),bg=b/(g+1),far=(v,[m,s])=>(v-m)/s;
  if (rg>1.06 && bg>.78 && far(rg,tone.rg)>1.6) return 'purple';
  if (rg>1.0 && far(rg,tone.rg)>1.5) return 'drought';
  if (far(bg,tone.bg)>1.4 && far(rg,tone.rg)<.5) return 'blue';
  if (far(crown.luma,tone.luma)>.9 && far(rg,tone.rg)>-.2) return 'yellow';
  if (far(crown.luma,tone.luma)<-.9) return 'dark';
  return 'mid';
}

/** Linear instance tint: species colour, finish, and a small bounded individual variation. */
export function tintOf(species,finish,random) {
  const [,[r,g,b]]=species,f=FINISHES[finish] ?? FINISHES.mid,value=.88+.24*random(),warm=(random()-.5)*.13;
  // A species already yellow or straw takes less of a warm finish: the two together would glow.
  const own=r/Math.max(.2,b),soft=own>1.25 && f[0]>f[2]?.45:1,k=f.map(v=>1+(v-1)*soft);
  return [r*k[0]*value*(1+warm),g*k[1]*value,b*k[2]*value*(1-warm*.6)];
}
