// Lettering atlas layout shared by the worker (text layout) and materials.js (drawing).
export const GLYPHS="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&'-.+/#!abcdefghijklmnopqrstuvwxyz,:@";
export const ATLAS={columns:9,rows:9,cell:96};
// Advance of Arial Bold in em.
const ADV={A:.72,B:.72,C:.72,D:.72,E:.67,F:.61,G:.78,H:.72,I:.28,J:.56,K:.72,L:.61,M:.83,N:.72,O:.78,P:.67,Q:.78,R:.72,S:.67,T:.61,
  U:.72,V:.67,W:.94,X:.67,Y:.67,Z:.61,'&':.72,"'":.24,'-':.33,'.':.28,'+':.58,'/':.28,'#':.56,'!':.33,
  a:.56,b:.61,c:.56,d:.61,e:.56,f:.33,g:.61,h:.61,i:.28,j:.28,k:.56,l:.28,m:.89,n:.61,o:.61,p:.61,q:.61,r:.39,s:.56,t:.33,u:.61,v:.56,w:.78,x:.56,y:.56,z:.5,
  ',':.28,':':.33,'@':.98};
const advance=c=>c===' '?.28:ADV[c] ?? .56;

/** Glyph quads of one line, in units of the cap height. -> {width, quads:[{x0,x1,y0,y1,u0,v0,u1,v1}]} */
export function layoutText(text,tracking=.06) {
  const em=1/.72,cell=em/.8,quads=[];
  let x=0;
  for (const ch of String(text)) {
    const a=advance(ch)*em,i=GLYPHS.indexOf(ch);
    if (i>=0) {
      const col=i%ATLAS.columns,row=Math.floor(i/ATLAS.columns),mid=x+a/2;
      quads.push({x0:mid-cell/2,x1:mid+cell/2,y0:-.18*cell,y1:.82*cell,
        u0:col/ATLAS.columns,u1:(col+1)/ATLAS.columns,v0:1-(row+1)/ATLAS.rows,v1:1-row/ATLAS.rows});
    }
    x+=a+tracking*em;
  }
  return {width:Math.max(0,x-tracking*em),quads};
}
