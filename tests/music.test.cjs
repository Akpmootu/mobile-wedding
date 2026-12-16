'use strict';
// Background music: a hidden 1x1 YouTube player that starts muted and is unmuted by the
// first visitor gesture. These doubles exercise public/music.js, not real YouTube playback.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const SOURCE = fs.readFileSync(path.join(__dirname, '../public/music.js'), 'utf8');

function boot({ api = true, loading = false, paused = false, storageThrows = false, playerThrows = false, previousReady = null } = {}) {
  const calls = [];
  const appended = { body: [], head: [] };
  const docListeners = {};
  let options = null, created = 0;

  class Element {
    constructor(tag) { this.tagName = tag.toUpperCase(); this.style = {}; this.attributes = {}; this.listeners = {}; }
    setAttribute(name, value) { this.attributes[name] = String(value); }
    getAttribute(name) { return name in this.attributes ? this.attributes[name] : null; }
    addEventListener(type, fn, opts) { (this.listeners[type] ||= []).push({ fn, once: Boolean(opts?.once) }); }
    dispatch(type) { const list = this.listeners[type] || []; this.listeners[type] = list.filter(l => !l.once); list.forEach(l => l.fn({ type })); }
  }
  const iframe = new Element('iframe');
  iframe.setAttribute('allow', 'encrypted-media; picture-in-picture;');
  const player = {
    getIframe: () => iframe,
    unMute: () => calls.push('unMute'),
    playVideo: () => calls.push('playVideo')
  };
  const YT = {
    Player: function (id, opts) {
      created++;
      if (playerThrows) throw new Error('embed blocked');
      options = { id, ...opts };
      return player;
    }
  };
  const document = {
    readyState: loading ? 'loading' : 'complete',
    createElement: tag => new Element(tag),
    body: { append: el => appended.body.push(el) },
    head: { append: el => appended.head.push(el) },
    addEventListener(type, fn, opts) { (docListeners[type] ||= []).push({ fn, once: Boolean(opts?.once) }); },
    fire(type) { const list = docListeners[type] || []; docListeners[type] = list.filter(l => !l.once); list.forEach(l => l.fn({ type })); }
  };
  const window = {
    location: { origin: 'https://mobile-wedding-th.vercel.app' },
    sessionStorage: { getItem: key => { if (storageThrows) throw new Error('blocked'); return key === 'wedding-music-paused' && paused ? '1' : null; } },
    onYouTubeIframeAPIReady: previousReady
  };
  if (api) window.YT = YT;
  vm.runInNewContext(SOURCE, { window, document });
  return {
    window, document, appended, calls, iframe, player, YT, docListeners,
    get options() { return options; }, get created() { return created; },
    ready() { options.events.onReady({ target: player }); },
    gesture(type = 'click') { document.fire(type); }
  };
}

test('mounts one hidden, off-screen 1x1 node that assistive tech ignores', () => {
  const m = boot();
  assert.equal(m.appended.body.length, 1);
  const node = m.appended.body[0];
  assert.equal(node.id, 'wedding-bg-music');
  assert.deepEqual({ ...node.style }, { position: 'fixed', left: '-9999px', top: '-9999px', width: '1px', height: '1px', overflow: 'hidden' });
  assert.equal(node.getAttribute('aria-hidden'), 'true');
});

test('creates a muted, looping, autoplaying player for the chosen song when YouTube is already loaded', () => {
  const m = boot();
  assert.equal(m.created, 1);
  assert.equal(m.appended.head.length, 0, 'no second API script');
  assert.equal(m.options.id, 'wedding-bg-music');
  assert.equal(m.options.videoId, 'ULQVcDUJjvM');
  assert.deepEqual([m.options.width, m.options.height], [1, 1]);
  const v = m.options.playerVars;
  assert.equal(v.autoplay, 1); assert.equal(v.muted, 1); assert.equal(v.loop, 1); assert.equal(v.playlist, 'ULQVcDUJjvM');
  assert.equal(v.playsinline, 1); assert.equal(v.controls, 0); assert.equal(v.origin, 'https://mobile-wedding-th.vercel.app');
});

