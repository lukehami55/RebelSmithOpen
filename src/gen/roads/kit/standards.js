// Road kit standards: every adjustable dimension of every piece, with its legal range, step and source.
// A piece may only take values on these grids. Evidence chooses among them; nothing outside them can be drawn.
//
// Sources (cited by key in each entry):
//   MUTCD   FHWA Manual on Uniform Traffic Control Devices, 2009 ed. incl. Rev. 1-2 (2012) section numbering
//           (the 11th ed., 2023, keeps the same dimensions; sections were renumbered).
//   SHSM    FHWA Standard Highway Signs and Markings book, 2012 supplement, chapter "Pavement markings" (arrows).
//   AASHTO  AASHTO A Policy on Geometric Design of Highways and Streets ("Green Book"), 7th ed. 2018.
//   AASHTO-BIKE  AASHTO Guide for the Development of Bicycle Facilities, 4th ed. 2012 (shared-use paths).
//   PROWAG  US Access Board, Public Right-of-Way Accessibility Guidelines, final rule 2023 (36 CFR 1190).
//   MNDOT-SP  MnDOT Standard Plates (Plate 7100 curb & gutter designs B418..B624, Plate 7036 ped. curb ramps).
//   MNDOT-RDM MnDOT Road Design Manual, ch. 4 (cross sections) and ch. 5 (intersections, turn lanes).
//   CT-HDM  Caltrans Highway Design Manual, Topic 405 (intersection design: left-turn channelization, tapers).
//   FHWA-RA FHWA Roundabouts: An Informational Guide (NCHRP Report 672, 2nd ed. 2010).
//   ITE-SG  ITE/CNU Designing Walkable Urban Thoroughfares (2010) - urban return radii, curb extensions.
//   "measured" = a variant in common state practice whose presence is decided by evidence (stated where used).

const FT=0.3048, IN=0.0254;
export const UNITS={FT,IN};

/** p(min, max, step, def, src, note): one adjustable parameter. */
const p=(min,max,step,def,src,note='')=>({min,max,step,def,src,note});

