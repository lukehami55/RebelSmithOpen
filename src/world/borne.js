// What stands on something another tile makes. A parking structure is made by every tile it covers: each lays its own part of the decks,
// their paint and the cars on them, but the walls, ceilings and columns come whole, with the tile its middle lies in. Tiles are shown one
// by one, near and far, so that for seconds, and from afar for as long as one likes, rows of cars hung in the air. Whatever says what
// bears it (packet.on) is therefore drawn from the frame its bearer is there until the frame it goes, and never without it.
// tile.meta.garages.bears: the ids of what this tile makes for others to stand on.

export class Borne {
  constructor(world) {
    this.world=world;
    this.bearers=new Map(); // id -> keys of the shown tiles that have it
  }
  stands(packet) {return !packet.on || this.bearers.has(packet.on);}
  /** What of a tile's instances can be drawn now. */
  of(tile) {return tile.instances.some(p=>p.on)?tile.instances.filter(p=>this.stands(p)):tile.instances;}
  /** A tile is about to be shown: what it bears may come, here and on its neighbours. */
  came(tile) {
    for (const id of tile.meta?.garages?.bears ?? []) {
      const by=this.bearers.get(id);
      if (by) {by.add(tile.key);continue;}
      this.bearers.set(id,new Set([tile.key]));
      this.turn(id,tile,true);
    }
  }
  /** It goes, or is hidden. */
  went(tile) {
    for (const id of tile.meta?.garages?.bears ?? []) {
      const by=this.bearers.get(id);
      if (!by?.delete(tile.key) || by.size) continue;
      this.bearers.delete(id);
      this.turn(id,tile,false);
    }
  }
  turn(id,from,there) {
    for (const tile of this.world.tiles.values()) {
      if (tile===from || !tile.shown) continue;
      let any=false;
      for (const m of tile.group.children) if (m.userData.packet?.on===id) {m.visible=there;any=true;}
      for (const p of tile.instances) if (p.on===id) {this.world.instancer?.[there?'join':'part'](tile.key,p,tile);any=true;}
      if (any) this.world.reveal?.cast(tile);
    }
  }
}
