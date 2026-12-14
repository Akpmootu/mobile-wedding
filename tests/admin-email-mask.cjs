'use strict';
// The admin e-mail must never be published in full by the website (anti-harvesting).
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const PUBLIC=path.join(__dirname,'../public');
const TEXT=/\.(?:html|js|css|json|txt|xml|webmanifest|svg|md)$/i;
const EMAIL=/[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}/gi;

function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):TEXT.test(e.name)?[path.join(dir,e.name)]:[]);}

test('no file served from public/ contains a full e-mail address',()=>{
 for(const file of files(PUBLIC)){
  const found=fs.readFileSync(file,'utf8').match(EMAIL)||[];
  assert.deepEqual(found,[],`${path.relative(PUBLIC,file)} publishes ${found.join(', ')}`);
 }
});
test('maskEmail keeps only the first two characters of the local part',()=>{
 const {maskEmail}=require('../public/admin.js');
 assert.equal(maskEmail('akaporn1234@gmail.com'),'ak••••••••@gmail.com');
 assert.equal(maskEmail('Akaporn1234@Gmail.com'),'ak••••••••@gmail.com');
 assert.equal(maskEmail('a@x.co'),'a••••••••@x.co');
 for(const bad of [undefined,null,'',42,'no-at-sign'])assert.equal(maskEmail(bad),'');
});
test('login note shows the masked e-mail with a blurred middle and a screen-reader hint',()=>{
 const html=fs.readFileSync(path.join(PUBLIC,'admin.html'),'utf8');
 const note=html.match(/<p class="allowlist-note">([\s\S]*?)<\/p>/);assert.ok(note,'allowlist note present');
 assert.match(note[1],/ak<span class="email-blur" aria-hidden="true">••••••••<\/span><span class="sr-only">[^<]+<\/span>@gmail\.com/);
 assert.match(html,/\.email-blur\{[^}]*filter:blur\(/);
 assert.match(html,/\.sr-only\{[^}]*clip:rect\(0,?\s?0,?\s?0,?\s?0\)/);
});
test('session check still accepts only the admin account and messages show the masked form',async()=>{
 const {verifiedSession,authenticateGoogle}=require('../public/admin.js');
 assert.equal(verifiedSession({authenticated:true,csrf:'t',email:'akaporn1234@gmail.com'}),true);
 for(const email of ['other@gmail.com','ak@gmail.com','akaporn1234@gmail.co',undefined])
  assert.equal(verifiedSession({authenticated:true,csrf:'t',email}),false,String(email));
 await assert.rejects(authenticateGoogle('token',async url=>url==='/api/session'?{authenticated:false}:{ok:true}),err=>{
  assert.match(err.message,/ak••••••••@gmail\.com/);assert.doesNotMatch(err.message,EMAIL);return true;});
});
