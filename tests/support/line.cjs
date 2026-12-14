'use strict';
const assert=require('node:assert/strict');const http=require('node:http');
const ADMIN_ID='U'+'a'.repeat(32),OTHER_ID='U'+'b'.repeat(32);
const env={LINE_CHANNEL_ID:'1234567890',LINE_CHANNEL_SECRET:'line-secret-value',LINE_ADMIN_USER_IDS:` ${ADMIN_ID} , `,SESSION_SECRET:'s'.repeat(40),APP_ORIGIN:'http://localhost:3000'};
// Fake LINE platform: token exchange + ID token verification. Records every call so tests can assert what was sent.
function fakeLine(){const calls=[];let lastNonce=null;const users={admin:ADMIN_ID,other:OTHER_ID};
 const lineFetch=async(url,options)=>{const form=new URLSearchParams(options.body);calls.push({url,method:options.method,form:Object.fromEntries(form)});
  if(url==='https://api.line.me/oauth2/v2.1/token'){const code=form.get('code');if(!users[code]&&code!=='wrongnonce')return {ok:false,status:400,json:async()=>({error:'invalid_grant'})};return {ok:true,status:200,json:async()=>({id_token:'idtoken.'+code,access_token:'at',token_type:'Bearer'})};}
  if(url==='https://api.line.me/oauth2/v2.1/verify'){const code=form.get('id_token').split('.')[1];lastNonce=form.get('nonce');return {ok:true,status:200,json:async()=>({iss:'https://access.line.me',aud:form.get('client_id'),sub:users[code]||ADMIN_ID,name:'Admin',nonce:code==='wrongnonce'?'other-nonce':form.get('nonce'),exp:Math.floor(Date.now()/1000)+600})};}
  throw Error('unexpected url '+url);};
 return {calls,lineFetch,get lastNonce(){return lastNonce;}};}
async function serve(t,options={}){const {createHandler}=require('../../api/index');const server=http.createServer(createHandler({env:options.env||env,...options}));await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));const base=`http://127.0.0.1:${server.address().port}`;return async(path,opt={})=>fetch(base+path,{redirect:'manual',...opt,headers:{origin:(options.env||env).APP_ORIGIN,...opt.headers}});}
async function start(request){const r=await request('/api/auth/line');assert.equal(r.status,302);const location=new URL(r.headers.get('location'));const cookie=r.headers.getSetCookie().find(x=>x.startsWith('wedding_line='));return {location,cookie,pair:cookie.split(';')[0]};}
async function lineLogin(request,code='admin'){const s=await start(request);const cb=await request(`/api/auth/line/callback?code=${code}&state=${s.location.searchParams.get('state')}`,{headers:{cookie:s.pair}});return cb;}

module.exports={serve,start,lineLogin,fakeLine,env,ADMIN_ID,OTHER_ID};
