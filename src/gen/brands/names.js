// What a place record says on its sign. Records carry legal suffixes, store numbers,
// slogans and departments; a sign carries a name. Nothing here invents one.

const NOT_A_SHOP=/(^|_)(atm|atms|package_locker|rental_kiosk|vending_machine_supplier|propane_supplier|parking|charging_station|ev_charging_station|bus_station|bus_stop|park|playground|trail|bridge|lake|cemetery|historic_site|landmark_and_historical_building|neighborhood|money_transfer_service|shipping_center|key_and_locksmith|mailbox|monument|apartment|condominium|real_estate)($|_)/;
// Counters inside other people's shops: their name is on the window, never on the building.
const COUNTER=/^(hunt brothers|krispy krunchy|chester s chicken|champs chicken|noble roman s take|pizza hut express|godfather s pizza express|cooper s express|deli express)\b/;
const MACHINE=/\batms?\b|redbox|\bcat scales?\b|coinstar|ecoatm|bitcoin|libertyx|rockitcoin|amazon (locker|hub|counter)|ups access|fedex (drop|on ?site)|minute ?key|western union|moneygram|blue rhino|propane exchange|tesla (super|destination)|chargepoint|electrify|drop ?box|access point|clothing_rental|\bkiosk\b|rug doctor|impark|parking (lot|ramp|garage)|\bpark ?(&|and) ?ride\b/i;
const DEPARTMENT=/\b(pharmacy|bakery|deli|photo|optical|vision|eye (care|center)|garden center|tire|auto (care|center)|money ?center|floral|liquor|grocery|pickup|car wash|gas( station)?|fuel( center)?|tech|geek|cafe|bistro|customer service|departments?|express|drive.?thr(u|ough))\b/i;

