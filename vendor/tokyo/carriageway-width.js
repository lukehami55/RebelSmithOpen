// Width admission from Tokyo tools/pipeline/markings.mjs at 1984760653e4800adeadcb3505b1e92347415dc3 (MIT).
export function regularCarriagewayWidths(samples) {
  const widths=samples.filter(Boolean).map(sample=>sample.w).sort((a,b)=>a-b);
  if (widths.length<4) return null;
  const median=widths[widths.length >> 1];
  // Junctions and bays show up as jumps in width.
  return {median,ok:samples.map(sample=>sample && sample.w>median*.8 && sample.w<median*1.25)};
}
