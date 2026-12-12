// A small enclosed patch on vacant mineral ground. Require four dark
// returns, bright material inside and a bare, quiet surround. A photograph
// alone says nothing reliable about height or occupancy, so fit a pad only.
// Rectilinear sites within about a metre of the grid axes are all we take.
export function enclosedPads({data,cols,rows,bounds:[w,n]},px,never) {
  const dark=new Uint8Array(data.length),light=new Uint8Array(data.length),earth=new Uint8Array(data.length);
  for (let i=0;i<data.length;i++) {
    if (data[i] || !px.known[i] || !(px.v[i]<.16)) continue;
    const r=px.r[i],g=px.g[i],b=px.b[i],l=.3*r+.59*g+.11*b;
    if (l<106) dark[i]=1;
    else if (l>182 && Math.max(r,g,b)-Math.min(r,g,b)<42) light[i]=1;
    else if (l>114 && l<190 && r-g>3 && r-b>14) earth[i]=1;
  }
  if (!light.includes(1)) return [];
  const pads=[];
  for (let z=3;z<rows-10;z++) for (let x=3;x<cols-10;x++) {
    const p=z*cols+x;
    if (!dark[p] || dark[p-1] || !earth[p-2]) continue;
    let width=1;
    while (width<=18 && dark[p+width]) width++;
    if (width<7 || width>18 || x+width+3>=cols) continue;
    let left=0,right=0,bright=0;
    for (let h=1;h<=16 && z+h+3<rows;h++) {
      const q=p+cols*h;
      left+=dark[q] || dark[q+1];
      right+=dark[q+width-1] || dark[q+width];
      if (h-left>2 || h-right>2) break;
      let bottom=0;
      for (let j=1;j<width-1;j++) {bottom+=dark[q+j];bright+=light[q+j];}
      if (h<6 || bottom<.65*(width-2) || bright<Math.max(8,width*h*.08)) continue;
      let bare=0,blocked=false;
      for (let j=-2;j<=h+2;j++) for (let k=-2;k<width+2;k++) {
        const i=p+j*cols+k;
        if (j<0 || j>h || k<0 || k>=width) bare+=earth[i];
        else if (data[i] || never && never.data[Math.floor((z+j)/never.step)*never.cols+Math.floor((x+k)/never.step)]) blocked=true;
      }
      if (!blocked && bare>2.1*(width+h+5)) pads.push([w+x,n+z,w+x+width,n+z+h+1]);
      break;
    }
  }
  return pads;
}
