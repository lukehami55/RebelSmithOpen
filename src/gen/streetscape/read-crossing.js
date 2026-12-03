import {colourClass,lightness} from '../recreation/palette.js';
import {median} from '../recreation/evidence.js';

// Sample only a mapped or planned crossing. Read the contrast of the paint against the same arm.
export function readCrossing(imagery,p,half,tags={}) {
  const mapped=tags?.['crossing:markings']?.split(':')[0],rainbow=tags?.colour==='rainbow';
  const style=rainbow?'decorative':tags?.surface==='bricks'?'brick':/^(continental|ladder|zebra|brick|decorative|lines)$/.test(mapped)?mapped:null;
  const details={rainbow,skew:tags?.['crossing:markings']==='ladder:skewed'};
  if (!imagery) return {style:style ?? 'continental',...details};
  const at=(f,r)=>imagery.color(p.x+p.dx*f-p.dz*r,p.z+p.dz*f+p.dx*r);
  const tone=(f,r)=>{const c=at(f,r);return c?lightness(c):NaN;};
  const columns=[];
  for (let r=-half+.55;r<half-.55;r+=.25) {
    const base=median([-1.7,4.8].map(f=>tone(f,r))),mid=at(1.4,r);
    if (!mid || !Number.isFinite(base)) continue;
    const hue=colourClass(mid),background=[at(-1.7,r),at(4.8,r)].filter(Boolean);
    const distinct=background.length===2 && background.every(c=>colourClass(c)!==hue) && Math.max(...mid)-Math.min(...mid)>25;
    columns.push({r,mid:lightness(mid)-base,hue,distinct,yellow:mid[0]>145 && mid[1]>mid[0]*.73 && mid[1]<mid[0]*1.1 && mid[2]<mid[1]*.7,line:Math.min(tone(.05,r),tone(2.8,r))-base});
  }
  if (columns.length<12) return {style:style ?? 'continental',...details};
  const brick=columns.filter(c=>c.distinct && /red|orange/.test(c.hue)).length/columns.length;
  const peaks=columns.filter((q,i,a)=>q.mid>15 && q.mid>a[i-1]?.mid && q.mid>=a[i+1]?.mid);
  const gaps=peaks.slice(1).map((q,i)=>q.r-peaks[i].r).filter(n=>n>=.8 && n<=1.9);
  const ladder=columns.filter(q=>q.mid<12 && q.line>18).length/columns.length>.27;
  const colours=columns.filter(c=>c.mid>15),yellow=colours.filter(c=>c.yellow).length;
  const vivid=columns.filter(c=>c.distinct && /blue|purple|teal|orange|red/.test(c.hue));
  const decorative=vivid.length>columns.length*.6 && new Set(vivid.map(c=>c.hue).filter(h=>vivid.filter(c=>c.hue===h).length>=3)).size>=3;
  const pitch=gaps.length>=3?median(gaps):1.22;
  let skew=false,width=2.75;
  if (gaps.length>=3) {
    const response=d=>median(peaks.map(q=>tone(.55,q.r-d)+tone(2.2,q.r+d)));
    skew=Math.max(response(.25),response(-.25))>response(0)+15;
    for (let d=1.8;d<4.4;d+=.22) {
      if (median(peaks.map(q=>tone(d,q.r)-tone(4.8,q.r)))<10) {width=d;break;}
    }
  }
  return {...details,style:style ?? (brick>.65?'brick':decorative?'decorative':ladder?'ladder':skew?'zebra':'continental'),
    colour:yellow>=3 && yellow>colours.length*.65?'yellow':'white',width,pitch,confidence:gaps.length/Math.max(1,peaks.length)};
}

