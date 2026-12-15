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

  var mq = function (q) { return window.matchMedia ? window.matchMedia(q) : { matches: false, addEventListener: function () {} }; };
  var mqSystemReduce = mq('(prefers-reduced-motion: reduce)');
  var mqFinePointer = mq('(hover: hover) and (pointer: fine)');
  var mqDesktop = mq('(min-width: 64em)');
  var onChange = function (m, fn) {
    if (m.addEventListener) m.addEventListener('change', fn);
    else if (m.addListener) m.addListener(fn);
  };

  var isReduced = function () { return root.getAttribute('data-motion') === 'reduce'; };
  var hasFinePointer = function () { return mqFinePointer.matches; };

  /* ---------------------------------------------------------------------
     Komunikaty dla czytników ekranu
     --------------------------------------------------------------------- */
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
  var themeColors = { light: '#faf6ee', dark: '#17130e' };

  function currentTheme() { return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }

  function syncThemeUI() {
    var dark = currentTheme() === 'dark';
    $$('[data-theme-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
      btn.setAttribute('aria-label', dark ? 'Włącz jasny motyw' : 'Włącz ciemny motyw');
    });
    $$('[data-theme-label]').forEach(function (el) {
      el.textContent = dark ? 'Jasny motyw' : 'Ciemny motyw';
    });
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
    var reduced = isReduced();

    if (reduced) { applyTheme(next); return; }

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
    // Zmiana motywu systemu — tylko gdy użytkownik nie wybrał sam
    onChange(mq('(prefers-color-scheme: dark)'), function (e) {
      var saved = store.get(THEME_KEY);
      if (saved !== 'light' && saved !== 'dark') applyTheme(e.matches ? 'dark' : 'light');
    });
  }

  /* ---------------------------------------------------------------------
     2. Animacje: przełącznik w stopce + preferencja systemu
     --------------------------------------------------------------------- */
  var MOTION_KEY = 'kz-motion';
  var motionListeners = [];
  function onMotionChange(fn) { motionListeners.push(fn); }

  function computeMotion() {
    var off = store.get(MOTION_KEY) === 'off' || mqSystemReduce.matches;
    root.setAttribute('data-motion', off ? 'reduce' : 'full');
    syncMotionUI();
    motionListeners.forEach(function (fn) { fn(off); });
  }

  function syncMotionUI() {
    var system = mqSystemReduce.matches;
    var off = isReduced();
    $$('[data-motion-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', off ? 'true' : 'false');
      btn.disabled = system;
      var label = $('[data-motion-label]', btn);
      if (label) {
        label.textContent = system ? 'Animacje wyłączone (ustawienie systemu)' : (off ? 'Animacje wyłączone' : 'Wyłącz animacje');
      }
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
      if (!nav.classList.contains('is-open')) return;
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Otwórz menu');
      root.classList.remove('menu-open');
      setInert(false);
      if (returnFocus) toggle.focus({ preventScroll: true });
    };

    toggle.addEventListener('click', function () {
      if (nav.classList.contains('is-open')) close(true); else open();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) close(true);
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) close(false);
    });
    onChange(mqDesktop, function (e) { if (e.matches) close(false); });
    // Powrót z bfcache — menu zawsze zamknięte
    window.addEventListener('pageshow', function () { close(false); });
  }

  /* ---------------------------------------------------------------------
     4. Rotator ról (co 3 s, crossfade)
     --------------------------------------------------------------------- */
  function initRoles() {
    var list = $('[data-roles]');
    if (!list) return;
    var items = $$('li', list);
    if (items.length < 2) return;
    var index = 0;
    var timer = null;
    var paused = false;

    var show = function (i) {
      items.forEach(function (li, n) { li.classList.toggle('is-active', n === i); });
    };
    var tick = function () {
      if (paused || document.hidden) return;
      index = (index + 1) % items.length;
      show(index);
    };
    var start = function () {
      if (isReduced()) return stop();
      list.classList.add('is-rotating');
      show(index);
      if (!timer) timer = window.setInterval(tick, 3000);
    };
    var stop = function () {
      if (timer) { window.clearInterval(timer); timer = null; }
      list.classList.remove('is-rotating');
      items.forEach(function (li) { li.classList.remove('is-active'); });
    };

    var wrap = list.closest('.hero') || list;
    wrap.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') paused = true; });
    wrap.addEventListener('pointerleave', function () { paused = false; });
    list.addEventListener('focusin', function () { paused = true; });
    list.addEventListener('focusout', function () { paused = false; });

    onMotionChange(function (off) { if (off) stop(); else start(); });
    start();
  }

  /* ---------------------------------------------------------------------
     5. Liczniki 0 → N (1.2 s, ease-out) po wejściu w kadr
     --------------------------------------------------------------------- */
  function initCounters() {
    var els = $$('[data-count]');
    if (!els.length || !('IntersectionObserver' in window)) return;
    var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };

    var run = function (el) {
      var target = parseInt(el.getAttribute('data-count'), 10);
      if (isNaN(target)) return;
      if (isReduced()) { el.textContent = String(target); return; }
      var t0 = null;
      var step = function (ts) {
        if (t0 === null) t0 = ts;
        var p = Math.min(1, (ts - t0) / 1200);
        el.textContent = String(Math.round(target * easeOut(p)));
        if (p < 1) window.requestAnimationFrame(step);
      };
      window.requestAnimationFrame(step);
    };

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          io.unobserve(entry.target);
          run(entry.target);
        }
      });
    }, { threshold: 0.6 });

    els.forEach(function (el) {
      if (!isReduced()) el.textContent = '0';
      io.observe(el);
    });

    onMotionChange(function (off) {
      if (off) els.forEach(function (el) { io.unobserve(el); el.textContent = el.getAttribute('data-count'); });
    });
  }

  /* ---------------------------------------------------------------------
     6. Reveal — fallback IntersectionObserver (gdy brak scroll-driven CSS)
     --------------------------------------------------------------------- */
  function initReveal() {
    var supportsTimeline = window.CSS && CSS.supports && CSS.supports('animation-timeline: view()');
    var els = $$('.reveal');
    if (supportsTimeline || !els.length || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
    // Elementy już widoczne przy starcie — od razu pokazane (bez mignięcia)
    var vh = window.innerHeight;
    els.forEach(function (el) {
      if (el.getBoundingClientRect().top < vh) el.classList.add('is-visible');
      else io.observe(el);
    });
    root.classList.add('io');
  }

  /* ---------------------------------------------------------------------
     7. Tekst „czytany scrollem” — słowa ciemnieją w tempie przewijania
     --------------------------------------------------------------------- */
  function splitWords(el) {
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var parts = child.textContent.split(/(\s+)/);
          if (parts.length === 1 && !parts[0]) return;
          var frag = document.createDocumentFragment();
          parts.forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var span = document.createElement('span');
            span.className = 'w';
            span.textContent = part;
            frag.appendChild(span);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.namespaceURI === 'http://www.w3.org/1999/xhtml') {
          walk(child);
        }
      });
    };
    walk(el);
  }

  function initScrollRead() {
    var blocks = $$('[data-read]');
    if (!blocks.length) return;
    var state = blocks.map(function (el) {
      splitWords(el);
      return { el: el, words: $$('.w', el), markers: $$('.marker', el), lit: -1, active: false };
    });

    var measure = function (s) {
      var rect = s.el.getBoundingClientRect();
      var vh = window.innerHeight;
      var start = vh * 0.85;            // początek: górna krawędź na 85% ekranu
      var span = vh * 0.45 + rect.height; // koniec: dolna krawędź na 40% ekranu
      var p = Math.min(1, Math.max(0, (start - rect.top) / span));
      var lit = Math.round(p * s.words.length);
      if (lit === s.lit) return;
      s.lit = lit;
      s.words.forEach(function (w, i) { w.classList.toggle('is-lit', i < lit); });
      s.markers.forEach(function (m) {
        var first = $('.w', m);
        m.classList.toggle('is-marked', !!first && first.classList.contains('is-lit'));
      });
    };

    var ticking = false;
    var onScroll = function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        ticking = false;
        if (isReduced()) return;
        state.forEach(measure);
      });
    };

    var enable = function () {
      state.forEach(function (s) { s.el.classList.add('is-reading'); s.lit = -1; measure(s); });
    };
    var disable = function () {
      state.forEach(function (s) { s.el.classList.remove('is-reading'); });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    onMotionChange(function (off) { if (off) disable(); else enable(); });
    if (!isReduced()) enable();
  }

  /* Marker SVG: jeśli fraza nie mieści się w jednej linii, pozwól jej się zawinąć */
  function initMarkers() {
    var markers = $$('.marker');
    if (!markers.length) return;
    var check = function () {
      markers.forEach(function (m) {
        m.classList.toggle('marker--wrap', false);
        var parent = m.parentElement;
        if (parent && m.getBoundingClientRect().width > parent.clientWidth) m.classList.add('marker--wrap');
      });
    };
    check();
    var t = null;
    window.addEventListener('resize', function () { window.clearTimeout(t); t = window.setTimeout(check, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(check);
  }

  /* ---------------------------------------------------------------------
     8. Imię — osie wght/SOFT reagują na odległość kursora (tylko mysz)
     --------------------------------------------------------------------- */
  function initNameAxes() {
    var name = $('[data-name-axes]');
    if (!name) return;
    var target = { w: 480, s: 50 };
    var cur = { w: 480, s: 50 };
    var raf = null;

    var loop = function () {
      cur.w += (target.w - cur.w) * 0.12;
      cur.s += (target.s - cur.s) * 0.12;
      name.style.setProperty('--wght', cur.w.toFixed(1));
      name.style.setProperty('--soft', cur.s.toFixed(1));
      if (Math.abs(target.w - cur.w) > 0.5 || Math.abs(target.s - cur.s) > 0.5) raf = window.requestAnimationFrame(loop);
      else raf = null;
    };
    var kick = function () { if (!raf) raf = window.requestAnimationFrame(loop); };

    document.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || !hasFinePointer() || isReduced()) return;
      var r = name.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      var cx = Math.max(r.left, Math.min(e.clientX, r.right));
      var cy = Math.max(r.top, Math.min(e.clientY, r.bottom));
      var dist = Math.hypot(e.clientX - cx, e.clientY - cy);
      var k = Math.max(0, 1 - dist / 420); // 1 = kursor nad imieniem
      target.w = 380 + k * 260;  // 380 → 640
      target.s = 100 - k * 100;  // miękkie daleko, ostrzejsze blisko
      kick();
    }, { passive: true });

    onMotionChange(function (off) {
      if (off) { target.w = 480; target.s = 50; name.style.removeProperty('--wght'); name.style.removeProperty('--soft'); cur.w = 480; cur.s = 50; }
    });
  }

  /* ---------------------------------------------------------------------
     9. Magnetyczne CTA (tylko mysz)
     --------------------------------------------------------------------- */
  function initMagnetic() {
    $$('[data-magnetic]').forEach(function (el) {
      var reset = function () { el.style.setProperty('--mx', '0px'); el.style.setProperty('--my', '0px'); };
      el.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse' || !hasFinePointer() || isReduced()) return;
        var r = el.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
        var dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        el.style.setProperty('--mx', (dx * 6).toFixed(2) + 'px');
        el.style.setProperty('--my', (dy * 4).toFixed(2) + 'px');
      });
      el.addEventListener('pointerleave', reset);
      el.addEventListener('blur', reset);
    });
  }

  /* ---------------------------------------------------------------------
     10. Kopiowanie do schowka + „Skopiowano” (aria-live)
     --------------------------------------------------------------------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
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
     11. Drobiazgi
     --------------------------------------------------------------------- */
  function initYear() {
    $$('[data-year]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });
  }

  // Przejścia między podstronami — pomiń, gdy animacje wyłączone
  window.addEventListener('pageswap', function (e) {
    if (e.viewTransition && isReduced()) e.viewTransition.skipTransition();
  });

  /* ---------------------------------------------------------------------
     Start
     --------------------------------------------------------------------- */
  function safe(fn) {
    try { fn(); } catch (err) { if (window.console) console.warn('[kz]', err); }
  }

  function init() {
    root.classList.add('js');
    [initTheme, initMotion, initHeader, initMenu, initRoles, initCounters,
     initReveal, initScrollRead, initMarkers, initNameAxes, initMagnetic, initCopy, initYear].forEach(safe);
    // Ustawienia mogły zmienić się w innej karcie
    window.addEventListener('storage', function (e) {
      if (e.key === MOTION_KEY) computeMotion();
      if (e.key === THEME_KEY && (e.newValue === 'light' || e.newValue === 'dark')) applyTheme(e.newValue);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
