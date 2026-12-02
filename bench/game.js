import {createStage} from './game-stage.js';
const canvas=document.getElementById('view'),stage=createStage(canvas),{scene,camera,renderer}=stage;
window.bench={ready:false,state:()=>null,stage};
const q=new URLSearchParams(location.search);
let frame;
if (q.has('fleet')) {
  const {showFleet}=await import('./game-fleet.js');
  frame=showFleet({scene,camera,renderer,stage});
} else {
  const {startGame}=await import('./game-play.js');
  frame=await startGame({scene,camera,renderer,stage,canvas});
}
let n=0;
renderer.setAnimationLoop(t=>{frame(t/1000);if (++n===3) window.bench.ready=true;});
