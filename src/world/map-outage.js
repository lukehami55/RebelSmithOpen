// When the street map does not answer, a tile is in the end made without it: bare ground, no road, no house. That is a place nobody
// asked for, so an address is not entered on such ground unasked: it is said, and the map is asked again.
const MAP=/^(transportation|buildings): /;
/** Was this tile made without the streets or the buildings of the map? */
export const mapless=tile=>(tile.degraded ?? []).some(t=>MAP.test(t));

const source=text=>text.split(': ')[0];
// Another photograph in the place of the right one is less of a loss than one without infrared, that less than the blurred mosaic, and that
// less than none; each block of them counts (data/tile-source.js photosOwed), so one right photograph of four is worth having.
// In a hurry is the mosaic too, taken because the player was there before the photograph.
const LOSS={'stand-in':1,'no infrared':1.5,mosaic:1.75,'in a hurry':1.75};
const owed=kinds=>kinds.split(', ').reduce((n,t)=>{const [,kind,count]=t.match(/^(.*?)(?: (\d+))?$/);return n+(LOSS[kind] ?? 2)*(count ?? 1);},0);
// The year of a photograph is next to nothing, and only a tile that has photographs can lack it: the mosaic's never does.
const YEAR='photo dates',loss=list=>list.reduce((n,t)=>n+(t.startsWith('photographs: ')?owed(t.slice(13)):t===YEAR?.1:2),0);
/** Does a tile made again (degraded: `now`) lack less than it did, and nothing it did not lack before? */
export const better=(old,now)=>loss(now)<loss(old) && now.every(n=>n===YEAR || old.some(o=>source(o)===source(n)));

const PAUSE=8000; // ms between two tries
export class MapWatch {
  constructor() {this.reset();}
  reset() {this.probe=null;this.at=-Infinity;}
  /**
   * What the ground about an address (keys, `own` the address's tile) lacks of the map: {lost: tiles standing without it,
   * short: too many to enter}. One tile is made again now and then to see whether the map is back; once it is, all of them.
   */
  update(world,keys,own,now) {
    const lost=[],refused=[];
    for (const key of keys) {
      const tile=world.tiles.get(key),fail=world.failed.get(key);
      if (tile?mapless(tile):false) lost.push(key);
      else if (!tile && fail?.count>1 && MAP.test(fail.message)) refused.push(key);
    }
    // A street cut short at one far edge is no reason to wait at the door.
    const short=lost.includes(own) || refused.includes(own) || lost.length+refused.length>keys.size*.1;
    if (lost.length && !refused.length) {
      const tried=world.tiles.get(this.probe);
      if (tried && !mapless(tried)) {this.probe=null;world.remake(lost);}
      else if (!this.probe || tried) {
        if (now-this.at>PAUSE) {
          this.at=now;
          this.probe=lost.includes(own)?own:lost[0];
          world.remake([this.probe]);
        }
      } else this.at=now;
    }
    return {lost,short};
  }
}
