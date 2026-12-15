/* =========================================================================
   main.js — wspólny skrypt wszystkich podstron (vanilla JS, bez zależności)
   Strona działa bez JS; skrypt dodaje tylko ulepszenia.
   ========================================================================= */
(function () {
  'use strict';

  var root = document.documentElement;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  var store = {
    get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* tryb prywatny itp. */ } }
  };

  var mq = function (q) { return window.matchMedia ? window.matchMedia(q) : { matches: false }; };
  var onChange = function (m, fn) {
    if (m.addEventListener) m.addEventListener('change', fn);
    else if (m.addListener) m.addListener(fn);
  };
  var mqSystemReduce = mq('(prefers-reduced-motion: reduce)');
  var mqDesktop = mq('(min-width: 64em)');
  var isReduced = function () { return root.getAttribute('data-motion') === 'reduce'; };

  /* Komunikaty dla czytników ekranu */
  var live = $('#live-region');
  function announce(msg) {
    if (!live) return;
    live.textContent = '';
    window.setTimeout(function () { live.textContent = msg; }, 50);
  }

  /* ---------------------------------------------------------------------
     1. Motyw jasny / ciemny
     --------------------------------------------------------------------- */
  var THEME_KEY = 'kz-theme';
  var themeColors = { light: '#f3f8f4', dark: '#0f1913' };

  function currentTheme() { return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }

  function syncThemeUI() {
    var dark = currentTheme() === 'dark';
    $$('[data-theme-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
      btn.setAttribute('aria-label', dark ? 'Włącz jasny motyw' : 'Włącz ciemny motyw');
    });
    $$('[data-theme-label]').forEach(function (el) { el.textContent = dark ? 'Jasny motyw' : 'Ciemny motyw'; });
    $$('meta[name="theme-color"]').forEach(function (m) {
      m.setAttribute('content', themeColors[currentTheme()]);
      m.removeAttribute('media');
    });
  }

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    root.style.colorScheme = theme;
    syncThemeUI();
  }

  function setTheme(next, originEl) {
    store.set(THEME_KEY, next);
    if (isReduced()) { applyTheme(next); return; }

    if (typeof document.startViewTransition !== 'function') {
      root.classList.add('theme-fade');
      applyTheme(next);
      window.setTimeout(function () { root.classList.remove('theme-fade'); }, 260);
      return;
    }

    var rect = originEl ? originEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: 0, width: 0, height: 0 };
    var x = rect.left + rect.width / 2;
    var y = rect.top + rect.height / 2;
    var radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    root.classList.add('theme-vt');
    var cleanup = function () { root.classList.remove('theme-vt'); };
    var vt;
    try {
      vt = document.startViewTransition(function () { applyTheme(next); });
    } catch (e) {
      cleanup();
      applyTheme(next);
      return;
    }
    vt.ready.then(function () {
      root.animate(
        { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 500, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(function () { /* przejście pominięte — motyw i tak ustawiony */ });
    vt.finished.then(cleanup, cleanup);
  }

  function initTheme() {
    syncThemeUI();
    $$('[data-theme-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setTheme(currentTheme() === 'dark' ? 'light' : 'dark', btn);
      });
    });
    onChange(mq('(prefers-color-scheme: dark)'), function (e) {
      var saved = store.get(THEME_KEY);
      if (saved !== 'light' && saved !== 'dark') applyTheme(e.matches ? 'dark' : 'light');
    });
  }

  /* ---------------------------------------------------------------------
     2. Animacje: przełącznik w stopce + preferencja systemu
     --------------------------------------------------------------------- */
  var MOTION_KEY = 'kz-motion';

  function computeMotion() {
    var off = store.get(MOTION_KEY) === 'off' || mqSystemReduce.matches;
    root.setAttribute('data-motion', off ? 'reduce' : 'full');
    syncMotionUI();
  }

  function syncMotionUI() {
    var system = mqSystemReduce.matches;
    var off = isReduced();
    $$('[data-motion-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', off ? 'true' : 'false');
      btn.disabled = system;
      var label = $('[data-motion-label]', btn);
      if (label) label.textContent = system ? 'Animacje wyłączone w systemie' : 'Bez animacji';
    });
  }

  function initMotion() {
    syncMotionUI();
    $$('[data-motion-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        store.set(MOTION_KEY, isReduced() ? 'on' : 'off');
        computeMotion();
        announce(isReduced() ? 'Animacje wyłączone' : 'Animacje włączone');
      });
    });
    onChange(mqSystemReduce, computeMotion);
  }

  /* ---------------------------------------------------------------------
     3. Nagłówek + menu pełnoekranowe
     --------------------------------------------------------------------- */
  function initHeader() {
    var header = $('.site-header');
    if (!header) return;
    var ticking = false;
    var update = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
      ticking = false;
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  function initMenu() {
    var toggle = $('[data-menu-toggle]');
    var nav = $('#menu');
    if (!toggle || !nav) return;
    var outside = $$('body > :not(.site-header):not(script):not(#live-region)');
    var setInert = function (on) {
      outside.forEach(function (el) {
        if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert');
      });
    };
    var isOpen = function () { return nav.classList.contains('is-open'); };

    var open = function () {
      nav.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Zamknij menu');
      root.classList.add('menu-open');
      setInert(true);
      var first = $('a, button', nav);
      if (first) window.setTimeout(function () { first.focus({ preventScroll: true }); }, 30);
    };
    var close = function (returnFocus) {
      if (!isOpen()) return;
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Otwórz menu');
      root.classList.remove('menu-open');
      setInert(false);
      if (returnFocus) toggle.focus({ preventScroll: true });
    };

    toggle.addEventListener('click', function () { if (isOpen()) close(true); else open(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) close(true); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) close(false); });
    onChange(mqDesktop, function (e) { if (e.matches) close(false); });
    window.addEventListener('pageshow', function () { close(false); });
  }

  /* ---------------------------------------------------------------------
     4. Oś kariery — paski rosną po kolei, gdy oś wejdzie w kadr
     --------------------------------------------------------------------- */
  function initCareer() {
    var chart = $('[data-career]');
    if (!chart || !('IntersectionObserver' in window) || isReduced()) return;
    $$('.career__bar', chart).forEach(function (bar, i) { bar.style.setProperty('--i', String(i)); });
    // Oś widoczna już przy starcie — zostaw ją w spokoju
    var r = chart.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) return;
    chart.classList.add('is-armed');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { chart.classList.add('is-in'); io.disconnect(); }
      });
    }, { threshold: 0.2 });
    io.observe(chart);
  }

  /* ---------------------------------------------------------------------
     5. Kopiowanie do schowka + „Skopiowano” (aria-live)
     --------------------------------------------------------------------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      if (ok) resolve(); else reject(new Error('copy failed'));
    });
  }

  function initCopy() {
    $$('[data-copy]').forEach(function (btn) {
      var timer = null;
      btn.hidden = false;
      btn.addEventListener('click', function () {
        var text = btn.getAttribute('data-copy');
        copyText(text).then(function () {
          btn.setAttribute('data-copied', 'true');
          announce('Skopiowano: ' + text);
          window.clearTimeout(timer);
          timer = window.setTimeout(function () { btn.removeAttribute('data-copied'); }, 2000);
        }, function () {
          announce('Nie udało się skopiować. Zaznacz tekst ręcznie: ' + text);
        });
      });
    });
  }

  /* ---------------------------------------------------------------------
     6. Drobiazgi
     --------------------------------------------------------------------- */
  function initYear() {
    $$('[data-year]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });
  }

  // Przejścia między podstronami — pomiń, gdy animacje wyłączone
  window.addEventListener('pageswap', function (e) {
    if (e.viewTransition && isReduced()) e.viewTransition.skipTransition();
  });

  function safe(fn) {
    try { fn(); } catch (err) { if (window.console) console.warn('[kz]', err); }
  }

  function init() {
    root.classList.add('js');
    [initTheme, initMotion, initHeader, initMenu, initCareer, initCopy, initYear].forEach(safe);
    window.addEventListener('storage', function (e) {
      if (e.key === MOTION_KEY) computeMotion();
      if (e.key === THEME_KEY && (e.newValue === 'light' || e.newValue === 'dark')) applyTheme(e.newValue);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
