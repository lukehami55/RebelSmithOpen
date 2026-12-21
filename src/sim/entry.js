// Which game the launcher asked for. Without a mode, or with one that does not exist, it is the target game.
import {supported} from '../ui/startup.js';
const mode=new URLSearchParams(location.search).get('mode')?.toLowerCase();
if (supported()) {
  if (mode==='destruction') import('./sandbox/main.js');
  else if (mode==='chase') import('./chase/main.js');
  else if (mode==='fire') import('./fire/main.js');
  else if (mode==='monster') import('./monster/main.js');
  else import('./main.js');
}
