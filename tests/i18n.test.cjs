'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const html = readFileSync(join(__dirname, '../public/index.html'), 'utf8');
const language = () => require('../public/i18n.js');

test('Thai and English dictionaries cover the same keys', () => {
  const {th, en} = language().messages;
  assert.ok(Object.keys(th).length);
  assert.deepEqual(Object.keys(th).sort(), Object.keys(en).sort());
});

test('the dictionaries cover text, attributes and dynamic copy', () => {
  const keys = [...html.matchAll(/data-i18n="([^"]+)"/g)].map(m => m[1]);
  assert.ok(keys.includes('hero.subtitle'));
  for (const [, bindings] of html.matchAll(/data-i18n-attr="([^"]+)"/g)) {
    for (const binding of bindings.split(/\s+/)) keys.push(binding.split(':')[1]);
  }
  const app = readFileSync(join(__dirname, '../public/app.js'), 'utf8');
  for (const [, key] of app.matchAll(/\bt\('([^']+)'/g)) keys.push(key);
  for (const key of keys) assert.ok(Object.hasOwn(language().messages.th, key), key);
});

test('Thai is the default, a valid link wins over storage, and invalid choices are ignored', () => {
  const {resolveLanguage} = language();
  assert.equal(resolveLanguage(''), 'th');
  assert.equal(resolveLanguage('?lang=en', 'th'), 'en');
  assert.equal(resolveLanguage('?lang=th', 'en'), 'th');
  assert.equal(resolveLanguage('?lang=other', 'en'), 'en');
  assert.equal(resolveLanguage('', 'other'), 'th');
});

test('the saved theme is applied before styles, even with a different system preference', () => {
  const match = html.match(/<script id="initial-theme">([\s\S]*?)<\/script>/);
  assert.ok(match && match.index < html.indexOf('rel="stylesheet"'));
  const vm = require('node:vm');
  for (const [stored, system, expected] of [['dark', false, 'dark'], ['light', true, 'light'], [null, true, 'dark'], ['invalid', false, 'light'], ['blocked', true, 'dark']]) {
    const document = {documentElement: {dataset: {}}};
    vm.runInNewContext(match[1], {document, matchMedia: () => ({matches: system}), localStorage: {getItem() {
      if (stored === 'blocked') throw Error('Storage unavailable');
      return stored;
    }}});
    assert.equal(document.documentElement.dataset.theme, expected);
  }
});

// A minimal page: every data-i18n element from index.html with its Thai text.
function bootPage(search, stored = null) {
  const vm = require('node:vm');
  const decode = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"');
  const elements = [...html.matchAll(/<(\w+)([^>]*?)\sdata-i18n="([^"]+)"([^>]*)>([\s\S]*?)<\/\1>/g)].map(m => ({
    dataset: {i18n: m[3]}, value: m[5], initial: m[5],
    set textContent(v) { this.value = v; }, set innerHTML(v) { this.value = v; }
  }));
  const attributes = [...html.matchAll(/<\w+([^>]*?)data-i18n-attr="([^"]+)"([^>]*)>/g)].map(m => {
    const el = {dataset: {i18nAttr: m[2]}, attrs: {}, setAttribute(name, value) { this.attrs[name] = value; }};
    for (const [, name, value] of (m[1] + m[3]).matchAll(/([\w-]+)="([^"]*)"/g)) el.attrs[name] = decode(value);
    return el;
  });
  const description = {content: '', setAttribute(name, value) { this.content = value; }};
  const events = [];
  const document = {
    documentElement: {lang: 'th'}, title: 'Thai title',
    querySelector: selector => selector === 'meta[name="description"]' ? description : null,
    querySelectorAll: selector => selector === '[data-i18n]' ? elements : selector === '[data-i18n-attr]' ? attributes : [],
    addEventListener() {}
  };
  const window = {
    document, location: {search, href: 'https://mobile-wedding-th.vercel.app/' + search},
    localStorage: {getItem: () => stored, setItem() {}}, history: {replaceState() {}},
    dispatchEvent: event => events.push(event.type)
  };
  window.self = window;
  vm.runInNewContext(readFileSync(join(__dirname, '../public/i18n.js'), 'utf8'), {self: window, URL, URLSearchParams, CustomEvent: class { constructor(type) { this.type = type; } }});
  return {document, elements, attributes, description, events, api: window.MWI18n};
}

