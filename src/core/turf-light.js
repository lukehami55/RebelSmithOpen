// Grass is no matt sheet. From above one looks down between the blades into their shade; along the ground one sees only their sides, and with the sun
// at one's back only the lit ones; and the lower the sun, the more of it their sides catch. So measured on two prairie swards, 197 readings round the
// sky (University of Nebraska, 1999): .04 to .05 of the light comes back to an eye straight above; at 75 degrees from upright .09 under a high sun and
// .155 under one 35 degrees up with it behind the eye, .07 to .1 beside it, .065 to .12 toward it. Ours gives about .10 from every side, right from
// above and for the first strides, too dark farther off. What is lacking, fitted to those readings and not to pictures: 1+low^6*(RISE+BACK*c-HIGH*sun),
// low: 0 from straight above, 1 along the ground, c: the cosine between the ways to the eye and to the sun, sun: the sine of the sun's height; all
// three against the slope the grass stands on. Where the readings end it is held, the sun at 35 degrees, the eye at 75 (eased, or a ring would show):
// carried on along the ground it came to three times the light, and photographed lawns are not that light. On the sun's own light only, so shade, dusk
// and night keep theirs. It goes by what grows there, not by its green, or patches would stand out; but what is pale already has less shade between
// its blades to lose, and straw and green in a photographed dry lawn are equally light: past PALE the gain falls with the fourth power, by the turf's
// own tone, not blade by blade, which would wipe out their grain. At rest, from late autumn until spring, nothing was held against it: there it fades
// out. ?qa&turf=old is without.
/** The one number for its strength: 1 as measured, 0 none. */
export const GAIN=1;
export const RISE=4,BACK=1.32,HIGH=3.9,END=.574,PALE=.14,FLAT=.66,EASE=.162;
const held=low=>{const t=Math.max(0,Math.min(1,(low-FLAT)/EASE));return Math.min(low,FLAT)+EASE*(t-t*t/2);};
const on=typeof document==='undefined' || !(p=>p.has('qa') && p.get('turf')==='old')(new URLSearchParams(globalThis.location?.search ?? ''));
/** The same in numbers, for the tests: up and sun: the sines of the eye's and the sun's height over the grass, c as above, green: its reflectance there. */
export const turfLight=(up,c,sun,green=.12)=>1+GAIN*Math.min(1,PALE/green)**4*held(1-Math.max(0,Math.min(1,up)))**6*Math.max(0,RISE+BACK*c-HIGH*Math.max(END,sun));
/** In a material's fragment shader, before lights_fragment_end. where: how much of it is grass, 0..1; slope: what it stands on, upright from it; tone: how light it is there, green. Snow is no grass. */
export const turfSunlight=(where='1.',slope='nonPerturbedNormal',tone='diffuseColor.g')=>on?/* glsl */`
#if NUM_DIR_LIGHTS > 0
{
  vec3 sunward=directionalLights[0].direction,upright=${slope};float pale=min(1.,${PALE}/max(${tone},1e-3));pale*=pale;
  float grassy=(${where})*smoothstep(.06,.2,(diffuseColor.g-diffuseColor.b)/max(diffuseColor.g,1e-4))*pale*pale*smoothstep(.15,1.,directionalLights[0].color.g),low=1.-clamp(dot(geometryViewDir,upright),0.,1.),far=clamp((low-${FLAT})/${EASE},0.,1.);
  #if NUM_RECT_AREA_LIGHTS > 7
    grassy*=1.-smoothstep(.02,.12,rectAreaLights[7].color.z);
  #endif
  low=min(low,${FLAT})+${EASE}*far*(1.-.5*far);low*=low;
  reflectedLight.directDiffuse*=1.+grassy*low*low*low*max(0.,${(GAIN*RISE).toFixed(2)}+${(GAIN*BACK).toFixed(2)}*dot(geometryViewDir,sunward)-${(GAIN*HIGH).toFixed(2)}*max(${END},dot(sunward,upright)));
}
#endif
`:'';
