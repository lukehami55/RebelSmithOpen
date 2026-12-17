// A card carries complete stems, their branching leaves, and clear air between
// them. Coordinates are in a 256 px drawing frame independent of atlas size.
const foliage={
  corn:['#3f6a34','#5c8244','#7d9c52'],sorghum:['#607e43','#77944e','#91a961'],
  soybean:['#436739','#658743','#85a453'],cotton:['#516b3d','#748546','#92a061'],
  vegetable:['#487654','#70a072','#a2bd82'],vineyard:['#566b35','#74883e','#91a154'],
  grain:['#928e4b','#b5ab68','#cec17c'],hay:['#948251','#bba26a','#d7be82'],
};
function paint(kind,{a,n,size,random}) {
  a.scale(size/256,size/256);n.scale(size/256,size/256);
  const colors=foliage[kind],colour=()=>colors[Math.floor(random()*colors.length)];
  function stroke(x,y,cx,cy,tx,ty,w,c) {
    a.beginPath();a.moveTo(x,y);a.quadraticCurveTo(cx,cy,tx,ty);a.strokeStyle=c;a.lineWidth=w;a.stroke();
  }
  function leaf(x,y,dx,dy,w,color,arch=0) {
    const l=Math.hypot(dx,dy)||1,nx=-dy/l*w,ny=dx/l*w;
    const cx=x+dx*.52,cy=y+dy*.52-arch;
    a.beginPath();a.moveTo(x,y);a.quadraticCurveTo(cx+nx,cy+ny,x+dx,y+dy);
    a.quadraticCurveTo(cx-nx,cy-ny,x,y);
    const shade=a.createLinearGradient(x,y,x+dx,y+dy);
    shade.addColorStop(0,colors[0]);shade.addColorStop(.48,color);shade.addColorStop(.82,color);shade.addColorStop(1,colors[2]);
    a.fillStyle=shade;a.fill();
    stroke(x,y,cx,cy,x+dx*.93,y+dy*.93,Math.max(.55,w*.068),'#94a067');
  }
  function oval(x,y,w,h,angle,c) {
    a.beginPath();a.ellipse(x,y,w,h,angle,0,Math.PI*2);a.fillStyle=c;a.fill();
  }
  if (kind==='corn'||kind==='sorghum') {
    for (const base of [128]) {
      const top=26+random()*12,tip=base+random()*12-6;
      stroke(base,259,base-2,130,tip,top,2.6,'#5d7a45');
      for(let i=0;i<8;i++) {
        const y=227-i*23,dir=(i%2?1:-1),len=(1-i*.065)*(82+random()*42);
        leaf(base+(tip-base)*(256-y)/256,y,dir*len,-9+random()*26,3.8+random()*2.6,colour(),21+random()*19);
      }
      if(kind==='sorghum') {
        for(let k=0;k<64;k++){const t=random(),w=Math.sin(Math.PI*t)**.7*9;oval(tip+(random()-.5)*w*2,top+23*t,2.3,2.8,0,k%3?'#8c5434':'#a26b3e');}
      } else {
        stroke(tip,top+16,tip-1,top+2,tip+1,top-12,1.1,'#8f8a58');
        for(let k=0;k<9;k++){
          const side=k%2?1:-1,y=top+10-k*1.1,reach=side*(3+random()*7);
          stroke(tip,y,tip+reach*.7,y-3,tip+reach,y-5-random()*8,.8,'#97905f');
        }
      }
    }
  } else if(kind==='grain'||kind==='hay') {
    const hay=kind==='hay';
    for(let i=0;i<(hay?175:70);i++) {
      const x=random()*272-8,tx=x+(random()-.5)*(hay?120:33),ty=hay?30+random()*207+Math.abs(tx-128)*.25:7+random()*62;
      const y=hay?ty+24+random()*50:258,col=colour();
      stroke(x,y,x+(tx-x)*.4,ty+(y-ty)*.48,tx,ty,hay?2.6:1.9,col);
      if (!hay) {
        leaf(x+(tx-x)*.5,155,random()*38-19,-39,2.1,col);
        for(let j=0;j<6;j++) for(const s of [-1,1]) {
          leaf(tx,ty+17-j*3.4,s*3.7,-5,1.8,'#cfbd7a');
          stroke(tx+s*3,ty+12-j*3,tx+s*4,ty+7-j*3,tx+s*4.5,ty+3-j*3,.8,col);
        }
      }
    }
  } else {
    const vine=kind==='vineyard',veg=kind==='vegetable';
    for(let i=0;i<(veg?12:22);i++) {
      const base=random()*250,x=base+random()*30-15,y=16+random()*90+(veg?Math.abs(x-127)*.22:0);
      stroke(base,258,base-15,180,x,y,3,vine?'#776344':colors[0]);
      for(let k=0;k<7;k++){
        const t=k/7,bx=x+(base-x)*t,by=y+(242-y)*t,s=k%2?1:-1;
        const w=veg?18:vine?11:10,dx=s*(12+random()*24);
        leaf(bx,by,dx,-12-random()*20,w,colour(),veg?13:2);
        if(kind==='soybean') leaf(bx+dx*.45,by-9,dx*.72,3,w*.82,colour());
        if(kind==='cotton'&&random()<.16) for(const off of [-3,0,3])oval(bx+dx*.55+off,by-10-Math.abs(off),3.7,4.5,off*.24,'#e7e3ca');
      }
    }
  }
  n.drawImage(a.canvas,0,0,256,256);n.globalCompositeOperation='source-in';n.fillStyle='rgb(133,147,161)';n.fillRect(0,0,256,256);
}
export const cropPainters=Object.fromEntries(Object.keys(foliage).map(k=>['crop_'+k,p=>paint(k,p)]));

