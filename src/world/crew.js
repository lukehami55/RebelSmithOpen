// How many workers make tiles, and which of them may work ahead of being asked. Pure, so that it can be tested.
/** Tile workers that stay. Six keep ahead of the fastest flight as well as eight did (tools/look/route.mjs), and each holds a quarter of a gigabyte. */
export const crewOf=(cores,memory)=>Math.max(2,Math.min(memory<=4?3:6,Math.floor(cores/2)));
/**
 * Tile workers more for as long as the loading screen is up. An arrival is some two hundred seconds of work on forty or fifty tiles, and the
 * player waits for all of it; there is no picture then that the workers could slow down. Four threads are left for the page, the picture,
 * the readers and the rest of the machine; a small machine, or one that says it has little memory, gets none.
 */
export const helpersOf=(cores,memory,crew,most=4)=>cores<=8 || memory<8?0:Math.max(0,Math.min(most,cores-4-crew));
/**
 * Tile workers that build a made-up town while the player has yet to say where to (rehearsal.js): it is paid for in work nobody asked
 * for, so none do on a battery, and one at most on a small machine. battery: what navigator.getBattery() gave, or null.
 */
export const rehearsersOf=(cores,crew,battery=null)=>battery && !battery.charging?0:cores<=4?Math.min(1,crew):crew;
