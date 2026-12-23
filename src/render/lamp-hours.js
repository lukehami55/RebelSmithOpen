// Lamps do not come on all at once at dusk: each has its own moment, read off where it stands. The same sum in the page and in a
// shader, so that a lens, its glow and the light under it agree.
const wrap=v=>((v%512)+512)%512,fract=v=>v-Math.floor(v);
/** 0..1: how late the lamp at (x,z) comes on. */
export const lampTurn=(x,z)=>fract(wrap(Math.floor(x/3))*.754877666+wrap(Math.floor(z/3))*.569840291);
export const LAMP_HOURS=/* glsl */`
float lampTurn(vec2 at){vec2 q=mod(floor(at/3.),512.);return fract(q.x*.754877666+q.y*.569840291);}
// night: 0 day .. 1 night. A lamp starts weakly under a bright sky and reaches its strength as the eye opens.
float lampOn(float turn,float night){float from=.12+.56*turn;return smoothstep(from,from+.035,night)*mix(.62,1.,night);}
`;
