'use strict';
// LINE Login v2.1 (OpenID Connect) — https://developers.line.biz/en/docs/line-login/integrate-line-login/
const AUTHORIZE='https://access.line.me/oauth2/v2.1/authorize',TOKEN='https://api.line.me/oauth2/v2.1/token',VERIFY='https://api.line.me/oauth2/v2.1/verify',ISSUER='https://access.line.me';
function authorizeUrl({clientId,redirectUri,state,nonce,challenge}){const u=new URL(AUTHORIZE);for(const [k,v] of Object.entries({response_type:'code',client_id:clientId,redirect_uri:redirectUri,state,scope:'openid profile',nonce,code_challenge:challenge,code_challenge_method:'S256'}))u.searchParams.set(k,v);return u.href;}
async function postForm(fetchImpl,url,form){const r=await fetchImpl(url,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(form).toString(),signal:AbortSignal.timeout(10000)});let data={};try{data=await r.json();}catch{}if(!r.ok)throw Error(`LINE ${url.split('/').pop()} failed (${r.status})`);return data;}
// Exchange the authorization code, then let LINE verify the ID token (signature, audience, expiry, nonce). Returns {sub,name}.
async function lineLogin({code,redirectUri,clientId,clientSecret,verifier,nonce},fetchImpl=fetch){
 const token=await postForm(fetchImpl,TOKEN,{grant_type:'authorization_code',code,redirect_uri:redirectUri,client_id:clientId,client_secret:clientSecret,code_verifier:verifier});
 if(typeof token.id_token!=='string'||!token.id_token)throw Error('LINE did not return an ID token');
 const claims=await postForm(fetchImpl,VERIFY,{id_token:token.id_token,client_id:clientId,nonce});
 if(claims.iss!==ISSUER||String(claims.aud)!==String(clientId)||claims.nonce!==nonce||typeof claims.sub!=='string'||!claims.sub)throw Error('LINE ID token claims mismatch');
 return {sub:claims.sub,name:typeof claims.name==='string'?claims.name:''};
}
module.exports={authorizeUrl,lineLogin,AUTHORIZE,TOKEN,VERIFY};