export const PARAM={
  // ---------------------------------------------------------------- lanes and cross-section strips
  laneWidth:      p(2.7,3.9,0.05,3.6,'AASHTO 4.3 (10-12 ft lanes; 9 ft allowed on low-speed local streets); MNDOT-RDM 4-2'),
  turnLaneWidth:  p(2.7,4.2,0.05,3.6,'AASHTO 9.7.2 (auxiliary lanes 10-12 ft; up to 14 ft with curb)'),
  twltlWidth:     p(3.0,4.9,0.05,3.9,'AASHTO 9.7.2.3 (TWLTL 10-16 ft)'),
  flushMedian:    p(0.6,7.5,0.05,3.6,'AASHTO 4.11 (flush/painted median 4-16 ft); MUTCD 3B.24 (crosshatch)'),
  raisedMedian:   p(1.2,12.0,0.05,4.8,'AASHTO 4.11 (raised median >= 4 ft; >= 6 ft as pedestrian refuge, PROWAG R302.6)'),
  medianOffset:   p(0.0,1.2,0.05,0.3,'AASHTO 4.11.3 (lateral offset from lane edge to median curb 1-2 ft)'),
  centreGap:      p(0.0,0.0,0.0,0.0,'two-way undivided: centre line sits on the axis'),
  outer:          p(0.3,3.6,0.05,0.6,'lane edge to curb face: gutter pan (MNDOT-SP 7100: 18 or 24 in) plus any paved shoulder/parking (AASHTO 4.4, 4.17)'),
  gutter:         p(0.3,0.6,0.15,0.6,'MNDOT-SP 7100 B618 (18 in) / B624 (24 in) gutter pan'),
  curbTop:        p(0.15,0.2,0.05,0.15,'MNDOT-SP 7100 (6-8 in curb top)'),
  curbHeight:     p(0.10,0.20,0.01,0.15,'MNDOT-SP 7100 B6xx = 6 in curb height; D4xx mountable 4 in'),
  boulevard:      p(0.0,9.0,0.15,1.8,'AASHTO 4.17 (buffer/planting strip 2-6 ft typical, wider on arterials); ITE-SG 8'),
  sidewalk:       p(1.5,3.6,0.15,1.8,'PROWAG R302.3 (>= 4 ft clear, 5 ft passing); AASHTO 4.17.1 (5 ft min); trails 8-12 ft AASHTO-BIKE 5.2'),
  shoulder:       p(0.0,3.6,0.15,1.2,'AASHTO 4.4 (rural shoulders 2-12 ft)'),

  // ---------------------------------------------------------------- longitudinal paint (MUTCD 3A.06, 3B)
  lineWidth:      p(0.10,0.15,0.025,0.10,'MUTCD 3A.06 (normal line 4-6 in)'),
  bulbRadius:     p(9.1,18.3,0.3,12.2,'AASHTO GDHS 5.2.2 / exhibit 5-? (cul-de-sac turnaround: outside radius 30 ft min passenger, 40-50 ft typical, 60 ft trucks)'),
  bulbFillet:     p(4.5,9.1,0.3,6.0,'AASHTO 9.5 (kerb return between the street and the bulb, 15-30 ft)'),
  dotLen:         p(0.61,0.91,0.15,0.61,'MUTCD 3B.08 / 3A.06 (dotted line: 2-3 ft segments)'),
  dotGap:         p(0.61,2.74,0.15,1.83,'MUTCD 3A.06 (dotted line gaps 2-9 ft; extension through intersections 2 ft dot / 6 ft gap)'),
  wideLine:       p(0.20,0.30,0.05,0.20,'MUTCD 3A.06 (wide line >= 2x normal); MUTCD 3B.04 (turn-lane lines)'),
  doubleGap:      p(0.08,0.20,0.02,0.10,'MUTCD 3A.06 (double line: two lines separated by a discernible space; 4 in typical)'),
  dashLength:     p(3.05,3.05,0,3.05,'MUTCD 3A.06 (broken line: 10 ft segments)'),
  dashCycle:      {set:[12.19,15.24],def:12.19,src:'MUTCD 3A.06 (10 ft line / 30 ft gap); 10/40 ft is a state variant (measured)'},
  dotLength:      p(0.61,0.91,0.3,0.91,'MUTCD 3A.06 (dotted line 2-3 ft segments, 2-9 ft gaps)'),
  dotCycle:       p(2.44,3.66,0.61,3.66,'MUTCD 3A.06, 3B.04 (lane-drop / extension dotted lines: 3 ft dot 9 ft gap)'),
  hatchSpacing:   p(3.0,9.0,0.5,6.0,'MUTCD 3B.24 (diagonal crosshatch; spacing by agency practice, 10-30 ft)'),
  hatchWidth:     p(0.15,0.30,0.05,0.30,'MUTCD 3B.24, 3A.06 (12-24 in crosshatch lines)'),
  hatchAngle:     p(30,60,15,45,'MUTCD 3B.24 (diagonal at 45 deg typical)','degrees'),

  // ---------------------------------------------------------------- transverse paint (MUTCD 3B.16, 3B.18, 3B.20)
  stopBarWidth:   p(0.30,0.61,0.05,0.45,'MUTCD 3B.16 (stop line 12-24 in)'),
  stopBarSetback: p(1.22,9.14,0.15,1.22,'MUTCD 3B.16 (>= 4 ft before the crosswalk; without crosswalk 4-30 ft from the intersected travelled way)'),
  crosswalkWidth: p(1.83,4.88,0.15,3.05,'MUTCD 3B.18 (>= 6 ft; 10 ft typical)'),
  xwalkLine:      p(0.15,0.61,0.05,0.30,'MUTCD 3B.18 (transverse lines 6-24 in)'),
  xwalkBar:       p(0.30,0.61,0.05,0.61,'MUTCD 3B.18 (longitudinal bars 12-24 in wide)'),
  xwalkBarGap:    p(0.30,1.52,0.05,0.61,'MUTCD 3B.18 (bars spaced 12-60 in, clear of wheel paths)'),
  arrowLength:    p(2.44,7.32,0.3,2.44,'SHSM ch. 4 (lane-use arrows: 8 ft urban size, 24 ft high-speed)'),
  arrowSetback:   p(3.0,30.0,0.5,6.0,'MUTCD 3B.20 (arrow near the stop line; additional arrow at the start of the storage)'),

  // ---------------------------------------------------------------- tapers and auxiliary lanes
  bayTaper:       p(9.0,60.0,1.5,30.0,'AASHTO 9.7.3 (deceleration taper 8:1 at <= 30 mph to 15:1 at 50 mph); CT-HDM 405.2(2) (bay taper 60-120 ft)'),
  approachTaper:  p(15.0,120.0,1.5,45.0,'CT-HDM 405.2(2)(c) approach taper; MUTCD 3B.09 shifting taper L/2'),
  storage:        p(9.0,180.0,1.5,45.0,'AASHTO 9.7.3 (storage >= 2 vehicles = 50 ft at unsignalised; by queue at signals)'),
  medianNoseR:    p(0.3,3.0,0.05,0.6,'AASHTO 9.8 (median nose radius 2 ft typical, semicircular for narrow medians)'),
  medianNoseSetback:p(0.6,15.0,0.5,1.2,'AASHTO 9.8.4 / MNDOT-RDM 5-3 (nose 4-6 ft behind the crosswalk or the cross-street edge; set back further, with the separator continued as paint, to clear opposing left-turn paths)'),
  medianOpening:  p(12.0,40.0,0.5,18.0,'AASHTO 9.10 (median opening >= cross-street width + 8 ft)'),

  // ---------------------------------------------------------------- junction geometry
  returnRadius:   p(3.0,30.0,0.5,7.5,'AASHTO 9.5 (urban corners: 15-25 ft local, 25-40 ft arterial, larger for trucks); ITE-SG 10'),
  islandOffset:   p(0.6,1.2,0.15,0.6,'AASHTO 9.6.2 (island curb offset 2 ft from the travelled way)'),
  islandMinArea:  p(4.6,50,0.1,9.3,'AASHTO 9.6.3 (corner island >= 50 sq ft urban, 75 sq ft desirable)'),
  islandNoseR:    p(0.6,1.5,0.15,0.6,'AASHTO 9.6.3 (island nose radii 2-5 ft)'),
  slipWidth:      p(4.3,6.1,0.1,4.9,'AASHTO 9.6.3 table 9-17 (free-flow turning roadway 14-20 ft)'),
  slipRadius:     p(15.0,45.0,0.5,15.0,'AASHTO 9.6 / table 9-15 (turning roadway inner-edge radius for channelised right turns: 15 m (50 ft) standard minimum with a corner island; 45 m shallow long-radius variant; K1 round 4 audit: 6-12 m left no refuge)'),
  slipIslandLen:  p(8.0,35.0,0.5,15.0,'AASHTO 9.6.3 (corner island side 12 ft min urban; audit family 3 island length 8-35 m)'),
  accelLength:    p(0.0,60.96,15.24,0.0,'AASHTO 10.9.5 / 9.6 (parallel acceleration lane after a channelised turn; 0 = yield entry)'),
  rampWidth:      p(1.22,3.05,0.15,1.52,'PROWAG R304.5 (curb ramp >= 4 ft); MNDOT-SP 7036'),
  rampLength:     p(1.5,4.5,0.15,1.8,'PROWAG R304.2 (running slope <= 8.3 %, 15 ft max length)'),
  warningDepth:   p(0.61,0.61,0,0.61,'PROWAG R305.1 (detectable warning 24 in deep, full ramp width)'),
  roundaboutICD:  p(27,55,1,36,'FHWA-RA 6.2 (single-lane inscribed circle 90-180 ft)'),
  roundaboutLane: p(4.3,6.1,0.1,5.2,'FHWA-RA 6.3 (circulatory roadway 1.0-1.2 x entry width)'),
  apron:          p(1.0,4.6,0.1,3.0,'FHWA-RA 6.8 (truck apron 3-15 ft)'),
  culdesacR:      p(9.0,15.0,0.5,12.0,'AASHTO 5.2.6 (turnaround radius 30-50 ft to the curb)'),
};

