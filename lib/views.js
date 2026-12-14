'use strict';
/* Anonymous view counting. One row per counted visit in the "Views" tab:
   timestamp, kind, card id. No IP, cookie or user agent is stored. */
const {APIError}=require('./validation');
const VIEW_HEADERS=['timestamp','kind','cardid'];
const VIEW_KINDS=['site','card','preview','original'];
const CARD_ID=/^[A-Za-z0-9-]{1,64}$/;
const BOT_AGENT=/bot|crawl|spider|slurp|headless|lighthouse|prerender|facebookexternalhit|embedly|preview|monitor|curl|wget|python|httpclient|node-fetch|axios|go-http/i;

function isBot(agent){return typeof agent!=='string'||!agent.trim()||BOT_AGENT.test(agent);}

function validateView(input){
 const kind=input&&input.kind;
 if(!VIEW_KINDS.includes(kind))throw new APIError(400,'Unknown view kind');
 if(kind==='site'){if(input.cardId!==undefined&&input.cardId!=='')throw new APIError(400,'Site views take no card');return {kind,cardId:''};}
 if(typeof input.cardId!=='string'||!CARD_ID.test(input.cardId))throw new APIError(400,'Invalid card id');
 return {kind,cardId:input.cardId};
}

function viewRow(v,now=new Date()){const {kind,cardId}=validateView(v);return [now.toISOString(),kind,cardId];}

function emptyTally(){return {site:0,cards:{}};}

/* rows: the Views tab including its header row. Rows that do not look like
   ours are skipped rather than failing the whole page. */
function tallyViews(rows){
 const out=emptyTally();
 if(!rows||!rows.length)return out;
 if(JSON.stringify(rows[0])!==JSON.stringify(VIEW_HEADERS))throw new Error('Sheet header schema mismatch');
 for(const r of rows.slice(1)){
  const kind=r[1],id=r[2]||'';
  if(kind==='site'){out.site++;continue;}
  if(!VIEW_KINDS.includes(kind)||!CARD_ID.test(id))continue;
  const c=out.cards[id]||(out.cards[id]={views:0,previews:0,opens:0});
  if(kind==='card')c.views++;else if(kind==='preview')c.previews++;else c.opens++;
 }
 return out;
}

/* Small per-instance limiter so one client cannot flood the sheet. */
function rateLimiter({limit=40,windowMs=60000}={}){
 const hits=new Map();
 return function allow(key,now=Date.now()){
  if(hits.size>5000)hits.clear();
  const h=hits.get(key);
  if(!h||h.reset<=now){hits.set(key,{count:1,reset:now+windowMs});return true;}
  h.count++;return h.count<=limit;
 };
}

module.exports={VIEW_HEADERS,VIEW_KINDS,isBot,validateView,viewRow,tallyViews,emptyTally,rateLimiter};