test('loads the API script once and keeps an existing onYouTubeIframeAPIReady callback', () => {
  const prior = [];
  const m = boot({ api: false, previousReady: (...a) => prior.push(a) });
  assert.equal(m.appended.head.length, 1);
  const script = m.appended.head[0];
  assert.equal(script.src, 'https://www.youtube.com/iframe_api');
  assert.equal(m.created, 0, 'waits for the API');
  m.window.YT = m.YT;
  m.window.onYouTubeIframeAPIReady('arg');
  assert.deepEqual(prior, [['arg']]);
  assert.equal(m.created, 1);
});

test('a throwing earlier callback still lets the player start', () => {
  const m = boot({ api: false, previousReady: () => { throw new Error('other widget'); } });
  m.window.YT = m.YT;
  assert.throws(() => m.window.onYouTubeIframeAPIReady(), /other widget/);
  assert.equal(m.created, 1);
});

test('a failed API script never creates a player', () => {
  const m = boot({ api: false });
  m.appended.head[0].dispatch('error');
  m.window.YT = m.YT;
  m.window.onYouTubeIframeAPIReady();
  assert.equal(m.created, 0);
});

test('waits for DOMContentLoaded while the page is still loading', () => {
  const m = boot({ loading: true });
  assert.equal(m.created, 0);
  m.document.fire('DOMContentLoaded');
  assert.equal(m.created, 1);
});

test('ready grants autoplay to the iframe and starts playback unless the visitor paused it', () => {
  const m = boot();
  m.ready();
  assert.equal(m.iframe.getAttribute('allow'), 'encrypted-media; picture-in-picture; autoplay');
  assert.deepEqual(m.calls, ['unMute', 'playVideo']);

  const paused = boot({ paused: true });
  paused.ready();
  assert.equal(paused.iframe.getAttribute('allow'), 'encrypted-media; picture-in-picture; autoplay');
  assert.deepEqual(paused.calls, [], 'a saved pause is respected on load');
});

test('an iframe without an allow list gets autoplay alone', () => {
  const m = boot();
  delete m.iframe.attributes.allow;
  m.ready();
  assert.equal(m.iframe.getAttribute('allow'), 'autoplay');
});

test('blocked session storage falls back to playing', () => {
  const m = boot({ storageThrows: true });
  m.ready();
  assert.deepEqual(m.calls, ['unMute', 'playVideo']);
});

test('the first click or key unmutes once, and only after the player is ready', () => {
  const early = boot();
  early.gesture('click');
  assert.deepEqual(early.calls, [], 'a gesture before ready does nothing');

  const m = boot({ paused: true });
  m.ready();
  m.gesture('click');
  assert.deepEqual(m.calls, ['unMute', 'playVideo']);
  m.gesture('click');
  assert.deepEqual(m.calls, ['unMute', 'playVideo'], 'the click listener runs once');
  m.gesture('keydown');
  assert.deepEqual(m.calls, ['unMute', 'playVideo', 'unMute', 'playVideo'], 'keydown has its own one-shot listener');
});

test('reaching PLAYING unmutes; other states do not', () => {
  const m = boot({ paused: true });
  m.ready();
  m.options.events.onStateChange({ data: 2 });
  assert.deepEqual(m.calls, []);
  m.options.events.onStateChange({ data: 1 });
  assert.deepEqual(m.calls, ['unMute']);
});

test('embed errors and a throwing constructor stop every later play attempt', () => {
  const m = boot();
  m.ready();
  m.calls.length = 0;
  m.options.events.onError();
  m.gesture('click');
  assert.deepEqual(m.calls, []);

  const broken = boot({ playerThrows: true });
  broken.gesture('click');
  assert.equal(broken.created, 1);
  assert.deepEqual(broken.calls, []);
});
