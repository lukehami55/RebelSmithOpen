// Which game the launcher asked for. Without a mode, or with one that does not exist, it is the target game.
import {startFailed,supported} from '../ui/startup.js';
const mode=new URLSearchParams(location.search).get('mode')?.toLowerCase();
const game=()=>mode==='destruction'?import('./sandbox/main.js'):mode==='chase'?import('./chase/main.js'):mode==='fire'?import('./fire/main.js'):
  mode==='monster'?import('./monster/main.js'):import('./main.js');
if (supported()) game().catch(startFailed);
