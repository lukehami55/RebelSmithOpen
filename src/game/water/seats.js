// Where people sit in each craft, in the hull's own space: hips, where the hands go, where the feet rest,
// and which way they face. One table for the player and for everyone else on the water.
// pose: sit | helm | row | kayak | canoe | board | astride | tiller
export const SEATS={
  runabout:{hip:[.5,.94,-.40],yaw:0,pose:'helm',hands:[[.63,1.14,.17],[.37,1.14,.17]],feet:.45},
  pontoon:{hip:[.7,1.30,-1.06],yaw:0,pose:'helm',hands:[[.83,1.42,-.73],[.57,1.42,-.73]],feet:.66},
  fishing:{hip:[.06,.97,-1.80],yaw:0,pose:'helm',hands:[[.28,1.25,-1.29],[.04,1.25,-1.29]],feet:.31},
  cruiser:{hip:[.6,2.39,.04],yaw:0,pose:'helm',hands:[[.73,2.59,.55],[.47,2.59,.55]],feet:1.9},
  jetski:{hip:[0,1.22,-.36],yaw:0,pose:'astride',hands:[[.27,1.49,.02],[-.27,1.49,.02]],feet:.6},
  rowboat:{hip:[0,.50,-.15],yaw:Math.PI,pose:'row',feet:.12,locks:[[.69,.44,-.52],[-.69,.44,-.52]]},
  kayak:{hip:[0,.18,-.2],yaw:0,pose:'kayak',feet:.1},
  canoe:{hip:[0,.45,-1.5],yaw:0,pose:'canoe',feet:.1},
  paddleboard:{hip:[0,1.0,-.15],yaw:0,pose:'board',feet:.11},
  sailboat:{hip:[.70,1.53,-2.42],yaw:-1.45,pose:'tiller',hands:[[.42,1.50,-2.50]],feet:.75},
};
export const seatOf=kind=>SEATS[kind] ?? SEATS.runabout;
