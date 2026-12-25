// The scene as the shadow maps see it: three walks all of it once for every map (three times a frame here), and two objects in three
// cast nothing. Here it is walked once, and each map goes through the list of those that cast. Same objects, same order, same tests.
import * as THREE from 'three';

const still=THREE.Object3D.prototype.onBeforeShadow;

export class Casters {
  constructor() {
    this.list=[];
    this.made=false;
    const casters=this,all={test:()=>true},none={test:()=>false};
    // three reads of what it walks: visible, layers, what it is, children. The list is made when the first map comes to it, for what stands
    // before it (render/together.js's stand-ins) may let a mesh through first.
    this.rest={visible:true,layers:none,get children() {if (!casters.made) casters.gather();return casters.list;}};
    this.scene={visible:true,layers:all,children:[],isScene:true,traverse:f=>this.real.traverse(f)};
  }
  /** The stand-in for one render of the shadow maps. first: an object three walks itself, before all else. */
  of(scene,camera,first) {
    this.real=scene;this.first=first;this.layers=camera.layers;this.made=false;this.list.length=0;
    this.scene.children=scene.visible?first?[first,this.rest]:[this.rest]:[];
    return this.scene;
  }
  gather() {
    this.made=true;
    for (const o of this.real.children) if (o!==this.first) this.visit(o);
  }
  visit(o) {
    if (o.visible===false) return;
    // With its children, which three goes on to.
    if (o.castShadow && (o.isMesh || o.isLine || o.isPoints) && o.layers.test(this.layers)) {
      if (o.children.length || !(o.isInstancedMesh && o.count===0 && o.onBeforeShadow===still)) this.list.push(o);
      return;
    }
    const {children}=o;
    for (let i=0;i<children.length;i++) this.visit(children[i]);
  }
  /** One that is let through after the list was made. */
  add(o) {if (this.made && o.castShadow && !this.list.includes(o)) this.list.push(o);}
  done() {this.made=false;this.list.length=0;this.real=this.first=null;}
}
