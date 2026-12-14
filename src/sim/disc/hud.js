import {el} from '../dom.js';
import {discs} from './flight.js';
import {feet,relative,scorecard} from './course.js';

export function discHud({root,flight,sample,onNext,onRestart,onSetup}) {
  const label=root.querySelector('.ball');
  root.classList.add('disc-hud');
  root.querySelector('.board small:last-of-type').textContent='Throws';
  root.querySelector('.board>div:last-child small').textContent='Basket';
  const controls=el('div',{className:'disc-bag'});
  root.append(controls);
  const fields=[];
  function option(label,list,set) {
    const select=el('select',{'aria-label':label});
    for (const [value,text] of list) select.append(el('option',{value,textContent:text}));
    select.onchange=()=>{set(select.value);select.blur();};
    fields.push(select);
    controls.append(el('label',{},el('small',{textContent:label}),select));
    return select;
  }
  const club=option('Disc',Object.entries(discs).map(([key,p])=>[key,p.name]),key=>{
    flight.profile=discs[key];
    const v={driver:24,mid:19,putter:11}[key];
    sample.motion=[0,v*(key==='putter'?.18:.12),v];
  });
  option('Spin',[[1,'RHBH / LHFH'],[-1,'LHBH / RHFH']],v=>flight.hand=Number(v));
  option('Release',[[0,'Flat'],[10,'Hyzer 10°'],[22,'Hyzer 22°'],[-10,'Anhyzer 10°'],[-22,'Anhyzer 22°']],v=>flight.hyzer=Number(v));
  option('Nose',[[0,'Neutral'],[-3,'Down 3°'],[4,'Up 4°']],v=>flight.nose=Number(v));
  option('Spin rate',[[1,'Auto'],[.75,'Lower'],[1.25,'Higher']],v=>flight.spinScale=Number(v));
  const title=el('h1'),subtitle=el('p',{className:'lead'}),result=el('p',{className:'kicker'});
  const note=el('small',{className:'status'});
  const sheet=el('div',{className:'disc-scores'});
  const button=(text,onclick)=>el('button',{className:'btn',textContent:text,onclick});
  const next=button('Next hole',onNext),again=button('Play again',onRestart);
  const card=el('section',{className:'sheet over disc-card',hidden:true,role:'dialog','aria-modal':'true'},
    el('div',{className:'card'},result,title,subtitle,sheet,note,el('div',{className:'row'},next,again,button('Courses',onSetup))));
  document.body.append(card);
  return {
    armed(on) {for (const select of fields) select.disabled=!on;},
    close() {card.hidden=true;},
    tee(course,scores) {
      const h=course.holes[scores.length];
      label.textContent=`Hole ${h.number} · Par ${h.par}${h.estimated?'*':''} · ${scorecard(course.holes,scores).score}`;
      club.value=h.length>85?'driver':h.length>32?'mid':'putter';
      club.onchange();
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
