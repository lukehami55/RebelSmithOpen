// What every lit material shares. 0 = day, 1 = night.
import * as THREE from 'three';

export const env={
  uNight:{value:0},
  // Metres a pixel covers one metre from the eye: what is thinner than its pixel is drawn that wide, and as faint as it is thin.
  uPixel:{value:.001},
  uHour:{value:10.2}, // local clock for lighting schedules, even after the sun is fully down
  uSun:{value:new THREE.Vector3(.5,.7,.5).normalize()},
  uSunColor:{value:new THREE.Color(1,.95,.86)},
  uTime:{value:0},
  // The season, set by render/season.js alone: how far each thing has gone here, 0..1. Summer is 0,0,1,0.
  // Shared by reference like uNight; nothing is generated again when they change.
  uSnow:{value:0},   // snow lying on ground, roofs, crowns, cars left standing
  uAutumn:{value:0}, // leaves turned, grass going straw
  uLeaf:{value:1},   // leaf on broadleaf crowns: 1 full, 0 bare (evergreens and palms never drop)
  uIce:{value:0},    // still water and rinks frozen over
  uBloom:{value:0},  // blossom about leaf-out
  uDay:{value:60},   // days since the leaves were half out here, -150..215: what flowers, and when (vegetation/bushes.js)
  uRain:{value:0},   // falling precipitation outdoors
  uWet:{value:0},    // surface film from melting snow and rain
  uMirror:{value:0}, // 1: the last picture mirrors wet paving itself (street-mirror.js); the paving only says how wet it is
  place:{lat:45,lon:-93}, // where we are (placeSeason)
  town:{value:0},  // how thick the lamps stand about here (light-field.js): the glow of a town on low cloud
  weather:{mode:'clear',cloud:0,film:0,damp:0,shelter:0,localRain:0},
  uLitter:{value:0}, // leaves lying
  uDormant:{value:0}, // lawns brown: cool-season grass after hard cold, warm-season (the South) after frost; green where winters are mild
  // Resting mown grass, its colour; grass nobody mows, its colour and how far it has gone there; fields: how high the crop stands, how ripe,
  // how much stubble lies. Only read through dormant ground, dead grass and fields (summer: 0, 0 and 1,0,0).
  uMoss:{value:0}, // green on the bark of bare trees
  uRest:{value:new THREE.Vector4(.2,.17,.09,0)},uWild:{value:new THREE.Vector4(.26,.2,.11,0)},uCrop:{value:new THREE.Vector3(1,0,0)},
  season:{phase:.54,month:6,name:'Midsummer',label:'July 16',tempC:22,height:0,rain:1.3,thaw:0,lon:-93,snowDepth:0,ice:0,snowy:0,warm:0}, // phase 0..1 through the year; what the region allows
  // What shines besides standing lamps, drawn by render/light-field.js. Whoever fills a list empties it: beams are the
  // headlamps (game/fx/beams.js) {x,y,z,ux,uz,reach,rgb,k}; glows are free for anything else {x,y,z,r,high,rgb,k}.
  beams:[],glows:[],
};
