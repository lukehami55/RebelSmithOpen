import {TILE} from '../../world/scheduler.js';

// Reserve the actual road plus room for a swerve or ram. Half a sample
// interval of extra padding covers corners crossed between samples.
export function chaseCorridor(route) {
  const cells=new Map(),line=[],n=Math.ceil(route.length/8),step=route.length/n;
  for (let i=0;i<=n;i++) {
    const {x,z,width}=route.at(i*step),pad=Math.max(20,(width ?? 0)/2+10)+step/2;
    if (i%2===0 || i===n) line.push([x,z]);
    for (let tz=Math.floor((z-pad)/TILE);tz<=Math.floor((z+pad)/TILE);tz++) {
      for (let tx=Math.floor((x-pad)/TILE);tx<=Math.floor((x+pad)/TILE);tx++) {
        const key=`${tx},${tz}`;
        if (!cells.has(key)) cells.set(key,{tx,tz});
      }
    }
  }
  let lastCount=0,advancedAt,movedAt,last='';
  return {
    cells,
    // The scheduler starts at the truck and follows the line from index 1.
    // Keep its 36 second prediction on the chosen turns, even after a ram.
    ahead(s) {
      const i=Math.max(0,Math.floor(s/(step*2)));
      return line.slice(i,i+100);
    },
    progress(world,now) {
      let done=0,failed=false,stages='';
      for (const key of cells.keys()) {
        if (world.tiles.has(key)) done++;
        else {
          if (world.failed.get(key)?.count>=5) failed=true;
          stages+=`${key} ${world.pending?.get(key)?.stage} `;
        }
      }
      if (advancedAt===undefined || done!==lastCount) {lastCount=done;advancedAt=now;}
      // On a busy machine a section can take minutes. As long as one of them gets further, nothing is lost.
      if (movedAt===undefined || stages!==last) {last=stages;movedAt=now;}
      const total=cells.size,ready=done===total;
      return {done,total,ready,dead:!ready && (failed || now-Math.max(advancedAt,movedAt)>120000 || now-advancedAt>420000)};
    }
  };
}
