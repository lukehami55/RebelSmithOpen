// Search for a place: suggestions as one types, nearest first; the same box on the launch screen and in the pause menu.
import {withinUsCoverage} from '../data/geography.js';
import {outsideMessage} from '../data/lower48.js';
import {addressAt,lastPlace,search,suggest,coverageNotice,resultDetail} from './places.js';
import {warmPlaces} from './place-local.js';
import {bearingTo,compass,metres,say} from '../game/nav/geo.js';
import {el,html} from './dom.js';
import {createKeyboard} from './osk.js';

const ARROW='<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 .8 10.6 11 6 8.6 1.4 11z"/></svg>';
export const isBare=name=>/^[-\d., ]+$/.test(name);
/** Distance and direction from a place to another, as a small node. */
export function away(from,to,units) {
  if (!from) return null;
  const deg=bearingTo(from,to),m=metres(from,to);
  const n=html('span',{className:'away'},`${ARROW}<b></b> ${compass(deg)}`);
  n.querySelector('b').textContent=say(m,units);
  n.querySelector('svg').style.transform=`rotate(${deg.toFixed(0)}deg)`;
  return n;
}

/**
 * near(): {lat,lon} that suggestions lean to, or null. player(): where distances are measured from, or null.
 * onChoose(place,{fly}) a place was picked; onClear() it was let go; onGo(place) Enter on a picked place. onLikely(place) one is pointed
 * at in the list, or is the only one there; onLikely(null) no longer.
 */
