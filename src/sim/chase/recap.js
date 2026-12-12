// Give the same performance on a longer route more points. Keep the letter
// grade comparable across routes and reserve S for a clean, accurate escape.
export function recap({health,progress,score,result,stats},length) {
  const {throws,hits,civilians,streak}=stats;
  const accuracy=throws?Math.round(100*hits/throws):0;
  const escaped=result==='won';
  const target=Math.max(1,Math.round(length/160));
  const rating=Math.round(25*progress+.3*health+.25*accuracy+
    12*Math.min(1,score/target)+8*Math.min(1,streak/Math.min(3,target))-10*civilians);
  const grade=escaped?(rating>=90 && !civilians?'S':rating>=75?'A':rating>=60?'B':'C'):progress>=.75?'C':'D';
  const points=Math.max(0,Math.round(length*progress+score*125+50*streak+accuracy*2+
    (escaped?500+health*5:0)-civilians*200));
  return {accuracy:throws?accuracy+'%':'—',points,grade};
}
