'use strict';
/* Light/dark theme toggle. The inline script in <head> sets data-theme before
   the stylesheets load; this file wires the buttons and keeps labels current. */
(function () {
  const root = document.documentElement;
  const STORAGE_KEY = 'mw-theme';
  const COLORS = {light: '#faf6f0', dark: '#1a1214'};
  const media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const reducedMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const t = key => window.MWI18n ? window.MWI18n.t(key) : key;
  let timer;

  function stored() {
    try {
      const value = localStorage.getItem(STORAGE_KEY);
      return value === 'dark' || value === 'light' ? value : null;
    } catch { return null; }
  }
  const current = () => root.dataset.theme === 'dark' ? 'dark' : 'light';

  function sync() {
    const label = t(current() === 'dark' ? 'theme.toLight' : 'theme.toDark');
    document.querySelectorAll('[data-theme-toggle]').forEach(button => button.setAttribute('aria-label', label));
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', COLORS[current()]);
  }

  function setTheme(theme, persist) {
    if (theme !== 'dark' && theme !== 'light') return;
    // Colours cross-fade only while switching, so hover and layout motion are untouched.
    if (!(reducedMotion && reducedMotion.matches)) {
      root.classList.add('theme-switching');
      clearTimeout(timer);
      timer = setTimeout(() => root.classList.remove('theme-switching'), 320);
    }
    root.dataset.theme = theme;
    if (persist) { try { localStorage.setItem(STORAGE_KEY, theme); } catch {} }
    sync();
  }

  document.addEventListener('click', event => {
    const button = event.target.closest && event.target.closest('[data-theme-toggle]');
    if (button) setTheme(current() === 'dark' ? 'light' : 'dark', true);
  });
  // Follow the device setting until the visitor picks a theme.
  if (media && media.addEventListener) {
    media.addEventListener('change', event => { if (!stored()) setTheme(event.matches ? 'dark' : 'light', false); });
  }
  window.addEventListener('mw:languagechange', sync);
  sync();
})();
