// The monsters there are, for the fight: what each is made of, who plays it (giant.js, flyer/mover.js), what its cries are, and what is said
// of its open places. Their names and pictures for the setup are in choose.js.
import {createCreature} from './creature/index.js';
import {TITAN} from './creature/titan.js';
import {FLYER} from './flyer/kind.js';
import {createFlyer} from './flyer/mover.js';
import {createGiant} from './giant.js';

/** kind: its body (creature/index.js); play: makes the one that moves it; cries: which voice it has for each cry, and how high; done: what is
 *  said when one of its open places was struck, where that is not what main.js says of all of them. */
export const FOES={
  titan:{kind:TITAN,play:createGiant,cries:{},done:{}},
  talon:{kind:FLYER,play:createFlyer,cries:{roar:['shriek',1],call:['shriek',.8],pain:['shriek',1.25],grunt:['shriek',1.7],inhale:['inhale',1.35]},
    done:{chest:'Storm stopped',kneeL:'It tumbles',kneeR:'It tumbles',throat:'Dive stopped'}},
};
export const foeOf=id=>FOES[id] ?? FOES.titan;

/** Its body in the scene, and the one that moves it. more: what giant.js asks for, arena as well. */
export async function createFoe(id,{scene,base,quality,renderer,...more}) {
  const foe=foeOf(id),creature=await createCreature({scene,base,quality,renderer,kind:foe.kind}),giant=foe.play({creature,...more});
  return {id,creature,giant,foe};
}