/** Plain ASCII with the marks the lettering has. */
export function plain(text) {
  return String(text ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[\u2018\u2019\u02bc`\u00b4]/g,"'").replace(/[\u2010-\u2015]/g,'-')
    .replace(/[^A-Za-z0-9&'\-.+/#!@, |():]/g,'').replace(/\s+/g,' ').trim();
}
/** Comparable form. */
const folded=new Map(),wordsByName=new Map();
export function fold(text) {
  let f=folded.get(text);
  if (f===undefined) {
    if (folded.size>6000) {folded.clear();wordsByName.clear();}
    folded.set(text,f=comparable(text));
  }
  return f;
}
// (AT&T is all small words: it would be left as a T.)
const comparable=text=>plain(text).toLowerCase().replace(/\bat ?(&|and) ?t\b/g,'att').replace(/&/g,' and ').replace(/'/g,'').replace(/[^a-z0-9]+/g,' ').replace(/\b(the|inc|llc|co|corp|company|ltd|pa|pc|llp|of|and|at)\b/g,' ').replace(/\s+/g,' ').trim();

const SUFFIX=/[,\s]+(inc|llc|l\.l\.c|ltd|llp|l\.l\.p|p\.?a|p\.?c|corp|corporation|co|gbc|d\.?d\.?s|m\.?d|d\.?c|cpas?)\.?$/i;
/** Name as it would be lettered, at most about 26 characters, or ''. */
export function signText(place,town='') {
  let t=plain(place.name);
  // "Steve Riebel - State Farm Insurance Agent" is lettered as the brand.
  if (place.brand && !/dealer/.test(place.category ?? '') && fold(t).includes(fold(place.brand)) && fold(place.brand).length>2 && t.length>plain(place.brand).length+3) t=plain(place.brand);
  t=t.replace(/\(.*?\)/g,' ').split(/ [-|:] /)[0].replace(/#\s*\d+.*$/,'').replace(/\b(store|no\.?|number)\s*\d+$/i,'');
  // Where it stands is not part of the name, unless the brand itself is of somewhere: Bank of America.
  const short=t.replace(/\s+(of|in|at|-)\s+[A-Z][\w.]*(\s+([A-Z][\w.]*|&))*$/,'');
  if (place.brand?(' '+fold(short)+' ').includes(` ${fold(place.brand)} `):t.length>24) t=short;
  t=t.replace(/\s+/g,' ').trim();
  for (let k=0;k<3;k++) t=t.replace(SUFFIX,'');
  if (town && t.length>14 && t.toLowerCase().endsWith(` ${town.toLowerCase()}`)) t=t.slice(0,-town.length-1);
  if (t.length>30) {
    // Keep whole words; a name cut mid-way reads as a mistake.
    const words=t.split(' ');
    while (words.length>1 && words.join(' ').length>30) words.pop();
    while (words.length>1 && /^(&|and|of|the|for|-|\+)$/i.test(words.at(-1))) words.pop();
    t=words.join(' ');
  }
  // Shouted records become ordinary capitals on the sign anyway; keep short all-caps names.
  return /[A-Za-z0-9]/.test(t)?t.replace(/[,.\-/+ ]+$/,''):'';
}

/** Can this record put its name on a building? -> '' or the reason it cannot. */
export function unfit(place) {
  const kinds=[place.category,...(place.kinds ?? [])].filter(Boolean);
  if (!place.name) return 'nameless';
  if (MACHINE.test(place.name) || kinds.some(k=>/^(atm|package_locker|rental_kiosk|propane_supplier|vending_machine_supplier)$/.test(k))) return 'machine';
  // A parcel counter with a shop front of its own is a shop; a depot or a drop point is not.
  if (NOT_A_SHOP.test(place.category ?? '') && !/auto_parts/.test(place.category) && !/^(the )?ups store\b|^fedex office\b/i.test(place.name)) return 'not a shop';
  if (COUNTER.test(fold(place.name))) return 'not a shop';
  if (kinds.some(k=>/^(atm|park|structure_and_geography|geographic_entities)$/.test(k))) return 'not a shop';
  if (!(place.confidence>=(place.brand?.length?.5:.6))) return 'doubtful';
  return '';
}

/** One record is part of a bigger one: "Walmart Pharmacy" in Walmart. */
export function departmentOf(place,anchor) {
  if (place===anchor) return false;
  const a=fold(anchor.brand || anchor.name),b=fold(place.name);
  if (a.length>2 && b.startsWith(a+' ') && b!==a) return DEPARTMENT.test(place.name) || b.length-a.length<26;
  return false;
}

// In dense retail blocks the same name is compared with many neighbours.
// Tokenise each folded name once, with the same bounded lifetime as fold.
function wordsOf(name) {
  let words=wordsByName.get(name);
  if (!words) {
    words=[...new Set(name.split(' '))];
    wordsByName.set(name,words);
  }
  return words;
}
const contained=(name,word)=>name.length>=word.length && (' '+name+' ').includes(' '+word+' ');

/** The same business under two records. */
export function sameBusiness(a,b) {
  const x=fold(a.name),y=fold(b.name);
  if (!x || !y) return false;
  if (x===y) return true;
  const u=a.brand?fold(a.brand):'',v=b.brand?fold(b.brand):'';
  if (a.brand && b.brand && u===v) return true;
  if (u.length>3 && contained(y,u) || v.length>3 && contained(x,v)) return true;
  if (x.length>5 && contained(y,x) || y.length>5 && contained(x,y)) return true;
  const A=wordsOf(x),B=wordsOf(y);
  let both=0;
  for (const w of A) for (const other of B) {
    if (w===other || w.length>4 && other.length>4 && (other.startsWith(w) || w.startsWith(other))) {
      both++;
      break;
    }
  }
  return both>=2 && both/Math.min(A.length,B.length)>=.66;
}

/** A word for a kind of shop, when the record gives a kind but its name cannot be used. */
export function kindWord(category) {
  const c=category ?? '';
  for (const [re,word] of [[/pizza/,'Pizza'],[/coffee/,'Coffee'],[/nail_salon/,'Nails'],[/hair|barber/,'Hair'],[/dent/,'Dental'],[/pharmacy/,'Pharmacy'],[/liquor/,'Liquor'],[/laundr|dry_clean/,'Cleaners'],
    [/grocery|supermarket/,'Grocery'],[/bank/,'Bank'],[/fuel|gas_station/,'Fuel'],[/convenience/,'Food Store'],[/restaurant|eatery/,'Restaurant'],[/gym|fitness/,'Fitness'],[/veterinar/,'Veterinary'],[/auto.*repair/,'Auto Service']]) if (re.test(c)) return word;
  return '';
}
