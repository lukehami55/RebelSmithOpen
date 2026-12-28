// How many workers build tiles, and how many the far country.
//
// The compiled code of the page and of all its workers lies in one stretch of memory for each tab: 512 MB at most on a PC, 256 MB on ARM chips (V8,
// kMaximalCodeRangeSize), whatever the machine has. A worker that builds holds some 23 MB of it. With six of them, two for the far country and two scouts a Mac's was full to the last byte in a big city: the tab
// died, and before that compiled code was thrown away and made again all the time, which the player saw as stalls.
export const TILES=6,SNUG=4;

/** Is this a chip whose tabs have the small stretch? chip: what the graphics driver calls itself; agent: what the browser does (a Mac's says Intel, always). */
export const snug=(chip='',agent='')=>/apple|adreno|mali|powervr|immortalis|xclipse/i.test(chip) || /macintosh|iphone|ipad|android|aarch64|arm64/i.test(agent);

/** {tiles, distance}. crew: a number asked for by whoever tests. */
export function crewSize({cores=4,memory=8,chip='',agent='',crew=0}={}) {
  const small=snug(chip,agent),most=memory<=4?3:small?SNUG:TILES;
  return {tiles:crew || Math.max(2,Math.min(most,Math.floor(cores/2))),distance:cores>7 && !small?2:1};
}

export function chipOf(renderer) {
  const gl=renderer?.getContext?.(),told=gl?.getExtension?.('WEBGL_debug_renderer_info');
  return told?String(gl.getParameter(told.UNMASKED_RENDERER_WEBGL)):'';
}
