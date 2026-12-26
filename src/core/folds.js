// How the layers of the country's rock lie. The geologic map used here (core/bedrock.js) names kinds, not the way they were pushed about,
// so the great folded belts are outlined by hand from what every geology text shows of them: their run, and how far their layers stand up.
// Outside them layers lie as they were laid down, almost level. Within a belt the tilt changes from fold to fold, in squares of some four
// kilometres fixed on the Earth.
//   run: degrees from north the belt's folds run along, tilt: degrees, least and most, of its layers; outline: longitude, latitude
const BELTS=[
  {name:'Appalachian folds',run:36,tilt:[12,46],outline:[[-88,32.6],[-85.4,35.4],[-82.4,37.4],[-80.4,38.6],[-78.6,40.4],[-76.4,41.4],[-73.6,41.9],[-73.9,40.6],[-77.4,37.6],[-81.4,34],[-85.6,32.2]]},
  {name:'New England',run:18,tilt:[18,64],outline:[[-73.6,40.9],[-73.5,45.1],[-70,47.5],[-66.8,47.3],[-66.8,44.2],[-69.8,41]]},
  {name:'Ouachitas',run:96,tilt:[18,62],outline:[[-96.4,33.8],[-96.4,35.1],[-92,35.2],[-91.9,34.2]]},
  {name:'Rocky Mountains',run:156,tilt:[8,46],outline:[[-117.2,49.1],[-112.4,49.1],[-108.6,46],[-105.9,44.6],[-104.8,41],[-104.8,37],[-106.4,35],[-107,37.4],[-107.4,40],[-111.2,41],[-111.4,44],[-114.4,45.4]]},
  {name:'Basin and Range',run:12,tilt:[10,44],outline:[[-120,42.1],[-111.9,42.1],[-112.2,37.4],[-113.6,36.6],[-113.4,35],[-109.2,32.8],[-109,31.2],[-114.9,32.4],[-117.4,35.2],[-118.4,37.8]]},
  {name:'Pacific ranges',run:148,tilt:[16,68],outline:[[-124.9,48.5],[-120.4,49.1],[-120.6,45.8],[-122.6,45.4],[-122,42],[-120.2,39.4],[-118.2,36],[-116,34.2],[-116,32.4],[-117.4,32.4],[-121,34.2],[-124.8,40]]},
];
const inside=(x,y,ring)=>{let on=false;for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const [a,b]=ring[i],[c,d]=ring[j];if (b>y!==d>y && x<(c-a)*(y-b)/(d-b)+a) on=!on;}return on;};
/** The belt a place lies in: {name, run, tilt} | null. */
export const beltAt=(lat,lon)=>BELTS.find(b=>inside(lon,lat,b.outline)) ?? null;
