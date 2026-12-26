// A building class by itself is insufficient. Other places of worship
// share the church mesh kit. Require an identified church in the map data.
export function bellTower(tile,eye,destroyed) {
  for (const b of tile?.meta?.buildings?.structures ?? []) {
    if (b.kind!=='church' || !/\b(church|chapel|cathedral|basilica)\b/i.test(b.name) || destroyed?.has(b.id)) continue;
    const [x,y,z]=b.centre;
    if ((x-eye.x)**2+(z-eye.z)**2<125**2) return {x,y:b.roof ?? y,z};
  }
}

export function activity(here,h,{season,place,uNight,uSnow},water,year) {
  const {month,tempC,phase}=season;
  if (uSnow.value>.03) return;
  if (uNight.value>.65 && water.pond && !water.coast && place.lon>=-96 && place.lon<-66 &&
      place.lat>=30 && place.lat<49 && month>=2 && month<=4 && tempC>=6 && tempC<23) {
    return ['peepers',water.pond,.061];
  }
  if (uNight.value>.24 || tempC<7) return;
  if (h>=9 && h<19) {
    if (here.play) return ['school',here.play,.064];
    if (here.hoop) return ['ball',here.hoop,.095];
  }
  if (!here.yard || tempC<17 || month<5 || month>7) return;
  if (h>=6 && h<9) return ['sprinkler',here.yard,.064];
  // The season dial always runs through a 365-day year. Resolve its date
  // in this year's calendar, including the extra weekday after February.
  if (h>=9 && h<17) {
    const leap=new Date(Date.UTC(year,1,29)).getUTCDate()===29;
    const day=1+Math.floor(phase*365+1e-6)+(leap?1:0);
    if (new Date(Date.UTC(year,0,day)).getUTCDay()===6) return ['mower',here.yard,.093];
  }
}

export function neighbourhood(ctx,clips,voices) {
  let next=ctx.currentTime+3+Math.random()*150,previousHour,lastBell=-Infinity,lastHorn=-Infinity;
  const year=new Date().getFullYear();
  function play(name,p,level,eye,reach=78) {
    const d=Math.hypot(p.x-eye.x,p.y-eye.y,p.z-eye.z);
    if (!(d<reach)) return false;
    const b=clips.get(name);
    return b && voices.call(b,p,level,d,reach);
  }
  return function update(eye,here,h,env,st,water,life) {
    const t=ctx.currentTime,trip=st.trains?.trip;
    if (trip?.speed>0 && t-lastHorn>75 && trip.stops?.some(s=>s.s>trip.head && s.c.major && s.c.warning)) {
      if (play('crossing',trip,.16,eye,350)) lastHorn=t;
    }
    // Do not chime on arriving at a static noon, nor on scrubbing time.
    if (here.tower && h>=7 && h<21 && t-lastBell>90) {
      const minute=(h%1)*60;
      if (minute>=59.5) clips.get('chime');
      if (minute<.5 && previousHour<h && h-previousHour<.02 && Math.floor(previousHour)!==Math.floor(h)) {
        if (play('chime',here.tower,.1,eye,165)) lastBell=t;
      }
    }
    previousHour=h;
    if (t<next || life<.65) return;
    const candidate=activity(here,h,env,water,year);
    if (!candidate) {next=t+4;return;}
    if (play(...candidate,eye)) next=t+105+Math.random()*190;
  };
}
