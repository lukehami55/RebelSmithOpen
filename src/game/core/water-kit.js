// The water kit's helpers, as far as they exist: createWaterFx, createSwim, carInWater, droneInWater,
// createBoatPhysics, POSES. A missing or broken file costs that behaviour, never the game.
const files=import.meta.glob('../water/{fx,swim,boats,figures}.js',{eager:true});
export const waterKit=Object.assign({},...Object.values(files));
