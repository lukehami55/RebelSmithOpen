// The cars tiles leave standing, for render/instancer.js `external`: they come and go with the tile, or, on the decks of a garage, with
// the garage (world/borne.js). fleet: () => the fleet, which is made later than the instancer.
export function parkedPackets(fleet) {
  const parked=new Map(); // tile -> packet -> its cars
  return {
    add(key,packet) {if (!parked.has(key)) parked.set(key,new Map());parked.get(key).set(packet,fleet().addPacket(packet));},
    part(key,packet) {const cars=parked.get(key)?.get(packet);if (cars) {fleet().removePacket(cars);parked.get(key).delete(packet);}},
    remove(key) {for (const cars of parked.get(key)?.values() ?? []) fleet().removePacket(cars);parked.delete(key);},
  };
}
