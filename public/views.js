'use strict';
/* Shared by the public page and the admin page: per-browser view de-duplication
   and the popularity ranking behind the HOT badges. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MWViews = api;
})(typeof self !== 'undefined' ? self : this, function () {
// View counting: one count per browser per kind/card every 30 minutes.
const VIEW_WINDOW_MS=30*60*1000,HOT_MIN_VIEWS=5;
function claimView(key,now,storage){let log={};try{log=JSON.parse(storage.getItem('mw-viewed')||'{}')||{};}catch{}for(const k of Object.keys(log))if(!(now-log[k]<VIEW_WINDOW_MS))delete log[k];if(Object.hasOwn(log,key))return false;log[key]=now;try{storage.setItem('mw-viewed',JSON.stringify(log));}catch{}return true;}
// Rank by card views, then by previews/original opens, then the admin's order. HOT needs a few real views.
function rankViews(cards,stats){const list=cards.map(c=>{const s=stats?.cards?.[c.id]||{};return {id:String(c.id),views:s.views||0,interest:(s.previews||0)+(s.opens||0),order:c.sort_order||0};}).sort((a,b)=>b.views-a.views||b.interest-a.interest||a.order-b.order);const out={};list.forEach((x,i)=>{out[x.id]={views:x.views,rank:i+1,top:i===0&&x.views>=HOT_MIN_VIEWS,hot:i<3&&x.views>=HOT_MIN_VIEWS};});return out;}
return {claimView,rankViews,VIEW_WINDOW_MS,HOT_MIN_VIEWS};
});