export function createFinder({near,units,player=()=>null,onChoose,onClear,onGo,onLikely=()=>{},action=null,inline=false,placeholder='Address, place or lat, lon'}) {
  const input=el('input',{type:'text',className:'find-input',placeholder,autocomplete:'off',spellcheck:false,enterKeyHint:'search','aria-label':'U.S. address',role:'combobox','aria-expanded':'false','aria-controls':'suggestions','aria-autocomplete':'list','data-osk':''});
  const clear=el('button',{type:'button',className:'clear',textContent:'×','aria-label':'Clear',hidden:true});
  const list=el('ul',{className:`suggest${inline?' inline scroll':''}`,id:'suggestions',role:'listbox',hidden:true}),status=el('p',{className:'status',role:'status'});
  const form=el('form',{className:'find',onsubmit:submit},el('div',{className:'field'},input,clear,inline?null:list),action);
  const keyboard=createKeyboard(input,{onEnter:()=>form.requestSubmit(),onClose:()=>input.focus()});
  const root=el('div',{className:'finder'},form,keyboard.node,status,inline?list:null);
  let items=[],at=-1,timer=0,blur=0,query=null,job=null,pinning=null,chosen=null;
  // Where suggestions lean: what the caller says, else the last place opened.
  const lean=()=>near() ?? lastPlace();
  warmPlaces(lean());
  const say1=(text,bad=false)=>{status.textContent=text;status.className='status'+(bad?' bad':'');};
  const close=()=>{list.hidden=true;at=-1;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');};
  const stop=()=>{query?.abort();job?.abort();pinning?.abort();clearTimeout(timer);};
  const mark=k=>{
    at=k;
    [...list.children].forEach((n,i)=>n.setAttribute('aria-selected',String(i===k)));
    if (k>=0 && !chosen) onLikely(items[k]);
    if (k>=0) {input.setAttribute('aria-activedescendant',`s${k}`);list.children[k].scrollIntoView({block:'nearest'});}
  };
  function choose(place,{fly=true,text=true,quiet=false}={}) {
    chosen=place;
    stop();
    if (text) {input.value=place.name;clear.hidden=false;}
    close();keyboard.close();
    if (!quiet) say1('');
    onChoose(place,{fly});
  }
  function show(found,notice=list.dataset.notice) {
    list.dataset.notice=notice || '';
    items=found;
    const from=player();
    list.replaceChildren(...found.map((p,i)=>el('li',{id:`s${i}`,role:'option','aria-selected':'false',onmousedown:e=>e.preventDefault(),onmouseenter:()=>mark(i)},
      el('button',{type:'button',tabIndex:inline?0:-1,onclick:()=>choose(p)},el('span',{className:'words'},el('b',{textContent:p.title || p.name}),el('small',{textContent:resultDetail(p,notice)})),away(from,p,units)))));
    list.hidden=!found.length;
    input.setAttribute('aria-expanded',String(found.length>0));
    at=-1;
    if (found.length===1 && !chosen) onLikely(found[0]);
  }
  function look() {
    const q=input.value.trim();
    query?.abort();
    if (q.length<3 || /^[-\d.,\s]+$/.test(q)) {close();return;}
    const mine=query=new AbortController(),toward=lean();
    const take=({items:found,outside})=>{
      if (mine.signal.aborted || chosen || input.value.trim()!==q) return;
      // A wider answer never moves what is already being picked from.
      if (at>=0 || list.contains(document.activeElement)) return;
      const notice=coverageNotice(outside);
      if (list.dataset.notice!==notice || found.map(p=>p.name).join()!==items.map(p=>p.name).join() || list.hidden) show(found,notice);
      if (notice) say1(notice,true);else if (!found.length) say1('No match yet. Press Enter to look it up.');else say1('');
    };
    suggest(q,{signal:mine.signal,near:toward,onMore:take}).then(take,error=>{if (!mine.signal.aborted) {close();say1(`${error.message} Press Enter to look it up.`,true);}});
  }
  input.oninput=()=>{
    stop();items=[];close();
    if (chosen) {chosen=null;onClear?.();} else onLikely(null);
    clear.hidden=!input.value;
    say1('');
    timer=setTimeout(look,140);
  };
  input.onfocus=()=>{clearTimeout(blur);if (items.length && !chosen && input.value.trim().length>2) show(items);};
  input.onblur=()=>{if (!inline) blur=setTimeout(close,120);};
  input.onkeydown=event=>{
    if (event.key==='ArrowDown' || event.key==='ArrowUp') {
      if (list.hidden && items.length && !chosen) show(items);
      if (list.hidden) return;
      event.preventDefault();
      mark((at+(event.key==='ArrowDown'?1:-1)+items.length+(at<0 && event.key==='ArrowUp'?1:0))%items.length);
    } else if (event.key==='Enter' && at>=0 && !list.hidden) {event.preventDefault();choose(items[at]);}
  };
  input.addEventListener('padopen',()=>{input.focus();keyboard.open();});
  clear.onclick=()=>{stop();input.value='';if (chosen) onClear?.();else onLikely(null);chosen=null;items=[];clear.hidden=true;say1('');close();input.focus();};
  async function submit(event) {
    event.preventDefault();
    if (chosen) {onGo(chosen);return;}
    const text=input.value.trim();
    if (!text) {input.focus();say1('Type an address or drop a pin on the map.');return;}
    stop();
    const mine=job=new AbortController();
    say1('Looking it up');
    try {
      const {items:matches,outside,confirm}=await search(text,{signal:mine.signal,near:lean()});
      if (mine.signal.aborted) return;
      if (outside) {
        say1(coverageNotice(outside),true);
        input.focus();
        show(matches,coverageNotice(outside));
        return;
      }
      if (!matches.length) {say1('Nothing found in the lower 48 states. Add the city and state, or drop a pin.',true);return;}
      const best=matches[0],plain=isBare(best.name);
      if (!confirm && (plain || matches.length===1 && !best.approximate)) {choose(best);if (plain || !inline) onGo(best);return;}
      say1(best.approximate?'No exact match. Pick the nearest one.':'Pick one.');
      input.focus();
      show(matches,'');
    } catch (error) {if (!mine.signal.aborted) say1(error.message,true);}
  }
  return {
    root,input,
    get chosen() {return chosen;},
    get listOpen() {return !list.hidden && Boolean(items.length);},
    say:say1,choose,
    showMap() {
      clearTimeout(timer);query?.abort();job?.abort();
      keyboard.close();input.blur();close();
    },
    /** Escape or B: the keyboard first, then the list. Returns whether something closed. */
    back() {
      if (keyboard.shown) {keyboard.close();return true;}
      if (!list.hidden && !inline) {close();return true;}
      return false;
    },
    /** A pin on the map: the spot at once, its address when known. */
    async pin(lat,lon) {
      stop();close();items=[];
      if (!withinUsCoverage(lat,lon)) {onClear?.();chosen=null;say1(outsideMessage,true);return;}
      const name=`${lat.toFixed(5)}, ${lon.toFixed(5)}`;
      choose({lat,lon,name,title:name,detail:''},{fly:false,quiet:true});
      const mine=pinning=new AbortController();
      say1('Finding the address');
      const place=await addressAt(lat,lon,mine.signal).catch(()=>null);
      if (mine.signal.aborted || !place) return;
      choose(place,{fly:false});
    },
    stop,
  };
}
