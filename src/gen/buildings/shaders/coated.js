// Coated and tinted glass by its one tone, for the walls of a tile and for the blocks that stand for them from afar (world/horizon.js):
// the same tower gives back the same share of the sky, in the same tint, on both sides of the change.
export const COATED=/* glsl */`
float coatLight(vec3 tone) {return dot(tone,vec3(.3,.59,.11));}
// Near black and bronze panes give back a twentieth of the sky, silver ones a seventh: rather its brightness than its blue.
float coatGain(vec3 tone) {return .045+.44*min(coatLight(tone),.3);}
vec3 coatTint(vec3 tone) {return mix(vec3(1.1,1.,.8),tone/max(max(tone.r,max(tone.g,tone.b)),.001),.68);}
`;
