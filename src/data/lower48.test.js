import test from 'node:test';
import assert from 'node:assert/strict';
import {withinLower48,withinUsCoverage} from './geography.js';

const covered=[
  ['Point Roberts',48.985,-123.066],['Blaine',48.994,-122.747],['Friday Harbor',48.535,-123.017],
  ['Eastsound',48.696,-122.905],['Seattle',47.606,-122.332],['Port Angeles',48.118,-123.43],
  ['Sumas',49,-122.265],['Oroville WA',48.94,-119.435],['Bonners Ferry',48.69,-116.317],
  ['Sweet Grass',48.996,-111.96],['Portal ND',48.996,-102.55],['Pembina',48.966,-97.243],
  ['Northwest Angle',49.345,-95.06],['International Falls',48.602,-93.411],['Grand Marais',47.75,-90.334],
  ['Duluth',46.787,-92.1],['Sault Ste Marie MI',46.497,-84.345],['Port Huron',42.971,-82.425],
  ['Detroit',42.3314,-83.0458],['Buffalo',42.886,-78.878],['Niagara Falls NY',43.096,-79.037],
  ['Ogdensburg',44.695,-75.486],['Champlain',44.986,-73.446],['Derby Line',45.005,-72.098],
  ['Fort Kent',47.258,-68.59],['Calais',45.188,-67.278],['Eastport',44.906,-66.99],
  ['Bar Harbor',44.387,-68.204],['Portland ME',43.659,-70.257],['Boston',42.36,-71.06],
  ['Nantucket',41.283,-70.1],['Montauk',41.035,-71.954],['Manhattan',40.76,-73.98],
  ['Atlantic City',39.364,-74.423],['Washington DC',38.897,-77.036],['Virginia Beach',36.85,-75.978],
  ['Nags Head',35.957,-75.625],['Cape Hatteras',35.25,-75.529],['Ocracoke',35.114,-75.981],
  ['Charleston',32.776,-79.93],['Miami Beach',25.79,-80.14],['Key Largo',25.086,-80.447],
  ['Marathon',24.727,-81.09],['Key West',24.555,-81.78],['Pensacola',30.42,-87.217],
  ['New Orleans',29.95,-90.07],['Galveston',29.301,-94.797],['South Padre Island',26.11,-97.17],
  ['Brownsville',25.902,-97.497],['Laredo',27.507,-99.508],['El Paso',31.759,-106.486],
  ['Nogales AZ',31.34,-110.935],['Yuma',32.69,-114.627],['Calexico',32.678,-115.498],
  ['San Ysidro',32.544,-117.043],['San Diego',32.716,-117.161],['Avalon CA',33.343,-118.328],
  ['San Francisco',37.775,-122.419],['Astoria',46.187,-123.831],['Denver',39.739,-104.99],
  ['Chicago',41.88,-87.63],['Kansas City',39.099,-94.579],
];
const excluded=[
  ['Vancouver BC',49.283,-123.12],['Victoria BC',48.428,-123.365],['Surrey',49.19,-122.85],
  ['Winnipeg',49.895,-97.14],['Thunder Bay',48.38,-89.25],['Windsor',42.3149,-83.0364],
  ['Windsor waterfront',42.318,-83.039],['Toronto',43.653,-79.383],['Ottawa',45.42,-75.69],['Montreal',45.502,-73.567],['Quebec',46.81,-71.21],
  ['Tijuana',32.515,-117.038],['Mexicali',32.625,-115.45],['Ciudad Juarez',31.738,-106.485],
  ['Monterrey',25.687,-100.316],['Nassau',25.044,-77.35],['Freeport Bahamas',26.53,-78.7],
  ['Gulf',26,-90],['Lake Superior',47.9,-87.6],['Lake Michigan',44,-87],['Lake Erie',42.2,-81.3],
  ['Pacific',38,-125],['Atlantic',31,-73],['Anchorage',61.218,-149.9],['Honolulu',21.31,-157.86],
  ['San Juan PR',18.465,-66.105],
];

for (const [expected,places] of [[true,covered],[false,excluded]]) {
  for (const [name,lat,lon] of places) test(`lower 48: ${name}`,()=>assert.equal(withinLower48(lat,lon),expected));
}
test('legacy callers use the same boundary and reject invalid coordinates',()=>{
  assert.equal(withinUsCoverage,withinLower48);
  for (const bad of [NaN,Infinity,null,undefined,'42']) {
    assert.equal(withinLower48(bad,-90),false);
    assert.equal(withinLower48(42,bad),false);
  }
});
