// How far grass that nobody waters has gone to straw, by place and month: the usual year of 1200 small airfields of the country, mown and never
// sprinkled, as seen from space (NASA MODIS MOD13Q1, vegetation index at 250 m, 2019, 2021 and 2023; public domain), read against 114 dated
// photographs from the street. It knows what warmth alone does not tell: the ryegrass and clover that keep the roadsides of the Gulf green from
// February, the burnt Augusts of Texas and Montana.
// Rows of 2.5 degrees from 22.5 north, cells of 2.5 degrees from 125 west; twelve months a cell, in 35ths (0 green, z straw or earth); '.': none.
const SOUTH=22.5,WEST=-125,CELL=2.5,ROWS=[
'.................zzzygzzzzzzz......',
'..........e99b206rbaad47a331765101.....000100000000......',
'........zzzzzzzzzzzzea8b42bsulljb6150009xk49630000085300a80000000000b81000000012000000000000000010000000000000000000020000000000......',
'....zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzog6c13dqwmqomg43001lzl79pl20001pzlbb674000038510000000000000510056000012000000000000000000000000ce7700000169......',
'.5105wzzzzzztzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzyzzzzzzzzzzzzzzzzzzzzzyzzyzzqqwvyy806owxxsf1002i74ajqj800005jbch540000011103onrzg000umts7520000000176400000010028810000000047730000000030000000000006ad400000003....',
'.s651stzzzxulskpuzzzzzzztzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzyuyzzzzzzzvh88fnuzzjpl911057clqvtg10000009mlog10000323ekkg00000104eifa00000004d871000002166360000000001781000002101895000000005124000000000....',
'e14begtzzqf5kd82kmnlzvpfzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzonpsxwxzzzzzzzzzzzzzzzzzwenpvzzzzzzrkb69pzyzzzwi20000esuxyx7000001fpyyuf000000jtgrk80000007koue270000fpnmtp10000004cgi50000000148i90000000019e4001004203016000000025ninc6000019b...',
'srqgajnsornkzzzzzxzzzzzzzzzzzzzzzzzzzzzzztzzzzzzzzzzzzzzzzzzzzzzpuzzzzzzzzzzzzzzzzzzzzzzxptwzzzzzzzzzehvzzzzzzzzxi000jyzzzzzu1000itxzzzyu1000exzzzy80000008ovzvna00004flzzzvq00007tyxyvuk10004irsxwg100000067hg300000018ipp900000028hsn400000007eor800000004ajlc00000005..',
'22000ezzzl00xzzzwuxvsxywzzzwsszzzzzzzzzzscgkmstzzzzzwtzzzzzzzzzzubqtoqxzzzzzztjkpyzzzzzzwluyzzzzzzzzxmpuyzzzzzzz81168fpyzzzs400003nyzzzzy1000isyzzzzx0000ixzzzzt7000007kxzzo00000006iml600000002qwsl10000018.juuh0000003dwrso00000029ewze000000057mo5000000000ga400000000048200000000',
'020128xxf9001500005swj00wzxnoepzzywpzzzoe1zzzyyzzzzzkfptsrwzzzzztalvptxzzzzzrfoyzxzzzzzzmlrywtsyzzzzy65hwvyzzzzzyd001etzzzzzo10002izzzzzs3000iwzzzzy500000enzzwq1000008gzzxr0000005dzzzw3000008gvzyf70000034...pzsd00000001zzzwa0001278zzza00000000kzzc00000002',
'0100004pne01bmb000691100zzyvk4lzd8gzzzsi00bwpf1pzzzz600yzlfzzzzzzrzzzzzzzzzzwmszyyzzzzzzyicuwyzzzzzzzo0mvyzzzzzzz601dmtzzzzzz2007fqzzzzzm00085izzzxs7000002szzzz5000856x..........'].map(r=>r.match(/\.|[0-9a-z]{12}/g).map(c=>c==='.'?null:Array.from(c,v=>parseInt(v,36)/35)));
const MIDDLE=[15,46,74,105,135,166,196,227,258,288,319,349],DAYS=365;
/** Twelve months of it at a place, 0 green to 1 straw, or null outside the 48 states. From cell to cell it goes over evenly. */
export function strawYear(lat,lon) {
  const v=(lat-SOUTH)/CELL-.5,u=(lon-WEST)/CELL-.5,out=Array(12).fill(0);
  let sum=0;
  if (!(v>-1 && v<ROWS.length && u>-1 && u<24)) return null;
  for (let j=Math.floor(v)-1;j<=Math.floor(v)+2;j++) for (let i=Math.floor(u)-1;i<=Math.floor(u)+2;i++) {
    const c=ROWS[j]?.[i],d=Math.hypot(j-v,i-u),w=c?Math.max(0,1-d/1.5)**2+1e-6*Math.max(0,4-d):0;
    if (w) {sum+=w;for (let m=0;m<12;m++) out[m]+=w*c[m];}
  }
  return sum?out.map(q=>q/sum):null;
}
/** Of a year of months the figure of a day. */
export function onDay(year,day) {
  const d=((day%DAYS)+DAYS)%DAYS;
  let m=11;
  while (m>=0 && MIDDLE[m]>d) m--;
  const a=(m+12)%12,b=(m+1)%12,from=MIDDLE[a]-(m<0?DAYS:0),to=MIDDLE[b]+(m===11?DAYS:0),t=(d-from)/(to-from),k=t*t*(3-2*t);
  return year[a]*(1-k)+year[b]*k;
}
