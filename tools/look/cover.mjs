// What fills the picture: for the look tools. Runs in the page.
/**
 * Draws the scene small, then again with one thing after another left out, down the tree wherever leaving it out changes more than
 * `share` of the picture. -> [{name, share, ...what it is}], the greatest first. For when something stands before the camera and nobody knows what.
 */
export function cover({scene,camera,renderer},{share=.12,wide=48,high=27,most=260}={}) {
  let Target=null;scene.traverse(o=>{Target??=o.shadow?.map?.constructor;}); // the page's own three
  if (!Target) return [{name:'nothing casts a shadow: no render target to borrow'}];
  const px=new Uint8Array(wide*high*4),target=new Target(wide,high),was=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate;
  renderer.shadowMap.autoUpdate=false;
  const draw=()=>{renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,camera);renderer.readRenderTargetPixels(target,0,0,wide,high,px);return px.slice();};
  const base=draw(),out=[],differs=a=>{let n=0;for (let i=0;i<a.length;i+=4) if (Math.abs(a[i]-base[i])+Math.abs(a[i+1]-base[i+1])+Math.abs(a[i+2]-base[i+2])>24) n++;return n/(wide*high);};
  let draws=0;
  const look=(o,path)=>{
    for (const c of o.children) {
      if (!c.visible || draws>most) continue;
      c.visible=false;draws++;const d=differs(draw());c.visible=true;
      if (d<share) continue;
      const name=`${path}/${c.name || c.type}#${c.id}`;
      if (c.children.length) look(c,name);
      if (c.isMesh || !c.children.length) {
        const g=c.geometry,b=g?.boundingBox,e=c.matrixWorld.elements;
        out.push({name,share:+d.toFixed(2),material:c.material?.name || c.material?.type,packet:c.userData.packet?.material,count:g?.index?.count ?? g?.attributes?.position?.count,box:b && [...b.min.toArray(),...b.max.toArray()].map(v=>Math.round(v)),scale:+Math.hypot(e[0],e[1],e[2]).toFixed(3),at:[e[12],e[13],e[14]].map(v=>Math.round(v)),instances:c.count});
      }
    }
  };
  look(scene,'');
  renderer.setRenderTarget(was);renderer.shadowMap.autoUpdate=auto;target.dispose();
  return out.sort((a,b)=>b.share-a.share).slice(0,12);
}
