'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');
const {serve,start,lineLogin,fakeLine,env,ADMIN_ID,OTHER_ID}=require('./support/line.cjs');
test('login start redirects to LINE authorize with state, nonce, PKCE and a Lax state cookie',async t=>{
 const line=fakeLine();const request=await serve(t,{lineFetch:line.lineFetch});const {location,cookie}=await start(request);
 assert.equal(location.origin+location.pathname,'https://access.line.me/oauth2/v2.1/authorize');
 const q=location.searchParams;assert.equal(q.get('response_type'),'code');assert.equal(q.get('client_id'),'1234567890');assert.equal(q.get('redirect_uri'),'http://localhost:3000/api/auth/line/callback');assert.equal(q.get('scope'),'openid profile');assert.equal(q.get('code_challenge_method'),'S256');
 for(const k of ['state','nonce','code_challenge'])assert.ok(q.get(k)&&q.get(k).length>=32,k);
 assert.match(cookie,/HttpOnly/);assert.match(cookie,/SameSite=Lax/);assert.match(cookie,/Path=\/api\/auth\/line/);assert.doesNotMatch(cookie,/line-secret-value/);
 assert.ok(!location.href.includes('line-secret-value'));
});
test('callback exchanges the code with secret + verifier, verifies nonce, and opens an admin session for allowlisted LINE users',async t=>{
 const line=fakeLine();const request=await serve(t,{lineFetch:line.lineFetch});const s=await start(request);
 const cb=await request(`/api/auth/line/callback?code=admin&state=${s.location.searchParams.get('state')}`,{headers:{cookie:s.pair}});
 assert.equal(cb.status,302);assert.equal(cb.headers.get('location'),'/admin.html');
 const token=line.calls.find(c=>c.url.endsWith('/token'));assert.equal(token.method,'POST');assert.equal(token.form.grant_type,'authorization_code');assert.equal(token.form.client_secret,'line-secret-value');assert.equal(token.form.redirect_uri,'http://localhost:3000/api/auth/line/callback');assert.ok(token.form.code_verifier.length>=43);
 assert.equal(line.lastNonce,s.location.searchParams.get('nonce'));
 const set=cb.headers.getSetCookie();assert.ok(set.some(x=>x.startsWith('wedding_line=;')||x.startsWith('wedding_line=')&&/Max-Age=0/.test(x)));const sessionCookie=set.find(x=>x.startsWith('wedding_session='));assert.match(sessionCookie,/HttpOnly/);assert.match(sessionCookie,/SameSite=Strict/);
 const session=await (await request('/api/session',{headers:{cookie:sessionCookie.split(';')[0]}})).json();assert.equal(session.authenticated,true);assert.equal(session.provider,'line');assert.equal(session.name,'Admin');assert.ok(session.csrf);assert.ok(!JSON.stringify(session).includes(ADMIN_ID));
});
test('callback refuses wrong state, missing cookie, cancelled consent, nonce mismatch, failed exchange and non-allowlisted users',async t=>{
 const line=fakeLine();const request=await serve(t,{lineFetch:line.lineFetch});
 const noSession=r=>assert.ok(!r.headers.getSetCookie().some(x=>x.startsWith('wedding_session=')&&!/Max-Age=0/.test(x)));
 let s=await start(request);let r=await request(`/api/auth/line/callback?code=admin&state=forged`,{headers:{cookie:s.pair}});assert.equal(r.status,302);assert.equal(r.headers.get('location'),'/admin.html#login_error=state');noSession(r);
 s=await start(request);r=await request(`/api/auth/line/callback?code=admin&state=${s.location.searchParams.get('state')}`);assert.equal(r.headers.get('location'),'/admin.html#login_error=state');noSession(r);
 s=await start(request);r=await request(`/api/auth/line/callback?error=access_denied&state=${s.location.searchParams.get('state')}`,{headers:{cookie:s.pair}});assert.equal(r.headers.get('location'),'/admin.html#login_error=cancelled');noSession(r);
 r=await lineLogin(request,'wrongnonce');assert.equal(r.headers.get('location'),'/admin.html#login_error=failed');noSession(r);
 r=await lineLogin(request,'bad');assert.equal(r.headers.get('location'),'/admin.html#login_error=failed');noSession(r);
 r=await lineLogin(request,'other');assert.equal(r.headers.get('location'),`/admin.html#login_error=denied&line_id=${OTHER_ID}`);noSession(r);
 // state cookie is single use: replaying the same callback fails
 s=await start(request);const url=`/api/auth/line/callback?code=admin&state=${s.location.searchParams.get('state')}`;assert.equal((await request(url,{headers:{cookie:s.pair}})).headers.get('location'),'/admin.html');
});
test('setup mode: channel configured with an empty allowlist still logs in nobody but reveals the caller own LINE ID',async t=>{
 const line=fakeLine();const request=await serve(t,{lineFetch:line.lineFetch,env:{...env,LINE_ADMIN_USER_IDS:''}});
 const cfg=await (await request('/api/auth/config')).json();assert.deepEqual(cfg,{configured:true,provider:'line',loginUrl:'/api/auth/line',adminsConfigured:false});
 const r=await lineLogin(request,'admin');assert.equal(r.headers.get('location'),`/admin.html#login_error=denied&line_id=${ADMIN_ID}`);
});
test('unconfigured LINE login fails closed and Google sign-in endpoint is gone',async t=>{
 const request=await serve(t,{env:{SESSION_SECRET:'s'.repeat(40),APP_ORIGIN:'http://localhost:3000',GOOGLE_CLIENT_ID:'old-google'}});
 assert.deepEqual(await (await request('/api/auth/config')).json(),{configured:false,provider:'line',loginUrl:null,adminsConfigured:false});
 const r=await request('/api/auth/line');assert.equal(r.status,302);assert.equal(r.headers.get('location'),'/admin.html#login_error=not_configured');assert.equal(r.headers.get('set-cookie'),null);
 assert.equal((await request('/api/auth/google',{method:'POST',headers:{'content-type':'application/json'},body:'{}'})).status,401);assert.equal((await request('/api/auth/google')).status,404);
 const health=await (await request('/api/health')).json();assert.equal(health.lineLoginConfigured,false);assert.equal('googleSignInConfigured' in health,false);
});
test('sessions are revoked when the LINE ID is removed from the allowlist; invalid IDs in env are ignored',async t=>{
 const {auth}=require('../lib/auth');const a=auth(env);const {cookie}=a.makeSession({sub:ADMIN_ID,name:'Admin'});const req={headers:{cookie:cookie.split(';')[0]}};
 assert.ok(a.session(req));assert.equal(auth({...env,LINE_ADMIN_USER_IDS:OTHER_ID}).session(req),null);
 assert.deepEqual(auth({...env,LINE_ADMIN_USER_IDS:`bad,${OTHER_ID};u123, ${ADMIN_ID}`}).adminIds,[OTHER_ID,ADMIN_ID]);
 assert.throws(()=>a.makeSession({sub:OTHER_ID,name:'x'}));
});
