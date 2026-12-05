'use strict';
// Behaviour of the public-page motion enhancements in a fake DOM (no browser needed).
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../public/motion.js'),'utf8');

function helpers(){const context={module:{exports:{}}};vm.runInNewContext(source,context);return context.module.exports;}

class FakeElement{
 constructor(names=[],{text='',parent=null}={}){this.names=new Set(names);this.classList=new FakeClassList(this);this.style={};this.dataset={};this.children=[];this.parentElement=parent;this.isConnected=true;this._text=text;this.attributes={};this.animations=[];this.listeners={};if(parent)parent.children.push(this);}
 get textContent(){return this._text;}set textContent(v){this._text=String(v);}
 matches(sel){return sel.split(',').some(s=>this.names.has(s.trim()));}
 querySelectorAll(sel){const out=[];const walk=e=>{for(const c of e.children){if(c.matches(sel))out.push(c);walk(c);}};walk(this);return out;}
 querySelector(sel){return this.querySelectorAll(sel)[0]||null;}
 closest(sel){let e=this;while(e){if(e.matches?.(sel))return e;e=e.parentElement;}return null;}
 setAttribute(k,v){this.attributes[k]=v;}getAttribute(k){return this.attributes[k]??null;}
 addEventListener(t,f){(this.listeners[t]||=[]).push(f);}
 prepend(c){c.parentElement=this;this.children.unshift(c);}appendChild(c){c.parentElement=this;this.children.push(c);return c;}
 getBoundingClientRect(){return {width:40,height:20,top:0,left:0};}
 get offsetWidth(){return 40;}get offsetHeight(){return 20;}get offsetLeft(){return 0;}get offsetTop(){return 0;}get clientWidth(){return 200;}get clientHeight(){return 44;}
 get childNodes(){return this.children;}
 animate(frames,options){const a={frames,options,cancelled:false,listeners:{},addEventListener(t,f){(this.listeners[t]||=[]).push(f);},cancel(){this.cancelled=true;(this.listeners.cancel||[]).forEach(f=>f());},finished:new Promise(()=>{})};this.animations.push(a);FakeElement.calls.push({element:this,options});return a;}
}
FakeElement.calls=[];
class FakeClassList{constructor(){this.set=new Set();}add(...c){c.forEach(x=>this.set.add(x));}remove(...c){c.forEach(x=>this.set.delete(x));}toggle(c,force){const on=force===undefined?!this.set.has(c):force;on?this.set.add(c):this.set.delete(c);return on;}contains(c){return this.set.has(c);}}

function boot({reduce=false,build=()=>{}}={}){
 FakeElement.calls=[];
 const html=new FakeElement(['html']);const body=new FakeElement(['body'],{parent:html});
 const header=new FakeElement(['.wedding-header'],{parent:body});
 const nodes={html,body,header};build(nodes,FakeElement);
 const observers=[],mutationObservers=[],frames=[];
 class IO{constructor(cb,opts){this.cb=cb;this.opts=opts;this.observed=new Set();this.unobserved=[];observers.push(this);}observe(e){this.observed.add(e);}unobserve(e){this.observed.delete(e);this.unobserved.push(e);}disconnect(){this.observed.clear();this.disconnected=true;}fire(entries){this.cb(entries.map(([target,isIntersecting=true])=>({target,isIntersecting})),this);}}
 class MO{constructor(cb){this.cb=cb;mutationObservers.push(this);}observe(t,o){this.target=t;this.opts=o;}disconnect(){this.disconnected=true;}}
 const document={readyState:'complete',documentElement:html,body,addEventListener(){},
  querySelectorAll:sel=>html.querySelectorAll(sel),querySelector:sel=>html.querySelector(sel),
  createElement:tag=>new FakeElement([tag])};
 const context={module:undefined,document,console,
  matchMedia:()=>({matches:reduce,addEventListener(){}}),getComputedStyle:()=>({transform:'none',borderRadius:'26px'}),
  sessionStorage:{getItem:()=>null,setItem(){}},IntersectionObserver:IO,MutationObserver:MO,
  ResizeObserver:class{observe(){}disconnect(){}},CSS:{registerProperty(){}},
  requestAnimationFrame:f=>{frames.push(f);return frames.length;},cancelAnimationFrame(){},performance:{now:()=>0},
  addEventListener(){},Element:FakeElement,Node:{ELEMENT_NODE:1}};
 context.window=context;
 vm.runInNewContext(source.replace("if (typeof module !== 'undefined')","if (false)"),context);
 return {...nodes,observers,mutationObservers,frames,html};
}

