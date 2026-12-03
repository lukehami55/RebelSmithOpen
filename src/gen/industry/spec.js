// Nominal US dimensions in metres: width, roof or rim height, length.
const groups={
  fleet:{
    dryVan:[2.59,4.11,16.15,'Dry van'],reefer:[2.59,4.11,16.15,'Refrigerated trailer'],
    flatbed:[2.59,1.55,16.15,'Flatbed trailer'],tanker:[2.55,3.7,16.15,'Tank trailer'],chassis:[2.48,1.35,16.15,'Container chassis'],
    container:[2.44,2.59,12.19,'Intermodal container'],doors:[2.48,2.72,.12,'Trailer doors'],
    schoolBus:[2.55,3.2,11.6,'School bus'],transitBus:[2.59,3.3,12.2,'Transit bus'],rv:[2.5,3.35,9,'Motorhome'],
    boat:[2.45,2.65,7.4,'Boat on trailer'],cargoVan:[2.03,2.75,6.1,'High-roof cargo van'],
  },
  freight:{
    boxcar:[3.16,4.65,16.8,'Boxcar'],coveredHopper:[3.15,4.65,17.7,'Covered hopper'],openHopper:[3.12,3.75,15,'Open hopper'],
    tankCar:[3.03,4.45,17.5,'Tank car'],gondola:[3.05,3.1,16,'Gondola'],wellCar:[3.05,1.45,18.3,'Intermodal flat car'],
    autorack:[3.12,5.8,26.8,'Autorack'],locomotive:[3.1,4.85,21,'Road-switcher locomotive'],truck:[2.17,1.15,2.9,'Freight car truck'],
  },
  station:{
    platform:[4,.65,12,'Side platform section'],island:[6,.65,12,'Island platform section'],ramp:[4,.65,7.8,'Platform end ramp'],
    canopy:[4.2,3.9,12,'Platform canopy'],shelter:[1.6,2.5,3.6,'Passenger shelter'],stationSign:[.18,2.4,2.5,'Station name board'],
    bench:[.64,.9,2.1,'Platform bench'],lamp:[1.2,5.4,.4,'Platform lamp'],
  },
  utility:{
    portal:[11,8,1.3,'Dead-end gantry'],busBay:[10,5.4,7,'Three-phase bus bay'],breaker:[4.8,3.2,2,'Circuit breaker bank'],
    transformer:[5.4,4.8,5.8,'Power transformer'],controlHouse:[5,3.5,9,'Relay house'],padGear:[1.6,1.5,1.25,'Pad-mounted switchgear'],
    basinDeck:[24,.45,32,'Treatment basin service deck'],clarifier:[24,1.4,24,'Clarifier and scraper bridge'],aeration:[13,1.1,28,'Aeration basin'],digester:[18,7,18,'Covered digester'],
    pipeRack:[3.6,4,12,'Overhead process pipe rack'],
  },
  works:{
    pile:[12,4,12,'Aggregate stockpile'],windrow:[10,3.3,22,'Linear stockpile'],conveyor:[1.8,5,15,'Belt conveyor'],
    bin:[5.5,1.55,7,'Concrete push-wall bin'],excavator:[3,4.2,7.5,'Tracked excavator'],loader:[2.8,3.4,7,'Wheel loader'],
    dumpTruck:[2.65,3.4,8.4,'Dump truck'],siteTrailer:[3,3.3,10,'Site office trailer'],toilet:[1.17,2.3,1.17,'Portable toilet'],
    siltFence:[.15,.85,6,'Silt fence'],lumber:[2.2,1.45,5,'Banded lumber stack'],pipes:[2.5,1.8,6,'Nested pipe stack'],
    crane:[3.4,34,39,'Tower crane'],
  },
};
export const specs=Object.fromEntries(Object.entries(groups).flatMap(([group,entries])=>
  Object.entries(entries).map(([key,[w,h,l,name]])=>[key,{key,kind:'industry.'+key,group,name,w,h,l}])));
export const paints={white:'#ecece6',grey:'#a9adb0',dark:'#4c5051',red:'#a24a3c',blue:'#467399',green:'#527b67',
  yellow:'#efad2e',tan:'#c6ae82',orange:'#d37b36',steel:'#9baba6',gravel:'#b0a899',sand:'#d5bd8f',
  salt:'#e1dfcf',soil:'#896b51',mulch:'#735443',coal:'#505050',concrete:'#b8b6a9'};
export const tone=c=>paints[c] ?? ({black:paints.dark,brown:paints.soil,teal:paints.green})[c] ?? paints.grey;