/** Snap a value to a parameter's legal grid. */
export function snap(name,v) {
  const P=PARAM[name];
  if (P.set) return P.set.reduce((b,x)=>Math.abs(x-v)<Math.abs(b-v)?x:b,P.set[0]);
  const c=Math.min(P.max,Math.max(P.min,v));
  return P.step>0?Math.round((c-P.min)/P.step)*P.step+P.min:c;
}
export const legal=(name,v)=>{const P=PARAM[name];return P.set?P.set.includes(v):v>=P.min-1e-9 && v<=P.max+1e-9;};

// ---------------------------------------------------------------- speed and class defaults
/** Design speed (mph) by OSM class when no maxspeed tag (urban, AASHTO 7th Table 2-? functional class ranges). */
export const CLASS={
  motorway:   {mph:65,rank:9,return:15,lanes:2,laneW:3.6,median:'raised',outer:3.0,curb:false},
  trunk:      {mph:55,rank:8,return:15,lanes:2,laneW:3.6,median:'raised',outer:1.8,curb:true},
  primary:    {mph:45,rank:7,return:12,lanes:2,laneW:3.6,median:'twltl',outer:0.6,curb:true},
  secondary:  {mph:45,rank:6,return:10.5,lanes:2,laneW:3.6,median:'twltl',outer:0.6,curb:true},
  tertiary:   {mph:35,rank:5,return:9,lanes:1,laneW:3.6,median:'cl',outer:0.6,curb:true},
  unclassified:{mph:30,rank:3,return:7.5,lanes:1,laneW:3.3,median:'cl',outer:0.6,curb:true},
  residential:{mph:20,rank:2,return:6,lanes:1,laneW:3.3,median:'none',outer:0.6,curb:true},
  living_street:{mph:15,rank:1,return:4.5,lanes:1,laneW:3.0,median:'none',outer:0.6,curb:true},
  service:    {mph:15,rank:1,return:4.5,lanes:1,laneW:3.0,median:'none',outer:0.3,curb:false},
};
export const classOf=c=>CLASS[String(c||'').replace('_link','')]||CLASS.residential;