test('stagger is index × 60ms capped at 360ms; counters only accept plain grouped integers',()=>{
 const {staggerDelay,parseCount,countFrame}=helpers();
 assert.deepEqual([0,1,3,6,10,-2].map(staggerDelay),[0,60,180,360,360,0]);
 assert.equal(parseCount('1,999'),1999);assert.equal(parseCount('250'),250);
 for(const bad of ['1.5','abc','','1,99','฿1,999'])assert.equal(parseCount(bad),null,bad);
 assert.equal(countFrame('1,999',0),'0');assert.equal(countFrame('1,999',1),'1,999');
 assert.match(countFrame('1,999',.5),/^\d{1,3}(,\d{3})*$/);assert.equal(countFrame('abc',.5),null);
 const mid=Number(countFrame('1,999',.5).replace(/,/g,''));assert.ok(mid>0&&mid<1999);
});
test('reduced motion: no animations start and no motion classes are added; header state still works',()=>{
 const env=boot({reduce:true,build:({body},E)=>{const g=new E(['#gallery'],{parent:body});new E(['.gallery-card'],{parent:g});new E(['.hero-copy > *'],{parent:body});}});
 assert.equal(FakeElement.calls.length,0);
 assert.equal(env.html.classList.contains('mw-motion'),false);assert.equal(env.html.classList.contains('mw-float'),false);
 const sentinelObserver=env.observers.find(o=>[...o.observed].some(e=>e.matches('div')));assert.ok(sentinelObserver,'header sentinel observed');
 sentinelObserver.fire([[[...sentinelObserver.observed][0],false]]);assert.equal(env.header.classList.contains('is-stuck'),true);
 sentinelObserver.fire([[[...sentinelObserver.observed][0],true]]);assert.equal(env.header.classList.contains('is-stuck'),false);
});
test('grouped reveals stagger by arrival order within their group, and section titles only get a class',()=>{
 let cards,title;const env=boot({build:({body},E)=>{const g=new E(['#gallery'],{parent:body});cards=Array.from({length:8},()=>new E(['.gallery-card'],{parent:g}));title=new E(['.section-title'],{parent:body});}});
 assert.ok(env.html.classList.contains('mw-motion'));
 const reveal=env.observers.find(o=>cards.every(c=>o.observed.has(c)));assert.ok(reveal,'gallery cards observed');
 reveal.fire(cards.map(c=>[c]));
 assert.deepEqual(cards.map(c=>c.animations[0].options.delay),[0,60,120,180,240,300,360,360]);
 assert.ok(cards.every(c=>!reveal.observed.has(c)),'revealed cards are unobserved');
 reveal.fire([[title]]);assert.equal(title.animations.length,0);assert.ok(title.classList.contains('mw-in'));
});
test('cards removed from the gallery are unobserved and their running animation is cancelled',()=>{
 let gallery,cards;const env=boot({build:({body},E)=>{gallery=new E(['#gallery'],{parent:body});cards=[new E(['.gallery-card'],{parent:gallery}),new E(['.gallery-card'],{parent:gallery})];}});
 const reveal=env.observers.find(o=>cards.every(c=>o.observed.has(c)));reveal.fire([[cards[0]]]);
 const mo=env.mutationObservers.find(m=>m.target===gallery);assert.ok(mo,'gallery watched');
 gallery.children.splice(0,2);cards[0].isConnected=cards[1].isConnected=false;
 const fresh=new FakeElement(['.gallery-card'],{parent:gallery});
 mo.cb([{removedNodes:cards.map(c=>Object.assign(c,{nodeType:1})),addedNodes:[fresh]}]);
 assert.ok(reveal.unobserved.includes(cards[1])&&!reveal.observed.has(cards[1]));
 assert.equal(cards[0].animations[0].cancelled,true);assert.ok(reveal.observed.has(fresh),'replacement card observed');
});
test('price counter ends on the exact DOM value and yields to a value written by the app',()=>{
 let price,other;const env=boot({build:({body},E)=>{const box=new E(['.package-price'],{parent:body});price=new E(['.package-price [data-price-promo]'],{parent:box,text:'1,999'});other=new E(['.package-price [data-price-promo]'],{parent:box,text:'1,999'});}});
 const io=env.observers.find(o=>o.observed.has(price));assert.ok(io,'price observed');
 io.fire([[price],[other]]);assert.equal(price.textContent,'0');
 let now=0;env.frames.splice(0).forEach(f=>f(now));
 other.textContent='1,800';// app.js applied saved settings mid-count
 for(now=100;now<=1200;now+=100)env.frames.splice(0).forEach(f=>f(now));
 assert.equal(price.textContent,'1,999');assert.equal(other.textContent,'1,800');
 assert.equal(price.style.minWidth,'');assert.equal(other.style.minWidth,'');
});
