import test from 'node:test';
import assert from 'node:assert/strict';
import {createFirstPaint} from './first-paint.js';

class Node {
  constructor(tagName,children=[],textContent='') {Object.assign(this,{tagName,children,textContent,style:{},dataset:{},hidden:false,attributes:{},gone:false,classes:new Set()});this.classList={add:k=>this.classes.add(k)};}
  querySelector(of) {assert.equal(of,'.gk-hud');return this.children.find(c=>c.instruments) ?? null;}
  cloneNode(deep) {return new Node(this.tagName,deep?this.children.map(c=>c.cloneNode(true)):[],this.textContent);}
  querySelectorAll() {return this.children.flatMap(c=>[c,...c.querySelectorAll()]);}
  setAttribute(k,v) {this.attributes[k]=v;}
  removeAttribute(k) {delete this.attributes[k];}
  append(c) {this.children.push(c);}
  after(c) {this.next=c;}
  remove() {this.gone=true;}
}
const sheet=()=>new Node('DIV'),gauges=children=>Object.assign(new Node('DIV',children),{instruments:true});
const seen=copy=>copy.children[0].children.filter(p=>p.style.visibility==='').length;

test('the parts of a copy are shown one after another, filled in, and the instruments themselves are left alone',()=>{
  const speed=new Node('B'),word=new Node('SPAN',[],'mph'),root=gauges([new Node('DIV',[speed,word]),new Node('DIV'),new Node('CANVAS')]),hud=new Node('DIV',[sheet(),root]),paint=createFirstPaint(hud);
  assert.equal(paint.step(0),true);
  const copy=hud.next;
  assert.equal(copy.children[0].children[2].style.visibility,'','the last comes first');
  assert.equal(copy.attributes['aria-hidden'],'true');assert.equal(seen(copy),1);
  assert.equal(paint.step(10),true);assert.equal(seen(copy),1,'not two in a row');
  assert.equal(paint.step(100),true);assert.equal(paint.step(200),true);assert.equal(seen(copy),3);
  assert.deepEqual(copy.children[0].children[0].children.map(e=>e.textContent),['0','mph']);
  assert.equal(paint.done,false);
  assert.equal(paint.step(300),false);
  assert.ok(copy.gone && paint.done);
  assert.equal(speed.textContent,'');assert.equal(root.children[0].style.visibility,undefined);assert.equal(root.children[0].classes.size,0);
  hud.next=null;paint.step(1000);assert.equal(hud.next,null,'once is enough');
});
test('instruments that are not made yet are waited for, and where there are none nothing happens',()=>{
  const hud=new Node('DIV',[sheet()]),paint=createFirstPaint(hud);
  assert.equal(paint.step(0),false);assert.equal(paint.done,false);
  hud.children.push(gauges([new Node('DIV')]));assert.equal(paint.step(1),true);
  paint.end();assert.ok(hud.next.gone && paint.done);
  assert.equal(createFirstPaint(null).step(0),false);
});
