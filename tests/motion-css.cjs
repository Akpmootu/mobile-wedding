'use strict';
// Static guarantees for public/motion.css (spec 2026-12-05-public-motion-spec.md).
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const file=path.join(__dirname,'../public/motion.css');
const read=()=>fs.readFileSync(file,'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
// Remove every at-rule block whose prelude matches `pattern`, with balanced braces.
function stripBlocks(css,pattern){let out='',i=0;for(;;){const m=pattern.exec(css.slice(i));if(!m){out+=css.slice(i);return out;}const start=i+m.index;out+=css.slice(i,start);let depth=0,j=css.indexOf('{',start);for(;j<css.length;j++){if(css[j]==='{')depth++;else if(css[j]==='}'&&--depth===0)break;}i=j+1;}}
function blocks(css,pattern){const found=[];let i=0;for(;;){const m=pattern.exec(css.slice(i));if(!m)return found;const start=i+m.index;let depth=0,j=css.indexOf('{',start);const open=j;for(;j<css.length;j++){if(css[j]==='{')depth++;else if(css[j]==='}'&&--depth===0)break;}found.push(css.slice(open+1,j));i=j+1;}}
// Flat list of {selector, body} for plain rules (at-rule preludes are skipped, their contents kept).
function rules(css){const out=[];const re=/([^{}@;]+)\{([^{}]*)\}/g;let m;while((m=re.exec(css)))out.push({selector:m[1].trim(),body:m[2]});return out;}
const NO_PREF=/@media\s*\(prefers-reduced-motion:\s*no-preference\)/;
const LAYOUT=/^(?:all|width|height|min-width|min-height|max-width|max-height|top|left|right|bottom|inset(?:-[a-z-]+)?|margin(?:-[a-z-]+)?|padding(?:-[a-z-]+)?|font(?:-[a-z-]+)?|line-height|letter-spacing|border(?:-[a-z]+)?-width|border|grid-template-(?:rows|columns)|flex(?:-[a-z]+)?)$/;

test('motion.css exists, is loaded after the other stylesheets, and declares the transitions.dev tokens',()=>{
 assert.ok(fs.existsSync(file),'public/motion.css required');
 const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
 assert.ok(html.indexOf('href="/motion.css"')>html.indexOf('href="/invitation.css"'),'motion.css must load last');
 const css=read();
 for(const [token,value] of [['--duration-quick','150ms'],['--duration-fast','250ms'],['--duration-very-slow','500ms'],['--ease-smooth-out','cubic-bezier(.22,1,.36,1)'],['--scale-large','.96'],['--scale-small','.98']])
  assert.match(css,new RegExp(`${token}:\\s*${value.replace(/[().]/g,'\\$&')}`),token);
 // Easing curves live only in the token block.
 const outsideRoot=css.replace(/:root\s*\{[^}]*\}/,'');assert.doesNotMatch(outsideRoot,/cubic-bezier\(/);
});
test('no content is hidden by CSS waiting for JS: hidden states only on decorations, closed dialogs, keyframes or @starting-style',()=>{
 const css=stripBlocks(stripBlocks(read(),/@keyframes\s+[\w-]+\s*/),/@starting-style\s*/);
 for(const {selector,body} of rules(css)){
  if(!/(?:^|;)\s*(?:opacity:\s*0(?![.\d])|visibility:\s*hidden|display:\s*none)/.test(body))continue;
  for(const part of selector.split(',').map(s=>s.trim()))
   assert.match(part,/::(?:before|after|backdrop)$|:not\(\[open\]\)|\.mw-sheen$/,`"${part}" hides real content`);
 }
});
test('every animation, transition and scroll-linked effect is switched off for prefers-reduced-motion',()=>{
 const css=read();assert.match(css,NO_PREF,'motion must be wrapped in a no-preference media query');
 const rest=stripBlocks(stripBlocks(css,NO_PREF),/@keyframes\s+[\w-]+\s*/);
 for(const {selector,body} of rules(rest)){
  for(const m of body.matchAll(/(?:^|;)\s*(animation(?:-name|-timeline|-range)?|transition(?:-property|-duration)?)\s*:\s*([^;]+)/g))
   assert.equal(m[2].trim(),'none',`${selector} keeps ${m[1]} outside the no-preference guard`);
 }
});
test('only compositor-friendly properties are animated (no layout properties, no transition: all)',()=>{
 const css=read();
 for(const {selector,body} of rules(stripBlocks(css,/@keyframes\s+[\w-]+\s*/))){
  for(const m of body.matchAll(/(?:^|;)\s*transition(?:-property)?\s*:\s*([^;]+)/g)){
   if(m[1].trim()==='none')continue;
   for(const item of m[1].split(/,(?![^(]*\))/)){const prop=item.trim().split(/\s+/)[0];assert.doesNotMatch(prop,LAYOUT,`${selector} transitions layout property ${prop}`);}
  }
 }
 for(const body of blocks(css,/@keyframes\s+[\w-]+\s*/))
  for(const m of body.matchAll(/([a-z-]+)\s*:/g))assert.doesNotMatch(m[1],LAYOUT,`keyframes animate layout property ${m[1]}`);
});
test('scroll-driven effects are feature-gated so unsupported browsers simply show static content',()=>{
 const css=read();
 const gated=blocks(css,/@supports\s*\(animation-timeline:\s*(?:scroll|view)\(\)\)\s*/).join('\n');
 const ungated=stripBlocks(css,/@supports\s*\(animation-timeline:\s*(?:scroll|view)\(\)\)\s*/);
 assert.doesNotMatch(ungated,/animation-timeline/);assert.match(gated,/animation-timeline:\s*scroll\(/);assert.match(gated,/animation-timeline:\s*view\(/);
});
module.exports={stripBlocks,blocks,rules};
