// Orders place suggestions: how well the words match, how close it is, how well known it is. Pure.
import {metres} from '../game/nav/geo.js';

const ABBR={st:'street',ave:'avenue',av:'avenue',blvd:'boulevard',rd:'road',dr:'drive',ln:'lane',ct:'court',pl:'place',pkwy:'parkway',hwy:'highway',cir:'circle',ter:'terrace',trl:'trail',sq:'square',
  n:'north',s:'south',e:'east',w:'west',ne:'northeast',nw:'northwest',se:'southeast',sw:'southwest',mt:'mount',ft:'fort'};
const SHORT=Object.fromEntries(Object.entries(ABBR).map(([a,b])=>[b,a]));
export const words=text=>String(text ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'\u2019.]/g,'').split(/[^a-z0-9]+/).filter(Boolean);
const same=(a,b)=>a===b || ABBR[a]===b || SHORT[a]===b || ABBR[a]!==undefined && ABBR[a]===ABBR[b];
/** 1 for a whole word, less for a beginning or a slip of one letter. */
function hit(q,list) {
  let best=0;
  for (const w of list) {
    if (same(q,w)) return 1;
    if (w.startsWith(q) && q.length>1) best=Math.max(best,.72+.25*q.length/w.length);
    else if (q.length>3 && w.length>3 && !/\d/.test(q) && near(q,w)) best=Math.max(best,.6);
  }
  return best;
}
function near(a,b) { // one letter wrong, missing or extra, ignoring what is still to be typed
  if (b.length>a.length+1) b=b.slice(0,a.length+1);
  if (Math.abs(a.length-b.length)>1) return false;
  let i=0;
  while (i<a.length && a[i]===b[i]) i++;
  return a.slice(i+1)===b.slice(i+1) || a.slice(i)===b.slice(i+1) || a.slice(i+1)===b.slice(i);
}
/** How well a place answers the words typed, 0..1. */
export function match(query,place) {
  const q=words(query),title=words(place.title),rest=words(`${place.detail ?? ''} ${place.postcode ?? ''} ${place.state ?? ''}`);
  if (!q.length) return 0;
  let sum=0,total=0,inTitle=0;
  for (const w of q) {
    const weight=/^\d+$/.test(w)?1.4:ABBR[w]?.5:1,t=hit(w,title),d=hit(w,rest);
    if (t>=d && t>0) inTitle++;
    sum+=weight*Math.max(t,d*.94);total+=weight;
  }
  const covered=sum/total,whole=title.length && inTitle>=title.length && title.every(w=>q.some(x=>same(x,w)))?1:0;
  // A name the words say entirely beats one that only contains them.
  return covered*covered*(.78+.12*whole+.1*Math.min(1,inTitle/Math.max(1,title.length)));
}
const FAME={country:.1,state:.36,county:.02,city:.32,district:.1,locality:.06};
/** Best first. near {lat,lon} may be null. Every place keeps its distance in metres. */
export function rank(query,places,near=null,limit=6) {
  // A single word that names a city means the city; "city, state" and street numbers speak for themselves.
  const scored=places.map((p,i)=>{
    const text=p.text ?? match(query,p),metresAway=near?metres(near,p):null,km=metresAway===null?null:metresAway/1000;
    const close=km===null?0:.34/(1+km/18)+.1/(1+km/300);
    const town=p.kind && FAME[p.kind] && text>.8?FAME[p.kind]*(p.fame ?? 1):0;
    return {...p,metres:metresAway,score:text+(text<.35?close*.25:close)+town-(p.order ?? i)*.006};
  }).sort((a,b)=>b.score-a.score);
  const out=[];
  for (const p of scored) {
    if (out.some(o=>alike(o,p))) continue;
    out.push(p);
    if (out.length>=limit) break;
  }
  return out;
}
/** Tenants of one door, pieces of one street in one town, and repeats close by are one suggestion. */
export function alike(a,b) {
  const apart=metres(a,b);
  if (a.door && b.door && words(a.door).map(w=>ABBR[w] ?? w).join(' ')===words(b.door).map(w=>ABBR[w] ?? w).join(' ')) return true;
  if (a.name===b.name && (a.kind==='street' && b.kind==='street' && a.detail?apart<20000:apart<1200)) return true;
  // One business by two sources: the same name, or one name the start of the other ("Topgolf", "Topgolf Brooklyn Center").
  const ta=a.title?.toLowerCase() ?? '',tb=b.title?.toLowerCase() ?? '';
  return ta===tb && apart<250 || apart<180 && ta.length>3 && tb.length>3 && (ta.startsWith(tb) || tb.startsWith(ta));
}
