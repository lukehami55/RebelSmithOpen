// Which kinds of light vehicle a place has more or fewer of than the country at large: by its state and by how built up it is. Pure.

// Sport utilities and crossovers, pickups, vans, each against the nation's share; cars stay at one. From the states' own registrations (Federal Highway
// Administration, Highway Statistics, tables MV-1 of 2022 and MV-9 of 2019; public domain). States count crossovers as cars or as trucks each in its own way,
// so those differ less here (to the power .67, and .92 for pickups): what the travel survey's households in the same states bear out.
const STATE={
  AK:[1.06,1.54,1.00],AL:[.89,1.27,.75],AR:[.92,1.54,.74],AZ:[.94,1.07,.98],CA:[.92,.80,.95],CO:[1.14,1.06,.77],CT:[1.10,.60,.91],
  DC:[.98,.24,.97],DE:[1.04,.80,1.08],FL:[1.00,.82,1.01],GA:[.95,1.06,.92],HI:[.93,1.09,1.20],IA:[.96,1.32,1.22],ID:[.96,1.49,.84],
  IL:[1.07,.72,1.30],IN:[1.00,1.08,1.26],KS:[.92,1.31,1.03],KY:[.93,1.22,.97],LA:[.91,1.43,.62],MA:[1.14,.63,.95],MD:[1.01,.69,1.17],
  ME:[1.04,1.24,.84],MI:[1.11,.98,1.19],MN:[1.06,1.04,1.23],MO:[.94,1.19,1.21],MS:[.85,1.39,.67],MT:[.92,1.69,.78],NC:[.97,1.04,.98],
  ND:[.98,1.67,.86],NE:[.97,1.30,1.03],NH:[1.08,1.00,.94],NJ:[1.12,.50,1.17],NM:[.91,1.42,.70],NV:[.99,.96,.77],NY:[1.15,.61,1.19],
  OH:[1.00,.88,1.20],OK:[.95,1.29,1.06],OR:[.98,1.14,1.03],PA:[1.07,.84,1.11],RI:[1.06,.65,.88],SC:[.96,1.08,.90],SD:[.97,1.52,1.02],
  TN:[.96,1.18,.92],TX:[.98,1.25,.71],UT:[.97,1.10,1.02],VA:[1.00,.89,1.07],VT:[1.10,1.15,.72],WA:[.98,1.02,1.00],WI:[1.04,1.02,1.30],
  WV:[1.01,1.34,.74],WY:[.98,1.80,.63],
};
// Cars, sport utilities, pickups, vans on the road in the country, in suburbs and small towns, in cities and in the middle of them, against the nation:
// miles driven by household vehicles (National Household Travel Survey 2022, public use file, by the kind of neighbourhood).
const PLACE=[[.77,.98,1.78,.83],[.99,1.08,.82,1.07],[1.19,.9,.67,.97],[1.3,.83,.5,.9]],EVEN=[1,1,1,1];

const kept=new Map();
/** [cars, sport utilities, pickups, vans] of a state against the nation. */
export function stateMix(state) {
  let m=kept.get(state);
  if (!m) kept.set(state,m=STATE[state]?[1,...STATE[state]]:EVEN);
  return m;
}
/** The same by setting (demand.js settingOf); a freeway past a town carries the whole region. */
export const placeMix=(setting,free=false)=>free && setting?EVEN:PLACE[setting];
