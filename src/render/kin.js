// Materials of one family: the same shader and the same settings but for a few numbers or pictures of their own (how far off a kind of
// piece dissolves, the painted skin of a kind of car). To three each is a material of its own, and between two of them it goes through
// all hundred of their uniforms again. Drawn one after another, only what is their own need be sent (render/lean-draws.js).

/** own: {name:{value}}, the very objects its onBeforeCompile puts among the shader's uniforms. family: any object, the same for all of them. */
export function kin(material,family,own) {
  family.rank ??=material.id;
  material.kin={family,own};
  return material;
}

const rank=m=>m.kin?m.kin.family.rank:m.id;
/** three's own order for what is not seen through, with a family together where the first of it would come. */
export function byKin(a,b) {
  return a.groupOrder-b.groupOrder || a.renderOrder-b.renderOrder || rank(a.material)-rank(b.material) || a.material.id-b.material.id || a.materialVariant-b.materialVariant || a.z-b.z || a.id-b.id;
}
