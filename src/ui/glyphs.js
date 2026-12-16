// Every key and button the interface names. A glyph carries the keycap and the pad button; the
// device attribute on <html> decides which shows, so all of them change together, at once.
//   glyph('enter')                 one action's glyph
//   prompt('{enter} Take the boat') text with glyphs in it
import './glyphs.css';

const downKey='C'; // Crouch, dive and drone descent share one keyboard key.
/** action: [keyboard, pad]. A pad entry is a button name; several keys or buttons are separated by spaces. */
export const BINDINGS={
  supply:['B','View'],purchase:['1–6','Y'],
  enter:['E','Y'],attack:['F','LB'],reload:['R','X'],view:['V','RS'],jump:['Space','A'],crouch:[downKey,'B'],boost:['Shift','RB'],
  fire:['LMB','RT'],aim:['RMB','LT'],throttle:['W','RT'],brake:['S','LT'],steer:['A D','LX'],move:['W A S D','L'],look:['Mouse','R'],handbrake:['Space','X'],stop:['S','A'],
  rise:['Space','RT'],descend:[downKey,'LT'],zoom:['Wheel',''],confirm:['Enter','A'],cancel:['Esc','LB'],target:['W A S D','L'],
  drive:['1',''],walk:['2',''],fly:['3',''],cycle:['1 2 3','View'],map:['M','Up'],mark:['X','Down'],lights:['L','Right'],horn:['H','Left'],right:['R','B'],lookBack:['C','LS'],
  hour:['T',''],season:['Y',''],mute:['N',''],help:['F1',''],pause:['Esc','Menu'],
  select:['Enter','A'],back:['Esc','B'],nav:['↑ ↓','Dpad'],resume:['Esc','Menu'],teleport:['T','X'],pan:['Drag','L'],scale:['Wheel','LT RT'],pin:['Click','A'],delete:['Backspace','X'],
};
/** Keys as other code writes them in <kbd>, back to the action they belong to. */
const KEY_ACTION={E:'enter',F:'attack',R:'reload',V:'view',M:'map',[downKey]:'crouch',X:'mark',Enter:'confirm',Esc:'cancel',Space:'jump',T:'hour',N:'mute'};

const NAMES={
  playstation:{A:'✕',B:'○',X:'□',Y:'△',LB:'L1',RB:'R1',LT:'L2',RT:'R2',View:'Create',Menu:'Options',LS:'L3',RS:'R3'},
  nintendo:{A:'B',B:'A',X:'Y',Y:'X',LB:'L',RB:'R',LT:'ZL',RT:'ZR',View:'−',Menu:'+',LS:'L3',RS:'R3'},
  generic:{LB:'L1',RB:'R1',LT:'L2',RT:'R2',View:'Select',Menu:'Start',LS:'L3',RS:'R3'},
};
const SPOKEN={A:'A button',B:'B button',X:'X button',Y:'Y button',LB:'left bumper',RB:'right bumper',LT:'left trigger',RT:'right trigger',LS:'left stick click',RS:'right stick click',L:'left stick',R:'right stick',LX:'left stick',
  View:'View button',Menu:'Menu button',Up:'D-pad up',Down:'D-pad down',Left:'D-pad left',Right:'D-pad right',Dpad:'D-pad'};
