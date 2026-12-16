'use strict';
// Cards have no frame: the heart and HOT pill share a row above the phone and are never clipped.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const css=fs.readFileSync(path.join(__dirname,'../public/invitation.css'),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
const HEART=44,GAP=6;
function decl(scope,selector,prop){
 const esc=selector.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const m=scope.match(new RegExp(`${esc}\\s*\\{([^}]*)\\}`));assert.ok(m,`${selector} rule missing`);
 const v=m[1].match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`));assert.ok(v,`${selector} has no ${prop}`);return v[1].trim();
}
const mobile=(css.match(/@media \(max-width: 760px\) \{([\s\S]*?)\n\}/)||[])[1]||'';

test('stage is frameless: no background, border, rounded arch or clipping',()=>{
 assert.equal(decl(css,'.wedding-page .card-stage','background'),'none');
 assert.equal(decl(css,'.wedding-page .card-stage','border'),'0');
 assert.equal(decl(css,'.wedding-page .card-stage','overflow'),'visible');
 assert.doesNotMatch(css,/\.gallery-card:nth-child\([^)]*\) \.card-stage \{background/);
});
test('heart sits in the top-right corner, the HOT pill in the top-left',()=>{
 assert.equal(decl(css,'.wedding-page .card-stage .heart','left'),'auto');
 assert.match(decl(css,'.wedding-page .card-stage .heart','right'),/^\d+px$/);
 assert.match(decl(css,'.wedding-page .view-badge','left'),/^\d+px$/);
});
test('phone starts below the heart on desktop and mobile, so they never overlap',()=>{
 const top=parseFloat(decl(css,'.wedding-page .card-stage .heart','top'));
 for(const [label,scope] of [['desktop',css],['mobile',mobile]]){
  const pad=parseFloat(decl(scope,'.wedding-page .card-stage .cover-button','padding'));
  assert.ok(pad>=top+HEART+GAP,`${label}: phone top ${pad}px must clear heart bottom ${top+HEART}px + ${GAP}px`);
 }
});