for(const kind of Object.keys(foliage))cropPainters['cropMass_'+kind]=p=>{
  // Viewed down into several stems, the canopy closes in the middle of the
  // row. Keep ragged lateral margins and small holes even in the dark core.
  const {a,n,size,random}=p,colors=foliage[kind];
  a.scale(size/256,size/256);
  for(let k=0;k<(kind==='vineyard'?850:420);k++){
    const x=random()*280-12,y=13+random()*230;
    const sparse=Math.abs(y-128)/128;
    if(random()<sparse**5*.9)continue;
    const length=(kind==='corn'||kind==='sorghum'?18:kind==='hay'?23:9)*(1+random());
    a.beginPath();a.ellipse(x,y,length,(kind==='grain'||kind==='hay'?1.2:3.8)*(1+random()),random()*Math.PI,0,Math.PI*2);
    a.fillStyle=colors[k%3];a.fill();
  }
  n.drawImage(a.canvas,0,0,size,size);n.globalCompositeOperation='source-in';n.fillStyle='rgb(128,141,158)';n.fillRect(0,0,size,size);
};
cropPainters.cropLeaf=p=>{
  const {a,n,size}=p;
  for(const [ctx,base,light] of [[a,'#557b39','#8a9b4c'],[n,'rgb(117,128,175)','rgb(140,129,170)']]){
    ctx.scale(size/256,size/256);
    for(let s=0;s<2;s++){
      const x=s?1:-1;ctx.beginPath();ctx.moveTo(125,255);ctx.quadraticCurveTo(127+x*108,140,149,4);ctx.quadraticCurveTo(132,124,125,255);
      const blade=ctx.createLinearGradient(115,246,148,9);
      blade.addColorStop(0,base);blade.addColorStop(.43,s?light:base);
      blade.addColorStop(.73,s?base:light);blade.addColorStop(1,light);
      ctx.fillStyle=blade;ctx.fill();
      if(ctx===a){
        for(let j=0;j<6;j++){
          ctx.beginPath();ctx.moveTo(125,255);ctx.quadraticCurveTo(127+x*(13+j*12),141,149,4);
          ctx.strokeStyle='rgba(101,126,70,.45)';ctx.lineWidth=1.1;ctx.stroke();
        }
      }
    }
  }
};
