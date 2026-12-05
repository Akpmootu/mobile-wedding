'use strict';
/* Progressive enhancement only: nothing is hidden in the stylesheet or DOM.
   Visual rules live in /motion.css; every effect here is skipped for prefers-reduced-motion. */
const STAGGER_STEP = 60, STAGGER_MAX = 360, COUNT_DURATION = 800;
function claimFirstVisit(storage) {
 try {
  if (!storage || storage.getItem('wedding-motion-seen')) return false;
  storage.setItem('wedding-motion-seen', '1');
  return true;
 } catch { return false; }
}
function entranceFrames(baseTransform = 'none', phone = false) {
 const base = baseTransform === 'none' ? '' : baseTransform;
 return [
  {opacity: phone ? 0.45 : 0.3, transform: `translateY(${phone ? 40 : 16}px) ${phone ? 'rotate(-4deg) ' : ''}${base}`.trim()},
  {opacity: 1, transform: baseTransform}
 ];
}
function staggerDelay(index) { return Math.min(Math.max(0, Math.trunc(index) || 0) * STAGGER_STEP, STAGGER_MAX); }
function parseCount(text) {
 const value = String(text ?? '').trim();
 return /^(?:\d{1,3}(?:,\d{3})+|\d+)$/.test(value) ? Number(value.replace(/,/g, '')) : null;
}
// Text shown at `progress` (0..1) of a count-up to `text`; the last frame is the original string itself.
function countFrame(text, progress) {
 const target = parseCount(text);
 if (target === null) return null;
 if (progress >= 1) return String(text).trim();
 const eased = 1 - Math.pow(1 - Math.max(0, progress), 3);
 const value = Math.round(target * eased);
 return String(text).includes(',') ? value.toLocaleString('en-US') : String(value);
}
if (typeof module !== 'undefined') module.exports = {claimFirstVisit, entranceFrames, staggerDelay, parseCount, countFrame};
if (typeof document !== 'undefined') {
 const boot = () => {
  const root = document.documentElement;
  // Header state is not motion: it works with reduced motion too (motion.css gates its transition).
  const header = document.querySelector('.wedding-header');
  let headerObserver;
  if (header && typeof IntersectionObserver !== 'undefined') {
   const sentinel = document.createElement('div');
   sentinel.className = 'mw-scroll-sentinel';
   sentinel.setAttribute('aria-hidden', 'true');
   document.body.prepend(sentinel);
   headerObserver = new IntersectionObserver(entries => {
    for (const entry of entries) header.classList.toggle('is-stuck', !entry.isIntersecting);
   });
   headerObserver.observe(sentinel);
  }

  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (preference.matches || typeof Element.prototype.animate !== 'function') return;
  root.classList.add('mw-motion');
  const easing = 'cubic-bezier(.22,1,.36,1)';
  const active = new Map();
  const seen = new WeakSet();
  const cleanups = [];
  function track(element, animation) {
   active.set(element, animation);
   const release = () => { if (active.get(element) === animation) active.delete(element); };
   animation.addEventListener('finish', release, {once:true});
   animation.addEventListener('cancel', release, {once:true});
   return animation;
  }
  function animate(element, {delay = 0, phone = false} = {}) {
   if (preference.matches || !element.isConnected) return;
   try {
    track(element, element.animate(entranceFrames(getComputedStyle(element).transform, phone), {
     duration: phone ? 950 : 620, delay, easing, fill: 'backwards', iterations: 1
    }));
   } catch { /* Unsupported animation leaves the original content readable. */ }
  }

  // Hero headline: each line rises through a fixed clip-path mask (no overflow box, so the line box and
  // baseline stay identical), then the original markup is restored.
  function maskLines(title, delay) {
   const lines = [[]];
   for (const node of [...title.childNodes]) node.nodeName === 'BR' ? lines.push([]) : lines.at(-1).push(node);
   const wrappers = [], animations = [];
   lines.filter(group => group.length).forEach((group, index) => {
    const line = document.createElement('span');
    line.className = 'mw-line';
    group[0].before(line); group.forEach(node => line.appendChild(node));
    wrappers.push(line);
    try {
     animations.push(track(line, line.animate([
      {transform:'translateY(100%)', clipPath:'inset(-25% -25% 100% -25%)'},
      {transform:'none', clipPath:'inset(-25% -25% -25% -25%)'}
     ], {duration:700, delay:delay + index * 90, easing, fill:'backwards'})));
    } catch { /* Readable without animation. */ }
   });
   const unwrap = () => { for (const line of wrappers) if (line.isConnected) line.replaceWith(...line.childNodes); };
   if (!animations.length) return unwrap();
   Promise.allSettled(animations.map(a => a.finished)).then(unwrap);
   cleanups.push(unwrap);
  }
  let storage;
  try { storage = window.sessionStorage; } catch { /* Restricted storage skips the intro. */ }
  if (claimFirstVisit(storage)) {
   const title = document.querySelector('#hero-title');
   document.querySelectorAll('.hero-copy > *').forEach((element, index) => element === title ? maskLines(element, index * 65) : animate(element, {delay:index * 65}));
   document.querySelectorAll('.hero-phone').forEach((element, index) => animate(element, {delay:120 + index * 130, phone:true}));
  }

  // Floating phones need registered custom properties so the float composes with the hover lift.
  if (window.CSS && typeof CSS.registerProperty === 'function') {
   let ok = true;
   for (const name of ['--mw-float-y', '--mw-lift']) {
    try { CSS.registerProperty({name, syntax:'<length>', inherits:false, initialValue:'0px'}); }
    catch (error) { if (error?.name !== 'InvalidModificationError') ok = false; }
   }
   if (ok) root.classList.add('mw-float');
  }
  const heroArt = document.querySelector('.hero-art');
  let heroObserver;
  if (heroArt && typeof IntersectionObserver !== 'undefined') {
   heroObserver = new IntersectionObserver(entries => { for (const entry of entries) heroArt.classList.toggle('mw-paused', !entry.isIntersecting); });
   heroObserver.observe(heroArt);
  }

  // Scroll reveal: groups stagger by arrival order; titles only receive `mw-in` (their underline draws in CSS).
  const GROUPED = '.feature-list li,.order-steps li,.gallery-card';
  const MARK_ONLY = '.section-title';
  let observer;
  let mutations;
  if (typeof IntersectionObserver !== 'undefined') {
   observer = new IntersectionObserver(entries => {
    const arrivals = new Map();
    for (const entry of entries) {
     if (!entry.isIntersecting) continue;
     const target = entry.target;
     observer.unobserve(target);
     target.classList.add('mw-in');
     if (target.matches(MARK_ONLY)) continue;
     let delay = 0;
     if (target.matches(GROUPED)) {
      const group = target.parentElement;
      const index = arrivals.get(group) || 0;
      arrivals.set(group, index + 1);
      delay = staggerDelay(index);
     }
     animate(target, {delay});
    }
   }, {threshold:0.08, rootMargin:'0px 0px -24px 0px'});
   const observe = element => {
    if (seen.has(element)) return;
    seen.add(element);
    if (element.matches('.gallery-card')) {
     const screen = element.querySelector('.phone-screen');
     if (screen && !screen.querySelector('.mw-sheen')) {
      const sheen = document.createElement('span');
      sheen.className = 'mw-sheen';
      sheen.setAttribute('aria-hidden', 'true');
      screen.appendChild(sheen);
     }
    }
    observer.observe(element);
   };
   document.querySelectorAll(`.pricing-intro,.features-sheet > :not(.feature-list),.order-heading,.story-heading,.story-copy,.gallery-intro,.section-heading,.contact-section,${GROUPED},${MARK_ONLY}`).forEach(observe);
   const gallery = document.querySelector('#gallery');
   if (gallery && typeof MutationObserver !== 'undefined') {
    // Replaced cards are unregistered; new cards are observed without hidden classes.
    mutations = new MutationObserver(records => {
     for (const record of records) {
      for (const removed of record.removedNodes) {
       if (removed.nodeType !== 1) continue;
       for (const element of [removed, ...removed.querySelectorAll('.gallery-card')]) {
        observer.unobserve(element);
        active.get(element)?.cancel();
       }
      }
     }
     gallery.querySelectorAll('.gallery-card').forEach(observe);
    });
    mutations.observe(gallery, {childList:true});
   }
  }

  // Price count-up: the real value stays in the DOM before and after; the app may overwrite it at any time.
  const counters = new Map();
  function countUp(element) {
   const final = element.textContent.trim();
   if (parseCount(final) === null || counters.has(element)) return;
   const previous = {display:element.style.display || '', minWidth:element.style.minWidth || '', textAlign:element.style.textAlign || ''};
   element.style.display = 'inline-block';
   element.style.minWidth = `${element.getBoundingClientRect().width}px`;
   element.style.textAlign = 'end';
   let last = countFrame(final, 0), start = null;
   element.textContent = last;
   const state = {frame:0, finish(complete) {
    cancelAnimationFrame(state.frame);
    if (complete && element.textContent === last) element.textContent = final;
    Object.assign(element.style, previous);
    counters.delete(element);
   }};
   const tick = now => {
    if (element.textContent !== last) return state.finish(false);
    start ??= now;
    const progress = Math.min(1, (now - start) / COUNT_DURATION);
    last = countFrame(final, progress);
    element.textContent = last;
    if (progress < 1) state.frame = requestAnimationFrame(tick); else state.finish(true);
   };
   counters.set(element, state);
   state.frame = requestAnimationFrame(tick);
  }
  let countObserver;
  if (typeof IntersectionObserver !== 'undefined') {
   countObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
     if (!entry.isIntersecting) continue;
     countObserver.unobserve(entry.target);
     countUp(entry.target);
    }
   }, {threshold:0.6});
   document.querySelectorAll('.package-price [data-price-promo]').forEach(element => countObserver.observe(element));
  }

  // Gallery tabs: one pill slides to the active tab via clip-path (no layout animation).
  const tabs = document.querySelector('.gallery-tabs');
  let tabMutations, tabResize;
  if (tabs) {
   const pill = document.createElement('span');
   pill.className = 'mw-tab-pill';
   pill.setAttribute('aria-hidden', 'true');
   tabs.prepend(pill);
   tabs.classList.add('mw-tabs');
   const place = instant => {
    const current = tabs.querySelector('.nav-item.active');
    if (!current || !tabs.clientWidth) { pill.style.clipPath = 'inset(0 100% 100% 0)'; return; }
    const top = current.offsetTop, left = current.offsetLeft;
    const right = tabs.clientWidth - left - current.offsetWidth, bottom = tabs.clientHeight - top - current.offsetHeight;
    if (instant) pill.style.transition = 'none';
    pill.style.clipPath = `inset(${top}px ${right}px ${bottom}px ${left}px round ${getComputedStyle(current).borderRadius || '0px'})`;
    if (instant) { void pill.offsetWidth; pill.style.transition = ''; }
   };
   place(true);
   if (typeof MutationObserver !== 'undefined') {
    tabMutations = new MutationObserver(() => place(false));
    tabMutations.observe(tabs, {subtree:true, attributes:true, attributeFilter:['class']});
   }
   if (typeof ResizeObserver !== 'undefined') {
    tabResize = new ResizeObserver(() => place(true));
    tabResize.observe(tabs);
   }
   cleanups.push(() => { pill.remove?.(); tabs.classList.remove('mw-tabs'); });
  }

  // Mobile menu: the panel drops in from its trigger and links follow with a short stagger.
  const menu = document.querySelector('.mobile-menu');
  menu?.addEventListener('toggle', () => {
   if (!menu.open || preference.matches) return;
   const panel = menu.querySelector('.mobile-menu-panel');
   if (!panel) return;
   try {
    track(panel, panel.animate([{opacity:0, transform:'translateY(-8px) scale(.97)'}, {opacity:1, transform:'none'}], {duration:250, easing}));
    panel.querySelectorAll('nav a').forEach((link, index) => track(link, link.animate([{opacity:0, transform:'translateY(-4px)'}, {opacity:1, transform:'none'}], {duration:250, delay:40 + index * 40, easing, fill:'backwards'})));
   } catch { /* Menu still opens instantly. */ }
  });

  const stop = () => {
   for (const animation of active.values()) animation.cancel();
   active.clear();
   for (const counter of [...counters.values()]) counter.finish(true);
   for (const cleanup of cleanups.splice(0)) cleanup();
   observer?.disconnect();
   mutations?.disconnect();
   countObserver?.disconnect();
   heroObserver?.disconnect();
   tabMutations?.disconnect();
   tabResize?.disconnect();
   root.classList.remove('mw-motion', 'mw-float');
  };
  preference.addEventListener?.('change', event => { if (event.matches) stop(); });
  window.addEventListener('pagehide', event => { if (!event.persisted) stop(); }, {once:true});
 };
 if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, {once:true});
 else boot();
}
