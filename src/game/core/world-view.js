// The game's own view of World: the same calls, safe to hold several results at once and
// complete even when optional hooks are missing.
export function worldView(world) {
  const ring=Array.from({length:96},()=>({y:0,nx:0,ny:1,nz:0,surface:'ground'}));
  let at=0,calls=0;
  return {
    groundAt(x,z,y) {
      calls++;
      const g=world.groundAt(x,z,y);
      if (!g) return null;
      const o=ring[at=(at+1)%96];
      o.y=g.y;o.nx=g.nx ?? 0;o.ny=g.ny ?? 1;o.nz=g.nz ?? 0;o.surface=g.surface ?? 'ground';
      return o;
    },
    colliders:(x,z,r)=>world.colliders?.(x,z,r) ?? [],
    get network() {return world.network;},
    ready:(x,z)=>world.ready?.(x,z) ?? true,
    onTile:f=>world.onTile?.(f),
    damage:hit=>world.damage?.(hit) ?? false,
    mapData:(x,z,r)=>world.mapData?.(x,z,r) ?? null,
    get calls() {const n=calls;calls=0;return n;},
  };
}