const svg=(box,body)=>`<svg viewBox="${box}" aria-hidden="true">${body}</svg>`;
// The four face buttons as positions, for pads whose labels are unknown.
const SPOT={A:[12,19.5],B:[19.5,12],X:[4.5,12],Y:[12,4.5]};
const diamond=name=>svg('0 0 24 24',Object.entries(SPOT).map(([k,[x,y]])=>`<circle cx="${x}" cy="${y}" r="${k===name?4.2:2.6}" class="${k===name?'on':'off'}"/>`).join(''));
const cross=dir=>svg('0 0 24 24',`<path class="base" d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z"/>${{Up:'<path class="on" d="M9 2h6v7l-3 2-3-2z"/>',Down:'<path class="on" d="M9 22h6v-7l-3-2-3 2z"/>',Left:'<path class="on" d="M2 9v6h7l2-3-2-3z"/>',Right:'<path class="on" d="M22 9v6h-7l-2-3 2-3z"/>'}[dir] ?? ''}`);
const stick=(letter,mark='')=>svg('0 0 28 24',`<circle class="base" cx="14" cy="12" r="10"/><text x="14" y="16.3">${letter}</text>${mark}`);
const bumper=(label,left)=>svg('0 0 34 24',`<path class="base" d="${left?'M9 4h20a3 3 0 0 1 3 3v8a5 5 0 0 1-5 5H6a4 4 0 0 1-4-4v-5a7 7 0 0 1 7-7z':'M25 4H5a3 3 0 0 0-3 3v8a5 5 0 0 0 5 5h21a4 4 0 0 0 4-4v-5a7 7 0 0 0-7-7z'}"/><text x="17" y="16.4">${label}</text>`);
const trigger=(label,left)=>svg('0 0 30 26',`<path class="base" d="${left?'M8 24h15a5 5 0 0 0 5-5V4a2.5 2.5 0 0 0-2.5-2.5H17C9 1.5 2 8 2 16v2a6 6 0 0 0 6 6z':'M22 24H7a5 5 0 0 1-5-5V4a2.5 2.5 0 0 1 2.5-2.5H13c8 0 15 6.5 15 14.5v2a6 6 0 0 1-6 6z'}"/><text x="15" y="18.5">${label}</text>`);
const VIEW=svg('0 0 24 24','<circle class="base" cx="12" cy="12" r="11"/><path class="ink" d="M6 7h8v8H6zM10 10.5h8v8h-8z"/>'),MENU=svg('0 0 24 24','<circle class="base" cx="12" cy="12" r="11"/><path class="ink" d="M6.5 8h11M6.5 12h11M6.5 16h11"/>');
const pill=label=>svg(`0 0 ${12+label.length*7} 24`,`<rect class="base" x="1" y="4" width="${10+label.length*7}" height="16" rx="8"/><text x="${6+label.length*3.5}" y="16" class="small">${label}</text>`);

function button(name,family) {
  const label=NAMES[family]?.[name] ?? name;
  if (SPOT[name]) return family==='generic'?`<i class="face spot">${diamond(name)}</i>`:`<i class="face ${family[0]}-${name}">${label}</i>`;
  if (name==='LB' || name==='RB') return bumper(label,name==='LB');
  if (name==='LT' || name==='RT') return trigger(label,name==='LT');
  if (name==='L' || name==='R') return stick(name);
  if (name==='LX') return stick('L','<path class="ink fill" d="M1.5 12 5 9v6zM26.5 12 23 9v6z"/>');
  if (name==='LS' || name==='RS') return stick(name[0],'<path class="ink fill" d="M14 24l-3-3.5h6z"/>');
  if (name==='View') return family==='xbox'?VIEW:pill(label);
  if (name==='Menu') return family==='xbox'?MENU:pill(label);
  return cross(name);
}
const MOUSE=hot=>svg('0 0 18 24',`<rect class="base" x="2" y="1.5" width="14" height="21" rx="7"/><path class="${hot==='LMB'?'on':'off'}" d="M2.5 9.5V8.5A6.5 6.5 0 0 1 8.3 2v7.5z"/><path class="${hot==='RMB'?'on':'off'}" d="M15.5 9.5V8.5A6.5 6.5 0 0 0 9.7 2v7.5z"/>${hot==='Wheel'?'<rect class="on" x="7.5" y="4.5" width="3" height="5.5" rx="1.5"/>':''}`);
const key=k=>/^(LMB|RMB|Wheel|Mouse|Click|Drag)$/.test(k)?`<i class="mouse">${MOUSE(k==='Click' || k==='Drag'?'LMB':k)}</i>`:`<kbd${k.length>1?' class="wide"':''}>${k}</kbd>`;
const cache=new Map();

/** HTML for one action, or for a literal 'key:E' / 'pad:RT'. */
export function glyph(action) {
  if (cache.has(action)) return cache.get(action);
  const literal=/^(key|pad):(.+)$/.exec(action);
  const [keys,pads]=literal?[literal[1]==='key'?literal[2]:'',literal[1]==='pad'?literal[2]:'']:BINDINGS[action] ?? ['',''];
  const split=s=>s.split(' ').filter(Boolean);
  const families=['xbox','playstation','nintendo','generic'].map(f=>`<span class="f ${f}">${split(pads).map(b=>button(b,f)).join('')}</span>`).join('');
  const html=`<span class="gl${keys?'':' no-key'}${pads?'':' no-pad'}"><span class="k" aria-label="${keys}">${split(keys).map(key).join('')}</span><span class="p" aria-label="${split(pads).map(b=>SPOKEN[b] ?? b).join(', ')}">${pads?families:''}</span></span>`;
  cache.set(action,html);
  return html;
}
/** Text with {action} glyphs; <kbd>E</kbd> written elsewhere becomes the action on that key. */
export const prompt=text=>text.replace(/<kbd>([^<]+)<\/kbd>/g,(all,k)=>KEY_ACTION[k]?glyph(KEY_ACTION[k]):glyph(`key:${k}`)).replace(/\{([\w:]+)\}/g,(all,a)=>glyph(a));
