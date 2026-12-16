import {btn,el} from './dom.js';
import {connectRoom,makeCode,validCode} from '../game/room.js';

export function createLobby({onOpen,onLeave,locations,action,resetPanel,kidsMode,onKidsMode}) {
  let mode=0,host=false,room=null,connecting=false,attempt=0;
  const tabs=el('div',{className:'game-tabs',role:'group','aria-label':'Game mode'});
  const methods=el('div',{className:'game-tabs',role:'group','aria-label':'Players'});
  const choices=(root,names,change)=>names.forEach((textContent,i)=>root.append(el('button',{type:'button',textContent,onclick:()=>{change(i);render();}})));
  const select=(root,value)=>Array.from(root.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(value===i)));
  const hint=el('p',{className:'mode-hint'});
  const code=el('input',{type:'text',maxLength:6,autocomplete:'off',spellcheck:false,placeholder:'Room code','aria-label':'Six-character room code'});
  const status=el('p',{role:'status',className:'room-state'});
  const invite=el('strong',{className:'room-code'});
  const join=el('form',{className:'join-room',onsubmit:e=>{e.preventDefault();connect(null);}},code,btn('Join',{type:'submit',className:'primary'}));
  const cancel=btn('Cancel',{className:'quiet',onclick:()=>{stop();render();}});
  const ident=el('div',{className:'last-light'},el('strong',{textContent:'Last Light'}),el('small'));
  const kids=el('button',{type:'button',className:'kids-mode',role:'switch','aria-label':'Kids Mode','aria-describedby':'kids-note',
    onclick() {kidsMode=!kidsMode;onKidsMode(kidsMode);render();}},
    el('span',{},'Kids Mode',el('small',{id:'kids-note',textContent:'Explore without combat or damage'})),el('b'));
  const root=el('section',{className:'lobby'},tabs,kids,ident,methods,hint,join,invite,status,cancel);
  choices(tabs,['Free roam','Zombies'],i=>{mode=i;});
  let method=0;
  choices(methods,['Solo','Host room','Join room'],i=>{method=i;});
  function render(message='') {
    const joining=mode && method===2;
    host=mode && method===1;
    select(tabs,mode);select(methods,method);
    root.classList.toggle('outbreak',!!mode);
    ident.hidden=!mode;
    ident.lastChild.textContent=method?'Two-player survival':'Solo survival';
    methods.hidden=!mode || connecting;
    tabs.hidden=connecting || kidsMode;
    kids.hidden=!!mode;
    kids.setAttribute('aria-checked',String(kidsMode));
    kids.lastChild.textContent=kidsMode?'On':'Off';
    locations.hidden=!!joining || connecting;
    join.hidden=!joining || connecting;
    hint.hidden=!mode || connecting;
    hint.textContent=joining?'Enter the code from your host. You’ll start together at their location.':
      host?'Pick a location to get a code. The player who joins will see your chosen address.':
      'Hold out for as many rounds as you can. Secure the relay and depot to call a rescue helicopter.';
    action.querySelector('span').textContent=host?'Host':mode?'Play':'Launch';
    status.textContent=message;status.hidden=!message;
    invite.hidden=!connecting || !host;
    cancel.hidden=!connecting;
    if (joining && !connecting) code.focus();
  }
  function stop() {
    attempt++;room?.close();room=null;connecting=false;
  }
  async function connect(place) {
    if (connecting) return;
    const key=host?makeCode():code.value.trim().toUpperCase();
    if (!validCode(key)) {render('Enter all six characters from the room code.');return;}
    const ticket=++attempt;
    connecting=true;
    resetPanel();
    invite.textContent='';
    render(host?'Creating room…':'Joining room…');
    let launched=false;
    function failed(message) {
      if (ticket!==attempt) return;
      stop();
      if (launched) onLeave(message);
      else render(message);
    }
    try {
      const {Peer}=await import('peerjs');
      if (ticket!==attempt) return;
      room=connectRoom(Peer,{code:key,host,place,onClose:failed,
        onStatus(message) {invite.textContent=key;render(message+' · Share this code');},
        onStart(next,link) {launched=true;onOpen(next,{room:link});},
      });
    } catch {failed('Could not open multiplayer. Check your connection and try again.');}
  }
  render();
  return {root,stop,launch(place) {
    if (connecting || locations.hidden) return;
    if (host) connect(place);
    else onOpen(place,mode?{room:null}:null);
  }};
}
