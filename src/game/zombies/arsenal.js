export const GUNS=[
  {name:'Spark',cost:0,damage:1,interval:.115,magazine:24,reserve:144,color:0x8dff39,description:'Rapid pulse'},
  {name:'Arc',cost:650,damage:2,interval:.21,magazine:16,reserve:96,color:0x32cdff,description:'Chains to two more'},
  {name:'Nova',cost:1400,damage:5,interval:.54,magazine:8,reserve:56,color:0xff5928,description:'Area burst'},
];

export function survivor() {
  return {hp:100,max:100,armor:0,points:0,kills:0,rest:0,revive:0,shield:0,gun:0,levels:[1,0,0],refills:0,
    perks:0,tuning:0,latched:false,charge:0};
}
export function offers(p) {
  const level=p.levels[p.gun];
  return [
    ...GUNS.map((g,i)=>({name:g.name,detail:g.description,price:p.gun===i?'In hand':p.levels[i]?'Equip':g.cost})),
    {name:'Overcharge',detail:GUNS[p.gun].name+' · +1× base damage',price:level<4?level*500:'Max'},
    {name:'Second heart',detail:'+50 max health',price:p.max<150?900:'Owned'},
    {name:'Resupply',detail:'All guns',price:200},
  ];
}
export function buy(p,item) {
  if (!p.hp || !Number.isInteger(item) || item<0 || item>5) return false;
  const offer=offers(p)[item];
  const price=offer.price==='Equip'?0:offer.price;
  if (typeof price!=='number' || p.points<price) return false;
  p.points-=price;
  if (item<3) {p.gun=item;p.levels[item] ||= 1;}
  if (item===3) p.levels[p.gun]++;
  if (item===4) {p.max+=50;p.hp+=50;}
  if (item===5) p.refills++;
  return true;
}
