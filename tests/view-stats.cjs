'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');
const {serve,login,env}=require('./cloud-api.cjs');
const views=require('../lib/views');
const {claimView,rankViews,VIEW_WINDOW_MS,HOT_MIN_VIEWS}=require('../public/views.js');
const UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1';
const track=(request,body,headers={})=>request('/api/track',{method:'POST',headers:{'content-type':'application/json','user-agent':UA,...headers},body:JSON.stringify(body)});

test('view rows are validated and tallied per card; foreign rows are skipped',()=>{
 assert.deepEqual(views.validateView({kind:'site'}),{kind:'site',cardId:''});
 assert.deepEqual(views.validateView({kind:'card',cardId:'seed-1'}),{kind:'card',cardId:'seed-1'});
 for(const bad of [{kind:'click'},{kind:'card'},{kind:'card',cardId:'<script>'},{kind:'site',cardId:'seed-1'},null])assert.throws(()=>views.validateView(bad),{status:400});
 assert.deepEqual(views.viewRow({kind:'preview',cardId:'a1'},new Date('2026-12-14T00:00:00Z')),['2026-12-14T00:00:00.000Z','preview','a1']);
 const rows=[views.VIEW_HEADERS,['t','site',''],['t','site',''],['t','card','a'],['t','card','a'],['t','preview','a'],['t','original','b'],['t','weird','a'],['t','card','bad id!']];
 assert.deepEqual(views.tallyViews(rows),{site:2,cards:{a:{views:2,previews:1,opens:0},b:{views:0,previews:0,opens:1}}});
 assert.deepEqual(views.tallyViews([]),{site:0,cards:{}});
 assert.throws(()=>views.tallyViews([['wrong']]));
 assert.ok(views.isBot('Googlebot/2.1'));assert.ok(views.isBot(''));assert.ok(!views.isBot(UA));
});

test('the limiter allows a burst per key and resets after the window',()=>{
 const allow=views.rateLimiter({limit:2,windowMs:1000});
 assert.ok(allow('a',0));assert.ok(allow('a',1));assert.ok(!allow('a',2));assert.ok(allow('b',2));assert.ok(allow('a',1001));
});

test('public tracking needs no login, stays same-origin, skips bots and feeds public stats',async t=>{
 const request=await serve(t);
 assert.equal((await track(request,{kind:'site'})).status,204);
 assert.equal((await track(request,{kind:'card',cardId:'seed-2'})).status,204);
 assert.equal((await track(request,{kind:'card',cardId:'seed-2'})).status,204);
 assert.equal((await track(request,{kind:'preview',cardId:'seed-2'})).status,204);
 assert.equal((await track(request,{kind:'card',cardId:'seed-3'},{'user-agent':'Googlebot/2.1'})).status,204);
 assert.equal((await track(request,{kind:'nope'})).status,400);
 assert.equal((await track(request,{kind:'site'},{origin:'https://evil.example'})).status,403);
 const r=await request('/api/stats');assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-cache');assert.match(r.headers.get('vercel-cdn-cache-control'),/max-age=60/);
 assert.deepEqual(await r.json(),{site:1,cards:{'seed-2':{views:2,previews:1,opens:0}}});
 assert.equal((await request('/api/admin/stats')).status,401);
});

test('tracking is rate limited per client',async t=>{
 const request=await serve(t,{viewLimit:{limit:2,windowMs:60000}});
 assert.equal((await track(request,{kind:'site'})).status,204);assert.equal((await track(request,{kind:'site'})).status,204);
 assert.equal((await track(request,{kind:'site'})).status,429);
});

test('with a sheet, views are appended there and public stats are cached while admin stats are fresh',async t=>{
 const d=require('../lib/domain');const appended=[];let reads=0;let nonce;
 const store={configured:true,readEvents:async()=>d.seedEvents(),appendEvent:async()=>{},appendView:async v=>appended.push(v),readViews:async()=>{reads++;return views.tallyViews([views.VIEW_HEADERS,...appended.map(v=>views.viewRow(v))]);}};
 const request=await serve(t,{store,verifyGoogle:async()=>({email:d.ADMIN,email_verified:true,nonce})});
 await track(request,{kind:'card',cardId:'seed-1'});assert.deepEqual(appended,[{kind:'card',cardId:'seed-1'}]);
 assert.equal((await (await request('/api/stats')).json()).cards['seed-1'].views,1);
 await track(request,{kind:'card',cardId:'seed-1'});
 assert.equal((await (await request('/api/stats')).json()).cards['seed-1'].views,1,'public stats are served from the 60s cache');assert.equal(reads,1);
 const cfg=await request('/api/auth/config');nonce=(await cfg.json()).nonce;
 const logged=await request('/api/auth/google',{method:'POST',headers:{cookie:cfg.headers.get('set-cookie').split(';')[0],'content-type':'application/json'},body:JSON.stringify({credential:'valid'})});
 const cookie=logged.headers.getSetCookie().find(x=>x.startsWith('wedding_session=')).split(';')[0];
 const admin=await request('/api/admin/stats',{headers:{cookie}});assert.equal(admin.status,200);assert.equal((await admin.json()).cards['seed-1'].views,2);
 const broken=await serve(t,{store:{...store,readViews:async()=>{throw Error('private secret');}}});const failed=await broken('/api/stats');assert.equal(failed.status,503);assert.ok(!(await failed.text()).includes('private secret'));
});

