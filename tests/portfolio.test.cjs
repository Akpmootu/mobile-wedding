'use strict';
// Portfolio additions: anniversary games, App Store screenshots, real-chat reviews.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const d=require('../lib/domain');
const {validateCard,validateReview}=require('../lib/validation');
const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');

test('built-in game and reviews fold in once and stay editable by later sheet events',()=>{
 const twice=d.foldEvents([...d.BUILTIN_EVENTS,...d.BUILTIN_EVENTS,...d.seedEvents()]);
 assert.equal(twice.cards.filter(c=>c.id==='anniversary-dm7').length,1);
 assert.equal(twice.reviews.length,3);
 const game=twice.cards.find(c=>c.id==='anniversary-dm7');
 assert.equal(game.category,'Anniversary');assert.equal(game.url,'https://dm-anv7y.vercel.app/');assert.ok(game.screenshots.length>=3);
 const edited=d.foldEvents([...d.BUILTIN_EVENTS,d.event('patch','anniversary-dm7',{title:'Renamed'},null),d.event('review-delete','review-mai-jack',{},null),d.event('review-patch','review-beau-kim',{published:false},null)]);
 assert.equal(edited.cards[0].title,'Renamed');
 assert.deepEqual(edited.reviews.map(r=>[r.id,r.published]),[['review-beau-kim',false],['review-cherry-jame',true]]);
});

test('built-in content passes the same validation as admin input, and its images exist',()=>{
 for(const e of d.BUILTIN_EVENTS){
  const payload=e.payload;
  if(e.action==='create'){validateCard(payload,null);for(const img of [payload.cover,...payload.screenshots])assert.ok(fs.existsSync(path.join(__dirname,'../public',img)),img);}
  else{validateReview(payload,null);assert.ok(fs.existsSync(path.join(__dirname,'../public',payload.image)),payload.image);}
 }
});

test('cards accept Anniversary and up to eight local or uploaded screenshots only',()=>{
 const base={title:'Game',url:'https://example.com/',category:'Anniversary'};
 assert.deepEqual(validateCard(base,null).screenshots,[]);
 assert.equal(validateCard({...base,screenshots:['/assets/a.jpg','/api/media/00000000-0000-4000-8000-000000000000']},null).screenshots.length,2);
 for(const screenshots of [['https://evil.example/x.jpg'],['/assets/../x.jpg'],'/assets/a.jpg',Array(9).fill('/assets/a.jpg')])assert.throws(()=>validateCard({...base,screenshots},null),/screenshots/);
 assert.throws(()=>validateCard({...base,category:'Games'},null),/category/);
});

test('reviews need a name and a screenshot; unknown fields are refused',()=>{
 const ok=validateReview({name:'A & B',image:'/assets/review-beau-kim.jpg'},null);
 assert.equal(ok.published,true);assert.equal(ok.text,'');
 assert.throws(()=>validateReview({name:'',image:'/assets/a.jpg'},null));
 assert.throws(()=>validateReview({name:'A',image:'javascript:alert(1)'},null));
 assert.throws(()=>validateReview({name:'A',image:'/assets/a.jpg',rating:5},null));
 assert.throws(()=>validateReview({name:'A',image:'/assets/a.jpg',text:'x'.repeat(501)},null));
});

test('games are split out of the wedding gallery',()=>{
 const {splitCards,isGame}=require('../public/app.js');
 const cards=[{id:1,category:'Romance'},{id:2,category:'Anniversary'},{id:3,category:'Modern'}];
 const {weddings,games}=splitCards(cards);
 assert.deepEqual(weddings.map(c=>c.id),[1,3]);assert.deepEqual(games.map(c=>c.id),[2]);assert.equal(isGame(null),false);
});

test('admin screenshot list parses one path per line',()=>{
 const {parseScreenshots,CARD_CATEGORIES}=require('../public/admin.js');
 assert.deepEqual(parseScreenshots(' /assets/a.jpg \r\n\n/api/media/x\n'),['/assets/a.jpg','/api/media/x']);
 assert.ok(CARD_CATEGORIES.includes('Anniversary'));
});

test('portfolio page order: work first, then games and reviews, then pricing',()=>{
 const order=['id="collection"','id="games"','id="reviews"','id="pricing"','id="how-to-order"','id="contact"'].map(x=>html.indexOf(x));
 assert.ok(order.every(i=>i>0));assert.deepEqual([...order].sort((a,b)=>a-b),order);
 for(const id of ['games-list','reviews-list','detail-shots','detail-contact','stat-works','stat-views','stat-reviews'])assert.match(html,new RegExp(`id="${id}"`));
 assert.match(html,/<a href="#games" data-i18n="nav.games">/);
});
test('admin reorder moves one card and ignores moves past either end',()=>{const {moveItem}=require('../public/admin.js');assert.deepEqual(moveItem(['a','b','c','d'],3,0),['d','a','b','c']);assert.deepEqual(moveItem(['a','b','c'],0,1),['b','a','c']);assert.deepEqual(moveItem(['a','b'],0,-1),['a','b']);assert.deepEqual(moveItem(['a','b'],1,2),['a','b']);const list=['a','b'];moveItem(list,0,1);assert.deepEqual(list,['a','b'],'the input is not changed');});
