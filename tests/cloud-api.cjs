'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');const http=require('node:http');
const line=require('./support/line.cjs');const env=line.env;
async function serve(t,options={}){const f=line.fakeLine();const request=await line.serve(t,{lineFetch:f.lineFetch,...options});return async(path,opt={})=>request(path,opt);}
async function adminSession(request){const cb=await line.lineLogin(request,'admin');const cookie=cb.headers.getSetCookie().find(x=>x.startsWith('wedding_session=')).split(';')[0];const {csrf}=await (await request('/api/session',{headers:{cookie}})).json();return {cookie,csrf};}
test('public seed fallback explicit, auth before missing datastore, configured failures closed',async t=>{
 const request=await serve(t); const r=await request('/api/cards');assert.equal(r.status,200);assert.equal(r.headers.get('x-data-source'),'seed');assert.equal((await r.json()).length,8);
 assert.equal((await request('/api/admin/cards')).status,401);assert.equal((await request('/api/cards',{method:'POST',headers:{'content-type':'application/json'},body:'{}'})).status,401);
 const broken=await serve(t,{store:{configured:true,readEvents:async()=>{throw Error('private secret');}}});assert.equal((await broken('/api/cards')).status,503);
 const health=await (await request('/api/health')).json();assert.equal(health.source,'seed');assert.ok(!JSON.stringify(health).includes(env.SESSION_SECRET));
});
test('authenticated CRUD appends auditable partial events; published filter and settings whitelist',async t=>{
 const d=require('../lib/domain');const events=d.seedEvents();const store={configured:true,readEvents:async()=>structuredClone(events),appendEvent:async e=>events.push(e)};
 const request=await serve(t,{store});const {cookie,csrf}=await adminSession(request);const headers={cookie,'x-csrf-token':csrf,'content-type':'application/json'};
 let r=await request('/api/cards',{method:'POST',headers,body:JSON.stringify({title:'New',url:'https://example.com/',published:false})});assert.equal(r.status,201);const card=await r.json();assert.equal((await (await request('/api/cards')).json()).length,8);assert.equal((await (await request('/api/admin/cards',{headers:{cookie}})).json()).length,9);
 r=await request('/api/cards/'+card.id,{method:'PUT',headers,body:JSON.stringify({title:'Changed'})});assert.equal(r.status,200);assert.equal((await r.json()).url,card.url);assert.deepEqual(events.at(-1).payload,{title:'Changed'});assert.equal(events.at(-1).actor,d.ADMIN);assert.equal(events.at(-1).before.title,'New');
 const countBeforeNoop=events.length;assert.equal((await request('/api/cards/'+card.id,{method:'PUT',headers,body:'{}'})).status,200);assert.equal(events.length,countBeforeNoop);
 assert.equal((await request('/api/cards',{method:'POST',headers,body:JSON.stringify({title:'Duplicate',url:card.url})})).status,409);
 assert.equal((await request('/api/settings',{method:'POST',headers,body:JSON.stringify({SESSION_SECRET:'leak'})})).status,400);
 assert.equal((await request('/api/settings',{method:'POST',headers,body:JSON.stringify({brand:'New Brand'})})).status,200);assert.equal((await (await request('/api/settings')).json()).brand,'New Brand');
 assert.equal((await request('/api/cards/'+card.id,{method:'DELETE',headers})).status,200);assert.equal(events.at(-1).action,'delete');
});
test('raw media upload enforces signatures and size; public bytes returned without cookies',async t=>{
 const d=require('../lib/domain');const rows=new Map();const events=[];const store={configured:true,readEvents:async()=>events,appendEvent:async e=>events.push(e),appendMedia:async m=>rows.set(m.id,m),readMedia:async id=>rows.get(id)};const request=await serve(t,{store});const {cookie,csrf}=await adminSession(request);const headers={cookie,'x-csrf-token':csrf,'content-type':'image/jpeg'};
 assert.equal((await request('/api/upload',{method:'POST',headers,body:Buffer.from('bad')})).status,400);assert.equal((await request('/api/upload',{method:'POST',headers,body:Buffer.alloc(200*1024+1)})).status,413);
 const image=Buffer.from([255,216,255,224,0,0,255,217]);const upload=await request('/api/upload',{method:'POST',headers,body:image});assert.equal(upload.status,201);const {url}=await upload.json();const media=await request(url);assert.equal(media.headers.get('content-type'),'image/jpeg');assert.equal(media.headers.get('set-cookie'),null);assert.deepEqual(Buffer.from(await media.arrayBuffer()),image);assert.equal(events.at(-1).action,'media');
});
module.exports={serve,adminSession,env};