test('the Sheets store creates the Views tab once, writes its header, and appends RAW rows to A:C',async()=>{
 const {SheetsStore,VIEW_HEADERS}=require('../lib/sheets');const calls=[];let hasTab=false,header=null;
 const store=new SheetsStore({GOOGLE_SHEET_ID:'pinned_sheet',GOOGLE_SERVICE_ACCOUNT_JSON:'{}'},{accessToken:async()=>'',fetch:async(url,o={})=>{calls.push({url,method:o.method||'GET',body:o.body&&JSON.parse(o.body)});
  if(url.includes('fields=sheets.properties.title'))return {ok:true,json:async()=>({sheets:[{properties:{title:'Events'}},...(hasTab?[{properties:{title:'Views'}}]:[])]})};
  if(url.endsWith(':batchUpdate')){hasTab=true;return {ok:true,json:async()=>({})};}
  if(o.method==='PUT'){header=JSON.parse(o.body).values[0];return {ok:true,json:async()=>({})};}
  if(o.method==='POST')return {ok:true,json:async()=>({})};
  if(url.includes(encodeURIComponent('Views!A1:C1')))return {ok:true,json:async()=>(header?{values:[header]}:{})};
  return {ok:true,json:async()=>({values:[header,['t','card','x']]})};}});
 await store.appendView({kind:'card',cardId:'x'});
 assert.deepEqual(header,VIEW_HEADERS);assert.equal(calls.filter(c=>c.url.endsWith(':batchUpdate')).length,1);
 const append=calls.at(-1);assert.match(append.url,new RegExp(encodeURIComponent('Views!A:C')+':append\\?valueInputOption=RAW'));assert.deepEqual(append.body.values[0].slice(1),['card','x']);
 assert.deepEqual(await store.readViews(),{site:0,cards:{x:{views:1,previews:0,opens:0}}});
 assert.equal(calls.filter(c=>c.url.endsWith(':batchUpdate')).length,1,'tab check runs once per instance');
 await assert.rejects(()=>store.appendView({kind:'card',cardId:'bad id'}));
});

test('a browser counts each card at most once per 30 minutes',()=>{
 const data=new Map();const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 assert.ok(claimView('card:a',0,storage));assert.ok(!claimView('card:a',1000,storage));assert.ok(claimView('card:b',1000,storage));
 assert.ok(claimView('card:a',VIEW_WINDOW_MS,storage));
 assert.ok(claimView('site:',0,{getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}}),'blocked storage still counts');
});

test('ranking puts the most viewed first; HOT needs real views and marks at most three',()=>{
 const cards=[1,2,3,4,5].map(i=>({id:'c'+i,sort_order:i}));
 const none=rankViews(cards,null);assert.equal(none.c1.rank,1);assert.ok(Object.values(none).every(r=>!r.hot&&!r.top));
 const stats={site:9,cards:{c4:{views:HOT_MIN_VIEWS+5},c2:{views:HOT_MIN_VIEWS,previews:3},c5:{views:HOT_MIN_VIEWS,previews:1},c3:{views:HOT_MIN_VIEWS}}};
 const r=rankViews(cards,stats);
 assert.deepEqual(['c4','c2','c5','c3','c1'].map(id=>r[id].rank),[1,2,3,4,5]);
 assert.ok(r.c4.top&&r.c4.hot);assert.ok(r.c2.hot&&!r.c2.top);assert.ok(r.c5.hot);assert.ok(!r.c3.hot);
 assert.ok(!rankViews(cards,{site:0,cards:{c1:{views:HOT_MIN_VIEWS-1}}}).c1.hot);
});
