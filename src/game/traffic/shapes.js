// Every driver and every lane with all the fields any of them ever gets, from the start and in one order.
//
// Fields were added as things happened to a car (a stop, a red light, someone in the way), each in its own order, and the lanes came
// with what their street had to say: 280 cars of eighty kinds of object on fifty kinds of lane. The engine then looks every field up by
// name, some tens of thousands of times a frame. Of one kind, it knows where each lies. A field nothing was put in reads as before:
// undefined, or 0 where all who read it take nothing for 0.
const driver=()=>({id:0,lane:null,prev:null,next:null,s:0,v:0,a:0,len:0,spec:null,type:'',style:1,heavy:undefined,stopped:0,wait:0,think:0,turn:0,latT:0,latTime:1,latFrom:0,mode:'drive',hp:100,
  x:0,y:0,z:0,yaw:0,pitch:0,roll:0,vx:0,vz:0,wy:0,vy:undefined,length:0,width:0,height:0,mass:0,stuck:0,rest:0,fire:null,offX:0,offZ:0,offYaw:0,tilt:0,blocked:0,hornT:undefined,smoke:0,lag:0,trip:0,onBump:null,fleet:null,
  held:0,off:0,unposed:0,brakeTime:0,leanV:0,tiltV:0,routeN:0,swing:0,pace:1,
  due:undefined,lift0:undefined,lift1:undefined,route:undefined,routeOf:undefined,startLane:undefined,startNext:undefined,startS:undefined,startV:undefined,plan:undefined,waiting:undefined,why:undefined,wary:undefined,wet:undefined,intent:undefined,
  yields:0,barred:0,round:undefined,school:undefined,arm:undefined,home:undefined,past:undefined,passFor:0,came:undefined,town:null,open:null,brave:undefined,pass:undefined,passed:undefined,back:undefined,back0:undefined,shunned:undefined,by:undefined,force:undefined,forceAll:undefined,forceT:undefined,done:undefined,sink:undefined,sinkLane:undefined,awaySince:undefined,haste:undefined,trailer:undefined,
  scanAt:undefined,scanVersion:undefined,scannedLane:undefined,stop:undefined,served:undefined,stopsServed:undefined,boarded:undefined,empty:undefined,kept:undefined,gone:undefined,air:undefined,tumble:undefined,deserted:undefined});
const lane=()=>({id:undefined,points:undefined,speed:undefined,width:undefined,cls:undefined,next:undefined,control:undefined,stopAt:undefined,turn:undefined,level:undefined,junction:undefined,to:undefined,name:undefined,
  left:undefined,right:undefined,signal:undefined,minor:undefined,aadt:undefined,freeway:undefined,link:undefined,oneway:undefined,count:undefined,rank:undefined,edge:undefined,density:undefined,
  cum:null,length:0,limit:null,raw:null,cars:null,nextLanes:null,prevLanes:null,isLink:false,temp:undefined,entry:undefined,bridged:undefined,over:undefined,alone:false,aloneAt:undefined,hereAt:undefined,
  _at:undefined,_of:undefined,_named:undefined,_base:undefined,_seg:undefined,conflicts:undefined,box:undefined,seen:undefined,controller:undefined,phase:undefined,inner:undefined,demandKey:undefined,signalCapacity:undefined,deadEnd:undefined,
  q0:undefined,q:undefined,want:undefined,share:undefined,qCap:undefined,localUse:undefined,busStops:undefined,useAt:undefined,edgeAt:undefined,atEdge:undefined,far:undefined,shut:undefined,guest:undefined,k:undefined,lookAt:undefined,tangents:undefined,_near:undefined});

export const driverOf=o=>Object.assign(driver(),o);
export const laneOf=o=>Object.assign(lane(),o);
