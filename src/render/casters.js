// The scene as the shadow maps see it: three walks all of it once for every map (three times a frame here), and two objects in three
// cast nothing. Here it is walked once, and each map goes through the list of those that cast. Same objects, same order, same tests.
// What moves (render/moving.js) can be left out, or be all there is.
//
// Three sorts: what says it moves (moves(): object.moves); what stands until its owner says otherwise (tell(): object.told, the town as it is
// streamed, whose owners call world.castersNear or name the instancer's changes); and all else, which is watched: it is a mover when it moves.
import * as THREE from 'three';

const still=THREE.Object3D.prototype.onBeforeShadow;
/** Whoever changes this object, or what it holds, tells the shadow maps himself (world.castersNear, castersDirty, instancer.changed). What
 *  moves within it all the same has told=false. */
export function tell(object) {object.told=true;return object;}

export class Casters {
  constructor() {
    this.list=[]; // all who cast, and of them those that stand
    this.resting=[];
    this.watched=[];this.calm=this.resting;
    this.made=false;this.which=0;this.some=null;
    const casters=this,all={test:()=>true},none={test:()=>false};
    // three reads of what it walks: visible, layers, what it is, children. The list is made when the first map comes to it, for what stands
    // before it (render/together.js's stand-ins) may let a mesh through first.
    this.rest={visible:true,layers:none,get children() {if (casters.which===2) return casters.some;if (!casters.made) casters.gather();return casters.which?casters.calm:casters.list;}};
    this.scene={visible:true,layers:all,children:[],isScene:true,traverse:f=>this.real.traverse(f)};
  }
  /** The stand-in for one render of the shadow maps. first: an object three walks itself, before all else. */
  of(scene,camera,first) {
    this.real=scene;this.first=first;this.eye=camera;this.layers=camera.layers;this.made=false;this.which=0;this.list.length=this.resting.length=this.watched.length=0;
    this.scene.children=scene.visible?first?[first,this.rest]:[this.rest]:[];
    return this.scene;
  }
  /** Whom the next walk meets: all, those that stand, or `some` with all they hold. */
  every() {return this.walk(0);}
  /** skip(o): the watched that move just now (render/watch.js). */
  still(skip=null) {
    if (skip && !this.made) this.gather();
    this.calm=skip?this.resting.filter(o=>!skip(o)):this.resting;
    return this.walk(1);
  }
  walk(which) {
    const {first,rest,real,scene}=this;
    this.which=which;
    scene.children=!real.visible?[]:first && which<2?[first,rest]:[rest];
    return scene;
  }
  only(some) {
    const {list}=this,from=list.length;
    // Found as the others are, on a list of their own.
    for (const o of some) this.visit(o,true,true);
    this.some=list.splice(from);
    return this.walk(2);
  }
  gather() {
    this.made=true;
    for (const o of this.real.children) if (o!==this.first) this.visit(o,false,false);
  }
  visit(o,moves,told) {
    if (o.visible===false) return;
    moves ||=o.moves===true;told=o.told ?? told;
    // With its children, which three goes on to.
    if (o.castShadow && (o.isMesh || o.isLine || o.isPoints) && o.layers.test(this.layers)) {
      if (o.children.length || !(o.isInstancedMesh && o.count===0 && o.onBeforeShadow===still)) {this.list.push(o);if (!moves) {this.resting.push(o);if (!told) this.watched.push(o);}}
      return;
    }
    const {children}=o;
    for (let i=0;i<children.length;i++) this.visit(children[i],moves,told);
  }
  /** One that is let through after the list was made. */
  add(o) {if (this.made && o.castShadow && !this.list.includes(o)) {this.list.push(o);this.resting.push(o);}}
  done() {this.made=false;this.which=0;this.some=null;this.list.length=this.resting.length=this.watched.length=0;this.real=this.first=null;}
}
