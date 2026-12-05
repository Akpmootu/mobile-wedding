'use strict';
const crypto=require('node:crypto');const {APIError}=require('./validation');const {ADMIN}=require('./domain');
const LINE_ID=/^U[0-9a-f]{32}$/;
// LINE user IDs allowed to administer the site. Comma, semicolon or whitespace separated; anything malformed is ignored.
function parseAdminIds(value){return [...new Set(String(value||'').split(/[\s,;]+/).filter(id=>LINE_ID.test(id)))];}
function auth(env){const secret=env.SESSION_SECRET||'';const adminIds=parseAdminIds(env.LINE_ADMIN_USER_IDS);const configured=Boolean(env.LINE_CHANNEL_ID&&env.LINE_CHANNEL_SECRET&&secret.length>=32);const secure=env.NODE_ENV==='production'||!!env.VERCEL;
function sign(payload){if(secret.length<32)throw new APIError(503,'Authentication is not configured');const body=Buffer.from(JSON.stringify(payload)).toString('base64url');return body+'.'+crypto.createHmac('sha256',secret).update(body).digest('base64url');}
function read(value,kind){try{if(secret.length<32)return null;const [body,sig,...extra]=(value||'').split('.');if(extra.length||!body||!sig)return null;const expected=crypto.createHmac('sha256',secret).update(body).digest('base64url');if(!equal(sig,expected))return null;const data=JSON.parse(Buffer.from(body,'base64url'));if(data.kind!==kind||!Number.isFinite(data.exp)||data.exp<=Date.now())return null;return data;}catch{return null;}}
function cookie(name,value,maxAge,{sameSite='Strict',path='/'}={}){return `${name}=${value}; Path=${path}; Max-Age=${maxAge}; HttpOnly; SameSite=${sameSite}${secure?'; Secure':''}`;}
const isAdmin=sub=>typeof sub==='string'&&adminIds.includes(sub);
function session(req){const s=read(cookies(req).wedding_session,'session');return s&&s.provider==='line'&&s.email===ADMIN&&isAdmin(s.sub)?s:null;}
// One-time LINE login state: CSRF state, OIDC nonce and PKCE verifier. Lax so it survives the top-level redirect back from LINE.
function lineState(){const state=crypto.randomBytes(32).toString('base64url'),nonce=crypto.randomBytes(32).toString('base64url'),verifier=crypto.randomBytes(48).toString('base64url');return {state,nonce,verifier,challenge:crypto.createHash('sha256').update(verifier).digest('base64url'),cookie:cookie('wedding_line',sign({kind:'line',state,nonce,verifier,exp:Date.now()+600000}),600,{sameSite:'Lax',path:'/api/auth/line'})};}
function clearLineState(){return cookie('wedding_line','',0,{sameSite:'Lax',path:'/api/auth/line'});}
function makeSession({sub,name}){if(!isAdmin(sub))throw new APIError(403,'This LINE account is not allowed');const s={kind:'session',provider:'line',email:ADMIN,sub,name:String(name||'').slice(0,100),csrf:crypto.randomBytes(32).toString('base64url'),exp:Date.now()+8*3600000};return {session:s,cookie:cookie('wedding_session',sign(s),8*3600)};}
return {configured,adminIds,isAdmin,session,lineState,clearLineState,makeSession,read,cookie};}
function equal(a,b){if(typeof a!=='string'||typeof b!=='string')return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&crypto.timingSafeEqual(x,y);}
function cookies(req){return Object.fromEntries((req.headers.cookie||'').split(';').map(s=>s.trim().split(/=(.*)/s).slice(0,2)).filter(x=>x.length===2));}
// The site's own origin: APP_ORIGIN when set, else the Vercel host only if it is one of this deployment's own URLs (never a spoofable header).
function appOrigin(req,env){try{if(env.APP_ORIGIN){const u=new URL(env.APP_ORIGIN);if(u.origin!==env.APP_ORIGIN||!['https:','http:'].includes(u.protocol))throw Error();return u.origin;}const host=req.headers.host;if(typeof host!=='string'||!/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.vercel\.app$/.test(host)||!env.VERCEL)throw Error();const allowed=[env.VERCEL_URL,env.VERCEL_BRANCH_URL,env.VERCEL_PROJECT_PRODUCTION_URL].filter(Boolean);if(!allowed.includes(host))throw Error();return 'https://'+host;}catch{throw new APIError(503,'APP_ORIGIN is not configured');}}
function originCheck(req,env){const expected=appOrigin(req,env);if(req.headers.origin!==expected)throw new APIError(403,'Origin not allowed');}
module.exports={auth,equal,cookies,originCheck,appOrigin,parseAdminIds,LINE_ID};
