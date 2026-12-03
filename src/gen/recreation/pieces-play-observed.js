import {METAL,PLASTIC} from './model.js';

const H=1.2,SLIDE={s:3,m:PLASTIC},PIPE={s:6,m:METAL},ACCENT={s:6,m:PLASTIC},STEEL={c:'#a9afb3',m:METAL};
export const observedPlayPieces={
  slideBanked(m) {
    const rows=[];
    for (let i=0;i<=9;i++) {
      const t=i/9,y=.24+.96*(1-t*t*(3-2*t)),x=.18*Math.sin(t*Math.PI*2);
      rows.push([[x+.28,y+.19,2.45*t],[x+.19,y+.035,2.45*t],[x-.16,y,2.45*t],[x-.28,y+.16,2.45*t]]);
    }
    m.sheet(rows,.04,SLIDE);
    m.post(0,-.08,1.25,.77,.047,STEEL,6);m.post(0,-.08,2.34,.33,.047,STEEL,6);
    m.bar([-.31,H+.06,.02],[-.31,H+.63,.02],.034,PIPE,6);
    m.bar([.31,H+.06,.02],[.31,H+.63,.02],.034,PIPE,6);
  },
  climbRungs(m) {
    for (const x of [-.42,.42]) m.bar([x,-.1,1.05],[x,H+.16,0],.038,PIPE,6);
    for (let i=1;i<=5;i++) {const t=i/6;m.bar([-.42,t*H,1-t],[.42,t*H,1-t],.032,ACCENT,6);}
  },
};
