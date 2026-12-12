import {Shell} from './shell.js';
import {pod} from './parts.js';

// The cab shows the short, hands-on part of a turn. Beyond that a driver
// would feed the rim through the palms instead of crossing forearms.
export const handTurn=steer=>-.52*Math.tanh(steer*6);

// Wheel local, +z away from the driver. Loft a jacket sleeve and the back
// of a leather glove toward the knuckles, then wrap fingers around the rim.
// Mirroring one grip keeps both wrists in the same rotating batch.
export function addGrips(rim,radius) {
  const hand=new Shell(),cloth=[.027,.045,.067],cuff=[.014,.019,.023];
  const hide=[.026,.029,.034],welt=[.126,.045,.035],palm=[.012,.014,.017];
  const rows=[
    [.085,-.22,-.29,.072,.072,cloth],
    [.06,-.084,-.135,.059,.052,cloth],
    [.052,-.068,-.119,.062,.053,cloth],
    [.045,-.055,-.108,.049,.045,cuff],
    [.038,-.035,-.083,.047,.041,cuff],
    [.035,-.032,-.08,.046,.04,welt],
    [.032,-.027,-.075,.043,.038,hide],
    [.024,.002,-.041,.04,.047,hide],
    [.018,.027,-.012,.039,.05,hide],
    [.017,.034,.012,.031,.046,palm],
    [.011,.035,.024,.019,.039,palm],
    [.01,.035,.026,0,0,palm],
  ];
  hand.grid(rows.map(([x,y,z,w,h])=>Array.from({length:10},(_,i)=>{
    const a=i*Math.PI/5;
    return [x+w*Math.cos(a),y+h*Math.sin(a),z];
  })),i=>rows[i][5],{closed:true});
  hand.smooth();
  for (let i=0;i<4;i++) {
    const y=.066-i*.021;
    pod(hand,[-.009,y,.018],[.027-i*.0015,.011,.015],hide,{n:7,rows:4});
  }
  pod(hand,[-.013,.045,-.024],[.018,.032,.019],hide,{n:8,rows:5});
  pod(hand,[-.024,.065,-.012],[.014,.022,.017],welt,{n:8,rows:4});
  for (const side of [-1,1]) rim.append(hand,[side*(radius-.005),0,0],side<0);
}