test('a visit without ?lang stays Thai and leaves the server HTML untouched, even if the browser prefers English', () => {
  const page = bootPage('');
  assert.equal(page.api.language(), 'th');
  assert.equal(page.document.documentElement.lang, 'th');
  assert.equal(page.document.title, 'Thai title');
  for (const el of page.elements) assert.equal(el.value, el.initial, el.dataset.i18n);
});

test('?lang=en switches the page, its title, description and attributes to English', () => {
  const {en} = language().messages;
  const page = bootPage('?lang=en');
  assert.equal(page.document.documentElement.lang, 'en');
  assert.equal(page.document.title, en['meta.title']);
  assert.equal(page.description.content, en['meta.description']);
  for (const el of page.elements) {
    assert.equal(el.value, en[el.dataset.i18n], el.dataset.i18n);
  }
  for (const el of page.attributes) {
    for (const binding of el.dataset.i18nAttr.split(/\s+/)) {
      const [attr, key] = binding.split(':');
      assert.equal(el.attrs[attr], en[key], key);
    }
  }
  assert.ok(page.events.includes('mw:languagechange'));
  assert.equal(bootPage('', 'en').api.language(), 'en', 'a saved choice is restored');
});

test('the Thai dictionary matches the server HTML, so switching back restores the same page', () => {
  const {th} = language().messages;
  const decode = s => s.replace(/&amp;/g, '&');
  for (const [, , , key, , content] of html.matchAll(/<(\w+)([^>]*?)\sdata-i18n="([^"]+)"([^>]*)>([\s\S]*?)<\/\1>/g)) {
    assert.equal(content, th[key], key);
  }
  for (const [, before, bindings, after] of html.matchAll(/<\w+([^>]*?)data-i18n-attr="([^"]+)"([^>]*)>/g)) {
    for (const binding of bindings.split(/\s+/)) {
      const [attr, key] = binding.split(':');
      const value = (before + after).match(new RegExp(`\\s${attr}="([^"]*)"`));
      assert.ok(value, `${attr} for ${key}`);
      assert.equal(decode(value[1]), th[key], key);
    }
  }
  assert.ok(html.includes(`<title>${th['meta.title']}</title>`));
  assert.ok(html.includes(`<meta name="description" content="${th['meta.description']}">`));
});

test('the server HTML stays Thai and keeps its search metadata', () => {
  assert.match(html, /<html lang="th">/);
  assert.ok(html.includes('<meta name="google-site-verification" content="-1sIZEoHPSYtsyaokq2jh8d70uPPrVBkB53avn5woDE">'));
  assert.ok(html.includes('<link rel="canonical" href="https://mobile-wedding-th.vercel.app/">'));
  const jsonLd = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(jsonLd);
  assert.equal(JSON.parse(jsonLd[1])['@graph'][0].inLanguage, 'th');
});

test('language and theme controls are buttons with accessible state on desktop and in the mobile menu', () => {
  const groups = [...html.matchAll(/<div class="site-prefs ([\w-]+)">([\s\S]*?)<\/svg><\/span><\/button><\/div>/g)];
  assert.deepEqual(groups.map(g => g[1]), ['header-prefs', 'menu-prefs']);
  for (const [, , markup] of groups) {
    assert.match(markup, /role="group"[^>]*data-i18n-attr="aria-label:prefs.language"/);
    assert.match(markup, /<button type="button" data-lang-option="th" aria-pressed="true">TH/);
    assert.match(markup, /<button type="button" data-lang-option="en" aria-pressed="false">EN/);
    assert.match(markup, /<button type="button" class="theme-toggle" data-theme-toggle aria-label="เปลี่ยนเป็นธีมมืด">/);
    assert.ok(!/[\u{1F300}-\u{1FAFF}☀-⛿]/u.test(markup), 'icons are SVG, not emoji');
  }
  const css = readFileSync(join(__dirname, '../public/invitation.css'), 'utf8');
  assert.match(css, /\.lang-switch button \{[^}]*min-width: 44px; min-height: 44px/);
  assert.match(css, /\.theme-toggle \{[^}]*width: 50px; height: 50px/);
  assert.match(css, /\[data-theme="dark"\] \.wedding-page \{[^}]*--bg: #1a1214;[^}]*--text: #f5ece6;[^}]*--wine: #e3a3b1;[^}]*--on-wine: #2b1b1e;/);
});
