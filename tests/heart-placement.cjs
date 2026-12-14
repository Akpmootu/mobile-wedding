'use strict';
// The favourite heart sits at the top centre of the arch, clear of the arch curve and of the phone.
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

test('heart is centred horizontally at the arch apex instead of the curved corner',()=>{
 assert.equal(decl(css,'.wedding-page .card-stage .heart','left'),`calc(50% - ${HEART/2}px)`);
 assert.equal(decl(css,'.wedding-page .card-stage .heart','right'),'auto');
});
test('phone starts below the heart on desktop and mobile, so they never overlap',()=>{
 const top=parseFloat(decl(css,'.wedding-page .card-stage .heart','top'));
 for(const [label,scope] of [['desktop',css],['mobile',mobile]]){
  const pad=parseFloat(decl(scope,'.wedding-page .card-stage .cover-button','padding'));
  assert.ok(pad>=top+HEART+GAP,`${label}: phone top ${pad}px must clear heart bottom ${top+HEART}px + ${GAP}px`);
 }
});
