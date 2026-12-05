'use strict';
// Sample invitation "DMstory" served at /samples/dmstory/ (rebuilt from the owner's Wix site).
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.join(__dirname,'../public/samples/dmstory');
const html=()=>fs.readFileSync(path.join(ROOT,'index.html'),'utf8');

test('page is Thai, not indexed, self-contained and links back to the shop',()=>{
 const page=html();
 assert.match(page,/<html lang="th">/);
 assert.match(page,/<meta name="robots" content="noindex/);
 assert.match(page,/<meta name="viewport" content="width=device-width,initial-scale=1(,viewport-fit=cover)?">/);
 for(const m of page.matchAll(/<script[^>]*src="([^"]+)"/g))assert.match(m[1],/^\/samples\/dmstory\//,`external script ${m[1]}`);
 assert.match(page,/href="\/"/,'link back to the shop');
 for(const text of ['วรัญญา','อรรฆพร','11 สิงหาคม','2567','#DMstory'])assert.ok(page.includes(text),text);
});
test('owner privacy: no full phone numbers, no house number, no e-mail',()=>{
 const page=html()+fs.readFileSync(path.join(ROOT,'app.js'),'utf8');
 assert.doesNotMatch(page,/\b0\d{8,9}\b|\b0\d{2}-\d{3}-\d{4}\b/,'full phone number');
 assert.doesNotMatch(page,/\b0\d{1,2}-\d{3}-x{4}\b/i,'partial phone number (real prefix)');
 assert.doesNotMatch(page,/60\/1/,'house number');
 assert.doesNotMatch(page,/[a-z0-9._%+-]+@[a-z0-9-]+\.[a-z]{2,}/i,'e-mail address');
 assert.doesNotMatch(page,/href="tel:/);
});
test('every image has alt text, intrinsic size and an existing file; the photo budget stays small',()=>{
 const page=html();let count=0;
 for(const m of page.matchAll(/<img\b([^>]*)>/g)){
  count++;const a=m[1];
  assert.match(a,/\balt="[^"]*"/,`alt missing: ${a}`);
  assert.match(a,/\bwidth="\d+"/,`width missing: ${a}`);assert.match(a,/\bheight="\d+"/,`height missing: ${a}`);
 }
 assert.ok(count>=30,`expected the gallery photos, got ${count}`);
 const refs=new Set([...page.matchAll(/\/samples\/dmstory\/(img\/[\w.-]+)/g)].map(m=>m[1]));
 for(const ref of refs)assert.ok(fs.existsSync(path.join(ROOT,ref)),`missing ${ref}`);
 const dir=path.join(ROOT,'img');const total=fs.readdirSync(dir).reduce((s,f)=>s+fs.statSync(path.join(dir,f)).size,0);
 assert.ok(total<3.5*1024*1024,`images weigh ${(total/1048576).toFixed(2)} MB`);
});
test('bottom navigation targets real sections and the gallery has four labelled sets',()=>{
 const page=html();
 const nav=page.match(/<nav class="dock"[\s\S]*?<\/nav>/);assert.ok(nav,'dock nav');
 for(const m of nav[0].matchAll(/href="#([\w-]+)"/g))assert.match(page,new RegExp(`id="${m[1]}"`),`#${m[1]} target`);
 const tabs=[...page.matchAll(/role="tab"[^>]*aria-controls="([\w-]+)"/g)].map(m=>m[1]);
 assert.equal(tabs.length,4);for(const id of tabs)assert.match(page,new RegExp(`id="${id}"[^>]*role="tabpanel"`));
});
test('helpers: elapsed parts, wrapping index and a yearly calendar link',()=>{
 const {elapsedParts,wrapIndex,anniversaryLink}=require('../public/samples/dmstory/app.js');
 const day=86400000;const wedding=Date.UTC(2024,7,11,1,40);// 08:40 Asia/Bangkok
 assert.deepEqual(elapsedParts(wedding,wedding+3*day+2*3600000+5*60000+9000),{past:true,days:3,hours:2,minutes:5,seconds:9});
 assert.deepEqual(elapsedParts(wedding,wedding-(day+1000)),{past:false,days:1,hours:0,minutes:0,seconds:1});
 assert.deepEqual([wrapIndex(0,-1,8),wrapIndex(7,1,8),wrapIndex(3,1,8)],[7,0,4]);
 const url=new URL(anniversaryLink());
 assert.equal(url.hostname,'calendar.google.com');assert.equal(url.searchParams.get('recur'),'RRULE:FREQ=YEARLY');
 assert.equal(url.searchParams.get('dates'),'20240811/20240812');
});
test('dev server serves directory index pages',()=>{
 const {resolveStatic}=require('../dev-server.cjs');
 assert.equal(resolveStatic('/samples/dmstory/'),path.join(ROOT,'index.html'));
});
