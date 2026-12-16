'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
test('hero offers exactly the two named canonical in-page preview buttons',()=>{
 const buttons=[...html.matchAll(/<button\b[^>]*data-hero-url="([^"]+)"[^>]*>([\s\S]*?)<\/button>/g)];
 assert.equal(buttons.length,2,'two hero preview buttons required');
 assert.deepEqual(buttons.map(b=>b[1]).sort(),['https://maijack-forever.netlify.app/','https://bkwedding.vercel.app/'].sort());
 for(const [url,name,asset,caption] of [['https://maijack-forever.netlify.app/','Mai &amp; Jack','/assets/card-3.jpg','Minimal Style'],['https://bkwedding.vercel.app/','Beau &amp; Kim','/assets/card-8.jpg','Modern Style']]){
  const b=buttons.find(b=>b[1]===url);assert.ok(b[0].includes(`aria-label="ดู ${name}"`));assert.ok(b[2].includes(asset));assert.ok(b[2].includes('fetchpriority="high"'));assert.ok(!b[2].includes('loading="lazy"'));assert.ok(b[2].includes(`hero-phone-caption">${caption}`));assert.match(b[2],/class="hero-screen"/);
 }
});
test('enhancements load after base styles and app; LINE uses saved-settings hook',()=>{
 assert.ok(html.indexOf('/enhancements.css')>html.indexOf('/styles.css'));
 assert.match(html,/<script defer src="\/app.js"><\/script><script defer src="\/motion.js"><\/script><script defer src="\/music.js"><\/script>/);
 assert.match(html,/<a[^>]*class="floating-contact"[^>]*data-contact[^>]*href="https:\/\/line.me\/ti\/p\/R8xclmk6fX"/);
 assert.match(html,/<img id="detail-poster"[^>]*hidden><iframe id="preview-frame" src="about:blank"/);
});