/** Lane-drop / merge taper length (MUTCD 3B.09, Table 6C-3): L = W S^2/60 for S <= 40 mph, L = W S for S >= 45 mph (ft). */
export function mergeTaper(wM,mph) {const W=wM/FT;return (mph<=40?W*mph*mph/60:W*mph)*FT;}
/** Shifting taper L/2 (MUTCD 6C.08 / 3B.09). */
export const shiftTaper=(wM,mph)=>mergeTaper(wM,mph)/2;
/** Bay taper: 8:1 at <= 30 mph rising to 15:1 at 50 mph (AASHTO 9.7.3), snapped to the legal grid. */
export function bayTaper(wM,mph) {const r=mph<=30?8:mph>=50?15:8+(mph-30)*7/20;return snap('bayTaper',wM*r);}
/** Approach-marking taper for a median/obstruction (MUTCD 3B.10): L = W S^2/60 (<= 40 mph) or W S (>= 45), but not
 *  less than 100 ft in urban areas (state practice: 50 ft minimum used here for short urban medians). */
export const approachTaper=(wM,mph)=>Math.max(15.24,mergeTaper(wM,mph));
/** Minimum curve radius (AASHTO 3.3.3, Eq. 3-8 metric): R = V^2 / (127 (e + f)), low-speed urban e = 0.04. */
export function minRadius(mph) {
  const V=mph*1.609,f=mph<=20?0.35:mph<=25?0.30:mph<=35?0.22:mph<=45?0.17:0.13;
  return V*V/(127*(0.04+f));
}
/** Spiral length bounds (AASHTO 3.3.8, Eqs. 3-27/3-28 metric): sqrt(24 p R) with p in [0.20, 1.0] m. Urban low-speed
 *  streets may omit spirals (length 0, G1 tangent-arc), AASHTO 3.3.8.2. */
export const spiralBounds=R=>[Math.sqrt(24*0.2*R),Math.sqrt(24*1.0*R)];

/** Corner return radius by the larger and smaller class at the corner (AASHTO 9.5, ITE-SG 10). */
export function returnRadius(clsA,clsB) {
  const a=classOf(clsA).return,b=classOf(clsB).return;
  return snap('returnRadius',Math.min(a,b)+(Math.max(a,b)-Math.min(a,b))*0.35);
}

export const COLOUR={white:100,yellow:101};
export const CODE={ground:1,lot:10,drive:11,walk:14,street:20,gutter:21,curb:22,island:30,streetscape:31,white:100,yellow:101};
