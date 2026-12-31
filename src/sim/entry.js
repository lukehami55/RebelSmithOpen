// Which game the launcher asked for. Without a mode, or with one that does not exist, it is the target game.
import {startFailed,supported} from '../ui/startup.js';
// The two games a ball is chosen for begin with their setup alone; a launcher that chose the ball itself says so in the address.
const params=new URLSearchParams(location.search),mode=params.get('mode')?.toLowerCase();
const game=()=>mode==='destruction'?import('./sandbox/main.js'):mode==='chase'?import('./chase/main.js'):mode==='fire'?import('./fire/main.js'):
  mode==='monster'?import('./monster/main.js'):import('./main.js');
const choose=!params.has('projectile') && !params.has('at') && !['chase','fire','monster','disc-golf'].includes(mode) && (globalThis.rebelsmith?.balls || !globalThis.chrome?.webview);
if (supported()) (choose?import('./first.js').then(m=>m.begin(mode,game)):game()).catch(startFailed);
