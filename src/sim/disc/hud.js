import {el} from '../dom.js';
import {feet,relative,scorecard} from './course.js';

export function discHud({sample,onNext,onRestart,onSetup}) {
  let here=[],after=[];
  const title=el('h1'),subtitle=el('p',{className:'lead'}),result=el('p',{className:'kicker'});
  const note=el('small',{className:'status'});
  const sheet=el('div',{className:'disc-scores'});
  const button=(text,onclick)=>el('button',{className:'btn',textContent:text,onclick});
  const next=button('Next hole',onNext),again=button('Play again',onRestart);
  const card=el('section',{className:'sheet over disc-card',hidden:true,role:'dialog','aria-modal':'true'},
    el('div',{className:'card'},result,title,subtitle,sheet,note,el('div',{className:'row'},next,again,button('Courses',onSetup))));
  document.body.append(card);
  return {
    /** Thrown by hand (?click): about as hard as the way to the basket asks for. */
    far(m) {const v=m>85?24:m>32?19:11;sample.motion=[0,v*(v<12?.18:.12),v];},
    close() {card.hidden=true;},
    /** The bar: the hole and its par, the throws so far, and from the second hole on how the round stands. */
    cells:n=>[...here,[n,n===1?'throw':'throws'],...after],
    tee(course,scores) {
      const h=course.holes[scores.length];
      here=[[h.number,'Hole',true],[h.par,'Par',true]];
      after=scores.length?[[scorecard(course.holes,scores).score,'Score',true]]:[];
    },
    finish({holes,name},scores) {
      const n=scores.length,h=holes[n-1],done=n===holes.length;
      const {score,total}=scorecard(holes,scores);
      result.textContent=done?'Round complete':'Hole '+h.number+' complete';
      title.textContent=done?score==='E'?'Even par':score+' overall':scores[n-1]===1?'Ace!':
        ({'-2':'Eagle','-1':'Birdie','0':'Par','1':'Bogey','2':'Double bogey'})[scores[n-1]-h.par] ?? relative(scores[n-1]-h.par);
      subtitle.textContent=`${name} · ${total} throws · ${score}`;
      const cell=(text,tag='span')=>el(tag,{textContent:text});
      note.textContent=holes.some(h=>h.estimated)?'* Estimated par':'';
      if (done) {
        // Key by the actual layout so practice and different round lengths stay separate.
        try {
          const key='disc.best.'+JSON.stringify(holes.map(h=>[h.path[0],h.path.at(-1),h.par]));
          const previous=Number(localStorage.getItem(key));
          const best=previous?Math.min(previous,total):total;
          localStorage.setItem(key,String(best));
          subtitle.textContent+=' · Best '+best;
        } catch {} // A private WebView can disable storage.
      }
      sheet.replaceChildren(...['Hole','Length','Par','Throws','Score'].map(t=>cell(t,'b')));
      scores.forEach((s,i)=>{
        const h=holes[i];
        sheet.append(cell(h.number),cell(feet(h.length)),cell(h.par+(h.estimated?'*':'')),cell(s),cell(relative(s-h.par),'strong'));
      });
      next.hidden=done;next.className='btn primary';again.className=done?'btn primary':'btn';
      card.hidden=false;
      sheet.scrollTop=sheet.scrollHeight;
      (done?again:next).focus();
    },
  };
}
