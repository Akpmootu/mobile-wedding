'use strict';
/* The price changes month to month from the admin page, but search engines keep
   whatever the title, descriptions and structured data said when they last
   crawled. So those must never state a price; the page body carries it. */
const {test}=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
const {messages}=require('../public/i18n.js');
const PRICE=/\d[\d,]*\s*(บาท|THB)|THB\s*\d|\b\d{1,2},\d{3}\b/;

test('search snippets and share cards carry no fixed price',()=>{
 const head=html.slice(0,html.indexOf('</head>'));
 const texts=[...head.matchAll(/<title>([^<]*)<\/title>|<meta [^>]*content="([^"]*)"/g)].map(m=>m[1]??m[2]);
 assert.ok(texts.length>=5);
 for(const text of texts)assert.doesNotMatch(text,PRICE,text);
 for(const lang of ['th','en'])for(const key of ['meta.title','meta.description'])assert.doesNotMatch(messages[lang][key],PRICE,`${lang} ${key}`);
});

test('structured data offers no price that could go stale',()=>{
 const ld=JSON.parse(html.match(/<script type="application\/ld\+json">([^<]*)<\/script>/)[1]);
 assert.doesNotMatch(JSON.stringify(ld),/"price"|"offers"/);
});

test('the visible package price is still in the page body for settings to update',()=>{
 assert.match(html,/data-price-promo>[\d,]+</);assert.match(html,/data-price-original>[\d,]+</);
});
