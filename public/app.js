'use strict';
function filterCards(cards,{query='',category='',favoritesOnly=false,favorites=[]}={}) {
 const term=query.trim().toLocaleLowerCase();
 return cards.filter(c=>c.published!==false && c.published!==0 && (!category||c.category===category) && (!favoritesOnly||favorites.includes(String(c.id))) && (!term||[c.title,c.subtitle,c.category,c.description].filter(Boolean).join(' ').toLocaleLowerCase().includes(term)));
}
function safeHttpURL(value,base){if(typeof value!=='string'||!value.trim())return '';try{const u=new URL(value,base);return ['http:','https:'].includes(u.protocol)?u.href:'';}catch{return '';}}
const PREVIEW_PRESET=Object.freeze({diagonalInches:6.9,pixelWidth:1320,pixelHeight:2868,pixelRatio:3,cssWidth:440,cssHeight:956});
function previewLayout(url,width,height){let wix=false;try{wix=new URL(url).hostname.endsWith('.wixsite.com');}catch{}const canvasWidth=wix?980:PREVIEW_PRESET.cssWidth;const canvasHeight=canvasWidth*PREVIEW_PRESET.pixelHeight/PREVIEW_PRESET.pixelWidth;const scale=Math.max(0,Math.min(width/canvasWidth,height/canvasHeight));return {width:canvasWidth,height:canvasHeight,scale};}
// Anniversary games get their own section; everything else is a wedding invitation.
const GAME_CATEGORY='Anniversary';
const isGame=c=>c?.category===GAME_CATEGORY;
function splitCards(cards){return {weddings:cards.filter(c=>!isGame(c)),games:cards.filter(isGame)};}
function heroCardForURL(cards,url){return cards.find(c=>c.url===url&&c.published!==false&&c.published!==0)||null;}
// The admin's hero setting wins; the URL written in the page is only the fallback.
function heroCard(cards,setting,fallback){return (setting&&heroCardForURL(cards,setting))||heroCardForURL(cards,fallback);}
function publicSettings(settings={},base){return {brand:settings.brand??'MOBILE WEDDING INVITATION',tagline:settings.tagline??'ลิงก์เดียวจบ ครบเรื่องการ์ดแต่งงาน',contact_url:safeHttpURL(settings.contact_url??'https://line.me/ti/p/R8xclmk6fX',base),hero_url_1:safeHttpURL(settings.hero_url_1??'https://maijack-forever.netlify.app/',base),hero_title_1:settings.hero_title_1??'Minimal Style',hero_url_2:safeHttpURL(settings.hero_url_2??'https://bkwedding.vercel.app/',base),hero_title_2:settings.hero_title_2??'Modern Style',price_original:settings.price_original??'1,999',price_promo:settings.price_promo??'1,800'};}
// views.js is loaded before this file in the browser; without it the page simply shows no counts.
const MWV=typeof MWViews!=='undefined'?MWViews:typeof require==='function'?require('./views.js'):null;
const claimView=(...a)=>MWV?MWV.claimView(...a):false,rankViews=(...a)=>MWV?MWV.rankViews(...a):{};
if(typeof module!=='undefined') module.exports={heroCard,splitCards,isGame,filterCards,safeHttpURL,previewLayout,publicSettings,PREVIEW_PRESET,heroCardForURL,claimView,rankViews};
if(typeof document!=='undefined') document.addEventListener('DOMContentLoaded',()=>{
const $=s=>document.querySelector(s);
 const t=(key,params)=>typeof MWI18n!=='undefined'?MWI18n.t(key,params):key;
 const state={reviews:[],cards:[],category:'',query:'',favoritesOnly:false,favorites:[],active:null,opener:null,stats:null,ranks:{}};
 const viewStore=(()=>{try{return localStorage;}catch{return null;}})();
 function track(kind,cardId){if(viewStore&&!claimView(kind+':'+(cardId||''),Date.now(),viewStore))return false;try{fetch('/api/track',{method:'POST',credentials:'same-origin',keepalive:true,headers:{'content-type':'application/json'},body:JSON.stringify(cardId?{kind,cardId:String(cardId)}:{kind})}).catch(()=>{});}catch{}return true;}
 // Weddings and games are ranked apart, so a popular game never takes a wedding card's HOT slot.
 function rankAll(stats){const {weddings,games}=splitCards(state.cards);return {...rankViews(weddings,stats),...rankViews(games,stats)};}
 const fmt=n=>Number(n||0).toLocaleString();
 const eye='<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="1.8" d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.8" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
 function showSiteViews(){const p=document.querySelector('.footer-views');if(!p||!state.stats)return;$('#view-counter').textContent=fmt(state.stats.site);p.hidden=false;$('#stat-views').textContent=fmt(state.stats.site);}
 async function loadStats(){try{const r=await fetch('/api/stats',{credentials:'same-origin'});if(!r.ok)return;const stats=await r.json();if(!stats||typeof stats.site!=='number'||typeof stats.cards!=='object')return;state.stats=stats;state.ranks=rankAll(stats);showSiteViews();if(state.loaded)render();}catch{}}
 function bumpCardViews(id){if(!state.stats)return;const c=state.stats.cards[id]||(state.stats.cards[id]={views:0,previews:0,opens:0});c.views++;state.ranks=rankAll(state.stats);document.querySelectorAll('[data-views]').forEach(el=>{if(el.dataset.views===String(id))el.lastChild.textContent=' '+t('card.views',{count:fmt(c.views)});});}
 try{const saved=JSON.parse(localStorage.getItem('vow-favorites')||'[]');if(Array.isArray(saved))state.favorites=saved.map(String);}catch{}
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const safeURL=v=>safeHttpURL(v,location.origin);
 const cover=c=>safeURL(c.cover)||'';
 const phone=(c,extra='')=>`<div class="phone ${extra}"><div class="phone-screen">${cover(c)?`<img src="${esc(cover(c))}" alt="${esc(t('card.cover',{title:c.title}))}" loading="lazy" decoding="async">`:`<span class="no-cover">${esc(t('card.noCover'))}</span>`}<span class="island" aria-hidden="true"></span></div></div>`;
 function notice(text){$('#toast').textContent=text;$('#toast').classList.add('visible');clearTimeout(notice.timer);notice.timer=setTimeout(()=>$('#toast').classList.remove('visible'),3000);}
 function toggleFavorite(id){id=String(id);state.favorites=state.favorites.includes(id)?state.favorites.filter(x=>x!==id):[...state.favorites,id];try{localStorage.setItem('vow-favorites',JSON.stringify(state.favorites));}catch{notice(t('notice.favoritesBlocked'));}render();if(state.active)updateFavorite();}
 function updateFavorite(){const saved=state.favorites.includes(String(state.active.id));$('#detail-favorite').textContent=t(saved?'detail.saved':'detail.save');$('#detail-favorite').setAttribute('aria-pressed',saved);}
 const weddings=()=>splitCards(state.cards).weddings;
 const views=c=>state.stats?`<p class="card-views" data-views="${esc(c.id)}">${eye}<span> ${esc(t('card.views',{count:fmt(state.ranks[c.id]?.views)}))}</span></p>`:'';
 const badge=c=>state.ranks[c.id]?.hot?`<span class="view-badge${state.ranks[c.id].top?' top':''}">${esc(t(state.ranks[c.id].top?'card.popular':'card.hot'))}</span>`:'';
 function renderStats(){$('#stat-works').textContent=fmt(state.cards.length);$('#stat-reviews').textContent=fmt(state.reviews.length);if(state.stats)$('#stat-views').textContent=fmt(state.stats.site);}
 // App Store style: an icon row with a preview button, then a strip of screenshots.
 function renderGames(){const games=splitCards(state.cards).games;$('#games').hidden=games.length===0;$('#games-list').innerHTML=games.map(c=>{const shots=(Array.isArray(c.screenshots)&&c.screenshots.length?c.screenshots:[c.cover]).map(safeURL).filter(Boolean);return `<article class="game-card"><div class="game-head"><button class="game-icon" data-open="${esc(c.id)}" aria-label="${esc(t('card.view',{title:c.title}))}">${cover(c)?`<img src="${esc(cover(c))}" alt="" loading="lazy" decoding="async">`:''}</button><div class="game-title"><h3><button data-open="${esc(c.id)}">${esc(c.title)}</button></h3><p>${esc(c.subtitle||t('games.label'))}</p>${views(c)}</div>${badge(c)}<button class="button champagne game-open" data-open="${esc(c.id)}">${esc(t('games.open'))} <span>↗</span></button></div><div class="game-shots" role="list" aria-label="${esc(t('games.shots',{title:c.title}))}">${shots.map((src,i)=>`<button class="game-shot" role="listitem" data-open="${esc(c.id)}" aria-label="${esc(t('detail.shot',{n:i+1,title:c.title}))}"><img src="${esc(src)}" alt="" loading="lazy" decoding="async"></button>`).join('')}</div>${c.description?`<p class="game-description">${esc(c.description)}</p>`:''}</article>`;}).join('');}
 function renderReviews(){$('#reviews').hidden=state.reviews.length===0;$('#reviews-list').innerHTML=state.reviews.map(r=>{const src=safeURL(r.image);return `<figure class="review-card">${src?`<a class="review-shot" href="${esc(src)}" target="_blank" rel="noopener"><img src="${esc(src)}" alt="${esc(t('reviews.alt',{name:r.name}))}" loading="lazy" decoding="async"></a>`:''}<figcaption><strong>${esc(r.name)}</strong>${r.text?`<span>${esc(r.text)}</span>`:''}</figcaption></figure>`;}).join('');renderStats();}
 async function loadReviews(){try{const r=await fetch('/api/reviews',{credentials:'same-origin'});if(!r.ok)return;const list=await r.json();if(!Array.isArray(list))return;state.reviews=list.filter(x=>x&&x.published!==false&&typeof x.name==='string').sort((a,b)=>(a.sort_order||0)-(b.sort_order||0));renderReviews();}catch{}}
 function render(){
  const all=weddings(),cards=filterCards(all,state);$('#result-count').textContent=t(cards.length===1?'collection.countOne':'collection.count',{count:cards.length});$('#total-count').textContent=all.length;
  $('#favorites-count').textContent=state.cards.filter(c=>state.favorites.includes(String(c.id))).length;
  $('#gallery').innerHTML=cards.map((c,i)=>`<article class="gallery-card"><div class="card-stage"><button class="cover-button" data-open="${esc(c.id)}" aria-label="${esc(t('card.view',{title:c.title}))}">${phone(c,'gallery-phone')}</button>${badge(c)}<button class="heart ${state.favorites.includes(String(c.id))?'saved':''}" data-favorite="${esc(c.id)}" aria-label="${esc(t('card.save',{title:c.title}))}" aria-pressed="${state.favorites.includes(String(c.id))}">${state.favorites.includes(String(c.id))?'♥':'♡'}</button></div><div class="card-caption"><div><h3><button data-open="${esc(c.id)}">${esc(c.title)}</button></h3><p>${esc(c.subtitle||c.category||'Wedding invitation')}</p>${views(c)}</div><span class="card-number">${String(i+1).padStart(2,'0')}</span></div></article>`).join('');
  $('#empty').hidden=cards.length>0;$('#empty-message').textContent=t(state.favoritesOnly?'collection.emptyFavorites':'collection.emptySearch');
  document.querySelectorAll('[data-category]').forEach(b=>{const active=b.dataset.category===state.category;b.classList.toggle('active',active);b.setAttribute('aria-pressed',active);});
  $('#nav-explore').classList.toggle('active',!state.favoritesOnly);$('#nav-favorites').classList.toggle('active',state.favoritesOnly);
  renderGames();renderStats();
 }
 function renderFeature(){const list=weddings();const c=list.find(c=>c.featured)||list[0];if(!c){$('#featured').hidden=true;return;}$('#featured').hidden=false;$('#featured').innerHTML=`<div class="feature-copy"><p class="eyebrow"><span class="tiny-star">✧</span> THE EDITOR'S PICK</p><h2>For the beginning<br>of <em>your forever.</em></h2><p class="feature-description">${esc(c.description||c.subtitle||t('card.featureFallback'))}</p><div class="feature-actions"><button class="button champagne" data-open="${esc(c.id)}">${esc(t('card.explore',{title:c.title}))} <span>↗</span></button><span class="feature-category">${esc(c.category)}</span></div><span class="feature-note">A LITTLE PREVIEW. A LASTING IMPRESSION.</span></div><button class="feature-visual" data-open="${esc(c.id)}" aria-label="${esc(t('card.view',{title:c.title}))}"><svg class="handheld-mockup" viewBox="180 35 1180 995" aria-hidden="true" focusable="false">
 <defs><clipPath id="handheld-screen"><path d="M374 221L553 132Q599 107 644 151L1226 729Q1279 777 1224 813L1082 898Q1035 925 990 878L378 285Q337 243 374 221Z"/></clipPath></defs>
 <image href="/assets/burgundy-handheld.png" width="1600" height="1067"/>
 <g clip-path="url(#handheld-screen)">
  <rect x="335" y="118" width="928" height="802" fill="#f8eee3"/>
  ${cover(c)?`<image href="${esc(cover(c))}" width="440" height="956" transform="matrix(.647 -.335 .693 .696 339 235)" preserveAspectRatio="xMidYMid slice"/>`:''}
  <path d="M461 194L494 176Q509 166 523 181Q533 192 524 198L486 217Q474 223 463 212Q453 201 461 194Z" fill="#100e11"/>
 </g>
</svg><span class="feature-label">${esc(c.title)} <span>— SELECTED INVITATION</span></span></button>`;}
 const poster=$('#detail-poster');
 const frame=$('#preview-frame');
 function fitPreview(){
  if(frame.style.display!=='block')return;
  const screen=frame.parentElement;
  const layout=previewLayout(frame.dataset.previewUrl,screen.clientWidth,screen.clientHeight);
  frame.style.width=layout.width+'px';
  frame.style.height=layout.height+'px';
  frame.style.transform='scale('+layout.scale+')';
 }
 if(typeof ResizeObserver==='function')new ResizeObserver(fitPreview).observe(frame.parentElement);
 function showPoster(c){
  const source=cover(c);
  poster.hidden=!source;
  if(source)poster.src=source;
  else poster.removeAttribute('src');
 }
 function showShots(c){const shots=(Array.isArray(c.screenshots)?c.screenshots:[]).map(safeURL).filter(Boolean);$('#detail-shots').hidden=shots.length===0;$('#detail-shots-row').innerHTML=shots.map((src,i)=>`<img src="${esc(src)}" alt="${esc(t('detail.shot',{n:i+1,title:c.title}))}" loading="lazy" decoding="async">`).join('');}
 function clearPreview(){const frame=$('#preview-frame');if(frame){frame.src='about:blank';frame.style.display='none';}}
 function openCard(id,push=true){const c=state.cards.find(c=>String(c.id)===String(id));if(!c){if(push)notice(t('notice.notFound'));return;}state.active=c;if(track('card',c.id))bumpCardViews(String(c.id));if(!$('#detail-dialog').open)state.opener=document.activeElement;clearPreview();showPoster(c);$('#preview-status').textContent='';$('#detail-title').textContent=c.title;$('#detail-subtitle').textContent=c.subtitle||'';$('#detail-description').textContent=c.description||t('detail.noDescription');$('#detail-category').textContent=isGame(c)?t('games.label'):c.category||'—';showShots(c);$('#detail-url').textContent=safeURL(c.url);$('#original-link').href=safeURL(c.url)||'#';const pf=$('#preview-frame');if(pf){pf.src='about:blank';pf.style.display='none';pf.dataset.previewUrl=safeURL(c.url)||'';}updateFavorite();if(!$('#detail-dialog').open){$('#detail-dialog').showModal();document.body.classList.add('modal-open');}if(push){const u=new URL(location.href);u.searchParams.set('card',c.id);history.pushState({vowDialog:true},'',u);}}
 function dismiss(){clearPreview();if($('#detail-dialog').open)$('#detail-dialog').close();state.active=null;document.body.classList.remove('modal-open');if(state.opener?.isConnected)state.opener.focus();else{const id=state.opener?.dataset.open;const match=[...document.querySelectorAll('[data-open]')].find(el=>el.dataset.open===id);(match||$('#nav-explore')).focus();}}
 function closeCard(){if(history.state?.vowDialog){history.back();}else{const u=new URL(location.href);u.searchParams.delete('card');history.replaceState(null,'',u);dismiss();}}
 document.addEventListener('click',e=>{if(e.target.closest('.mobile-menu a'))$('.mobile-menu').open=false;const open=e.target.closest('[data-open]');const fav=e.target.closest('[data-favorite]');if(open)openCard(open.dataset.open);if(fav)toggleFavorite(fav.dataset.favorite);});
 $('#search').addEventListener('input',e=>{state.query=e.target.value;render();});
 $('#categories').addEventListener('click',e=>{const b=e.target.closest('[data-category]');if(b){state.category=b.dataset.category;render();}});
 function nav(favorites){state.favoritesOnly=favorites;$('#collection-heading').textContent=favorites?'Saved for your story':'The collection';$('#collection-kicker').textContent=favorites?t('collection.savedKicker'):'FIND YOUR KIND OF FOREVER';render();}
 $('#nav-explore').onclick=()=>nav(false);$('#nav-favorites').onclick=()=>nav(true);$('#reset-filters').onclick=()=>{state.category='';state.query='';$('#search').value='';nav(false);};
 $('#close-dialog').onclick=closeCard;$('#detail-dialog').addEventListener('cancel',e=>{e.preventDefault();closeCard();});$('#detail-dialog').addEventListener('click',e=>{if(e.target===$('#detail-dialog'))closeCard();});
 $('#detail-favorite').onclick=()=>toggleFavorite(state.active.id);
 $('#original-link').addEventListener('click',()=>{if(state.active)track('original',state.active.id);});
 $('#copy-link').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);notice(t('notice.copied'));}catch{notice(t('notice.copyFailed'));}};
 $('#live-preview').onclick=()=>{const pf=$('#preview-frame');const u=pf.dataset.previewUrl;if(!u){notice(t('notice.noPreview'));return;}pf.src=u;pf.style.display='block';fitPreview();poster.hidden=true;if(state.active)track('preview',state.active.id);$('#preview-status').textContent=t('detail.opening');};
 window.addEventListener('popstate',()=>{const id=new URL(location.href).searchParams.get('card');if(id)openCard(id,false);else dismiss();});
 async function load(){ $('#load-state').hidden=false;$('#load-state').textContent=t('collection.gathering');$('#retry').hidden=true;
  try{const responses=await Promise.all([fetch('/api/cards',{credentials:'same-origin'}),fetch('/api/settings',{credentials:'same-origin'})]);if(!responses[0].ok)throw Error('cards');const cards=await responses[0].json();if(!Array.isArray(cards))throw Error('format');state.cards=filterCards(cards).sort((a,b)=>(a.sort_order||0)-(b.sort_order||0));let settings={};if(responses[1].ok)settings=await responses[1].json();const display=publicSettings(settings,location.origin);document.querySelectorAll('[data-brand]').forEach(el=>el.textContent=display.brand);$('#tagline').textContent=display.tagline;document.querySelectorAll('[data-tagline]').forEach(el=>el.textContent=display.tagline);document.querySelectorAll('[data-contact]').forEach(el=>{el.hidden=!display.contact_url;el.href=display.contact_url;});
document.querySelectorAll('[data-price-original]').forEach(el=>el.textContent=display.price_original);document.querySelectorAll('[data-price-promo]').forEach(el=>el.textContent=display.price_promo);
  document.querySelectorAll('[data-hero-url]').forEach((button,i)=>{const n=i===0?1:2;const card=heroCard(state.cards,display['hero_url_'+n],button.dataset.heroUrl);const title=display['hero_title_'+n]||card?.title||'';const caption=button.querySelector('.hero-phone-caption');if(caption)caption.innerHTML=esc(title)+' <span aria-hidden="true">↗</span>';button.dataset.heroTitle=title;button.disabled=!card;if(card){button.dataset.heroUrl=card.url;button.dataset.open=String(card.id);button.dataset.heroCard=card.title;const screen=button.querySelector('.hero-screen'),src=safeURL(card.cover);if(screen&&src){const attr=screen.tagName.toLowerCase()==='img'?'src':'href';if(screen.getAttribute(attr)!==src&&new URL(screen.getAttribute(attr)||'',location.origin).href!==src)screen.setAttribute(attr,src);}}else{delete button.dataset.open;delete button.dataset.heroCard;}});
  const cats=[...new Set(weddings().map(c=>c.category).filter(Boolean))];$('#categories').innerHTML=`<button class="pill active" data-category="" aria-pressed="true" data-i18n="collection.all">${esc(t('collection.all'))}</button>`+cats.map(c=>`<button class="pill" data-category="${esc(c)}" aria-pressed="false">${esc(c)}</button>`).join('');heroLabels();renderFeature();state.ranks=rankAll(state.stats);render();$('#load-state').hidden=true;state.loaded=true;if(!state.stats)loadStats();const id=new URL(location.href).searchParams.get('card');if(id)openCard(id,false);
  }catch{$('#load-state').textContent=t('collection.loadError');$('#retry').hidden=false;$('#empty').hidden=true;}}
 function heroLabels(){document.querySelectorAll('[data-hero-url]').forEach(button=>{const title=button.dataset.heroCard||button.dataset.heroTitle||button.querySelector('.hero-phone-caption')?.textContent.replace('↗','').trim();if(!title)return;button.setAttribute('aria-label',t('card.view',{title}));const img=button.querySelector('img.hero-screen');if(img)img.setAttribute('alt',t('card.heroCover',{title}));});}
 // Text from the dictionary is swapped by i18n.js; copy built here is rebuilt in the new language.
 window.addEventListener('mw:languagechange',()=>{heroLabels();renderReviews();if(state.loaded){renderFeature();render();}else if(!$('#retry').hidden)$('#load-state').textContent=t('collection.loadError');else $('#load-state').textContent=t('collection.gathering');if(state.active){updateFavorite();if($('#preview-status').textContent)$('#preview-status').textContent=t('detail.opening');}});
 $('#retry').onclick=load;track('site');load();loadReviews();
});
