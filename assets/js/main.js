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
    if (off) stopReveal();
    var ev;
    try { ev = new CustomEvent('kz:motion'); } catch (e) { ev = document.createEvent('Event'); ev.initEvent('kz:motion', false, false); }
    root.dispatchEvent(ev);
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
    if (r.top < window.innerHeight * 0.85 && r.bottom > 0) return;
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
     6. Pojawianie się treści przy przewijaniu + liczniki
     --------------------------------------------------------------------- */
  var revealIO = null;

  function showAll() {
    $$('[data-reveal]').forEach(function (el) { el.classList.add('is-visible'); });
    $$('[data-count]').forEach(function (el) { el.textContent = el.getAttribute('data-count'); });
  }

  function initReveal() {
    // Rodzic z [data-reveal-stagger] — dzieci pojawiają się po kolei
    $$('[data-reveal-stagger]').forEach(function (parent) {
      var step = parseInt(parent.getAttribute('data-reveal-stagger'), 10) || 80;
      Array.prototype.forEach.call(parent.children, function (child, i) {
        if (!child.hasAttribute('data-reveal')) child.setAttribute('data-reveal', '');
        child.style.setProperty('--d', Math.min(i * step, 480) + 'ms');
      });
    });
    var items = $$('[data-reveal]');
    if (!items.length) return;
    // nagłówki: treść w wewnętrznym elemencie, który wysuwa się spod krawędzi
    $$('[data-reveal="title"]').forEach(function (el) {
      if ($('.reveal-inner', el)) return;
      var inner = document.createElement('span');
      inner.className = 'reveal-inner';
      while (el.firstChild) inner.appendChild(el.firstChild);
      el.appendChild(inner);
    });
    if (!('IntersectionObserver' in window) || isReduced()) { showAll(); return; }

    revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          revealIO.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
    root.classList.add('reveal-on');
    items.forEach(function (el) { revealIO.observe(el); });
    window.addEventListener('beforeprint', showAll);
  }

  function stopReveal() {
    if (revealIO) { revealIO.disconnect(); revealIO = null; }
    root.classList.remove('reveal-on');
    showAll();
  }

  function initCount() {
    var els = $$('[data-count]');
    if (!els.length) return;
    els.forEach(function (el) {
      // czytnik ekranu dostaje od razu wartość końcową
      var sr = document.createElement('span');
      sr.className = 'sr-only';
      sr.textContent = el.textContent;
      el.parentNode.insertBefore(sr, el);
      el.setAttribute('aria-hidden', 'true');
    });
    if (!('IntersectionObserver' in window) || isReduced() || !window.requestAnimationFrame) return;

    var run = function (el) {
      var end = parseInt(el.getAttribute('data-count'), 10);
      var from = parseInt(el.getAttribute('data-count-from') || '0', 10);
      var dur = 1200;
      var t0 = null;
      var tick = function (t) {
        if (t0 === null) t0 = t;
        var p = Math.min((t - t0) / dur, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = String(Math.round(from + (end - from) * eased));
        if (p < 1 && !isReduced()) window.requestAnimationFrame(tick);
        else el.textContent = String(end);
      };
      window.requestAnimationFrame(tick);
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { io.unobserve(e.target); run(e.target); }
      });
    }, { threshold: 0.6 });
    els.forEach(function (el) {
      el.textContent = el.getAttribute('data-count-from') || '0';
      io.observe(el);
    });
  }

  /* ---------------------------------------------------------------------
     7. Role w hero — zmiana co 3 s (2 pełne cykle, pauza po najechaniu)
     --------------------------------------------------------------------- */
  function initRoles() {
    var box = $('[data-roles]');
    if (!box || isReduced()) return;
    var items = $$('.roles__item', box);
    if (items.length < 2) return;
    var host = box.closest('.hero__roles') || box;
    var i = 0, shown = 0, hover = false;
    var limit = items.length * 2;
    box.setAttribute('data-ready', '');
    items[0].classList.add('is-active');

    var stop = function () {
      window.clearInterval(timer);
      box.removeAttribute('data-ready');
      items.forEach(function (it) { it.classList.remove('is-active', 'is-leaving'); });
    };
    var timer = window.setInterval(function () {
      if (isReduced()) { stop(); return; }
      if (hover || document.hidden) return;
      var prev = items[i];
      i = (i + 1) % items.length;
      shown++;
      prev.classList.remove('is-active');
      prev.classList.add('is-leaving');
      window.setTimeout(function () { prev.classList.remove('is-leaving'); }, 520);
      items[i].classList.add('is-active');
      if (shown >= limit && i === 0) window.clearInterval(timer);
    }, 3000);
    host.addEventListener('mouseenter', function () { hover = true; });
    host.addEventListener('mouseleave', function () { hover = false; });
  }

  /* ---------------------------------------------------------------------
     8. Wstęga kompetencji — przycisk pauzy
     --------------------------------------------------------------------- */
  function initBand() {
    $$('[data-band]').forEach(function (band) {
      var btn = $('.band__pause', band);
      if (!btn) return;
      btn.addEventListener('click', function () {
        var paused = band.hasAttribute('data-paused');
        if (paused) band.removeAttribute('data-paused'); else band.setAttribute('data-paused', '');
        btn.setAttribute('aria-pressed', paused ? 'false' : 'true');
        btn.setAttribute('aria-label', paused ? 'Zatrzymaj przesuwanie paska kompetencji' : 'Wznów przesuwanie paska kompetencji');
      });
    });
  }

  /* ---------------------------------------------------------------------
     9. Efekty kursora: magnetyczne CTA, paralaksa portretu
     --------------------------------------------------------------------- */
  var mqFine = mq('(hover: hover) and (pointer: fine)');

  function initMagnetic() {
    $$('[data-magnetic]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        if (!mqFine.matches || isReduced() || e.pointerType !== 'mouse') return;
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) / r.width;
        var y = (e.clientY - r.top - r.height / 2) / r.height;
        el.style.transform = 'translate(' + (x * 10).toFixed(1) + 'px, ' + (y * 8).toFixed(1) + 'px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  function initParallax() {
    var img = $('.portrait img');
    if (!img) return;
    var box = img.closest('.portrait');
    var ticking = false;
    var update = function () {
      ticking = false;
      if (isReduced() || !mqDesktop.matches) { img.style.transform = ''; return; }
      var r = box.getBoundingClientRect();
      var vh = window.innerHeight;
      if (r.bottom < 0 || r.top > vh) return;
      var p = (r.top + r.height / 2 - vh / 2) / vh;
      p = Math.max(-0.6, Math.min(0.6, p));
      img.style.transform = 'translateY(' + (p * -30).toFixed(1) + 'px) scale(1.1)';
    };
    var request = function () { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } };
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    onChange(mqDesktop, request);
    root.addEventListener('kz:motion', request);
    update();
  }

  /* ---------------------------------------------------------------------
     10. Doświadczenie: filtr, linia postępu, otwieranie karty
     --------------------------------------------------------------------- */
  function initXp() {
    var list = $('[data-xp]');
    if (!list) return;
    var items = $$('.xp__item', list);
    var filter = $('[data-xp-filter]');
    var empty = $('[data-xp-empty]');

    if (filter) {
      filter.hidden = false;
      filter.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-value]');
        if (!b) return;
        var v = b.getAttribute('data-value');
        $$('button[data-value]', filter).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        var n = 0;
        items.forEach(function (it) {
          var tags = (it.getAttribute('data-tags') || '').split(' ');
          var show = v === 'all' || tags.indexOf(v) > -1;
          it.hidden = !show;
          it.classList.remove('is-filtered-in');
          if (show) {
            n++;
            if (!isReduced()) { void it.offsetWidth; it.classList.add('is-filtered-in'); }
          }
        });
        if (empty) empty.hidden = n > 0;
        announce('Widoczne stanowiska: ' + n + ' z ' + items.length);
        requestLine();
      });
    }

    // Otwarta karta przestaje być „przyklejona” — pokaż ją od góry
    $$('details', list).forEach(function (d) {
      d.addEventListener('toggle', function () {
        if (!d.open) return;
        var item = d.closest('.xp__item');
        window.requestAnimationFrame(function () {
          var top = item.getBoundingClientRect().top;
          if (top < 0 || top > window.innerHeight * 0.6) {
            item.scrollIntoView({ block: 'start', behavior: isReduced() ? 'auto' : 'smooth' });
          }
        });
      });
    });

    // Linia osi czasu wypełnia się w tempie przewijania
    var bar = $('.xp__line span', list);
    var ticking = false;
    var update = function () {
      ticking = false;
      if (!bar) return;
      if (isReduced()) { bar.style.transform = ''; return; }
      var r = list.getBoundingClientRect();
      var p = (window.innerHeight * 0.6 - r.top) / Math.max(r.height, 1);
      p = Math.max(0, Math.min(1, p));
      bar.style.transform = 'scaleY(' + p.toFixed(3) + ')';
    };
    var requestLine = function () { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } };
    window.addEventListener('scroll', requestLine, { passive: true });
    window.addEventListener('resize', requestLine);
    root.addEventListener('kz:motion', requestLine);
    update();
  }

  /* ---------------------------------------------------------------------
     11. Galeria szkoleń: przewijanie przyciskami, autoprzewijanie (telefon, tablet)
     --------------------------------------------------------------------- */
  function initGallery() {
    $$('[data-gallery]').forEach(function (wrap) {
      var list = $('.gallery', wrap);
      var controls = $('.gallery-controls', wrap);
      if (!list || !controls) return;
      controls.hidden = false;
      var pauseBtn = $('[data-gallery-pause]', wrap);
      var userPaused = false, hover = false, inView = false;

      var step = function () {
        var first = list.children[0];
        if (!first) return list.clientWidth;
        var gap = parseFloat(window.getComputedStyle(list).columnGap) || 0;
        return first.getBoundingClientRect().width + gap;
      };
      var go = function (dir) {
        var max = list.scrollWidth - list.clientWidth - 4;
        var behavior = isReduced() ? 'auto' : 'smooth';
        if (dir > 0 && list.scrollLeft >= max) list.scrollTo({ left: 0, behavior: behavior });
        else if (dir < 0 && list.scrollLeft <= 4) list.scrollTo({ left: list.scrollWidth, behavior: behavior });
        else list.scrollBy({ left: dir * step(), behavior: behavior });
      };
      $('[data-gallery-prev]', wrap).addEventListener('click', function () { go(-1); });
      $('[data-gallery-next]', wrap).addEventListener('click', function () { go(1); });

      var autoplayAllowed = function () { return !isReduced() && !mqDesktop.matches; };
      var syncPause = function () {
        if (!pauseBtn) return;
        pauseBtn.hidden = !autoplayAllowed();
        pauseBtn.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
        pauseBtn.setAttribute('aria-label', userPaused ? 'Wznów automatyczne przewijanie zdjęć' : 'Zatrzymaj automatyczne przewijanie zdjęć');
      };
      if (pauseBtn) pauseBtn.addEventListener('click', function () { userPaused = !userPaused; syncPause(); });
      // dotknięcie galerii zatrzymuje ją na stałe
      list.addEventListener('touchstart', function () { userPaused = true; syncPause(); }, { passive: true });
      list.addEventListener('mouseenter', function () { hover = true; });
      list.addEventListener('mouseleave', function () { hover = false; });
      wrap.addEventListener('focusin', function () { hover = true; });
      wrap.addEventListener('focusout', function () { hover = false; });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) { inView = entries[0].isIntersecting; }, { threshold: 0.5 }).observe(list);
      }
      onChange(mqDesktop, syncPause);
      root.addEventListener('kz:motion', syncPause);
      syncPause();

      window.setInterval(function () {
        if (!autoplayAllowed() || userPaused || hover || !inView || document.hidden) return;
        go(1);
      }, 3500);
    });
  }

  /* ---------------------------------------------------------------------
     12. Ślad zdjęć za kursorem (desktop, mysz)
     --------------------------------------------------------------------- */
  function initTrail() {
    var zone = $('[data-trail]');
    if (!zone || typeof zone.animate !== 'function') return;
    var srcs = (zone.getAttribute('data-trail') || '').split(',').filter(Boolean);
    if (!srcs.length) return;
    var imgs = null, n = 0, z = 1, last = null;
    var build = function () {
      imgs = srcs.map(function (src) {
        var im = document.createElement('img');
        im.src = src.trim();
        im.alt = '';
        im.decoding = 'async';
        zone.appendChild(im);
        return im;
      });
    };
    zone.addEventListener('pointerenter', function () { if (!imgs) build(); });
    zone.addEventListener('pointerleave', function () { last = null; });
    zone.addEventListener('pointermove', function (e) {
      if (isReduced() || e.pointerType !== 'mouse') return;
      if (!imgs) build();
      var r = zone.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      if (last && Math.hypot(x - last.x, y - last.y) < 110) return;
      last = { x: x, y: y };
      var im = imgs[n++ % imgs.length];
      im.style.zIndex = String(++z);
      if (im.getAnimations) im.getAnimations().forEach(function (a) { a.cancel(); });
      var at = 'translate(' + (x - 120) + 'px, ' + (y - 90) + 'px)';
      im.animate([
        { opacity: 0, transform: at + ' scale(0.6)' },
        { opacity: 1, transform: at + ' scale(1)', offset: 0.2 },
        { opacity: 1, transform: at + ' scale(1)', offset: 0.65 },
        { opacity: 0, transform: at + ' scale(0.92)' }
      ], { duration: 1500, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'both' });
    });
  }

  /* ---------------------------------------------------------------------
     13. Kursy: dane z assets/data/kursy.json, filtr, licznik
     --------------------------------------------------------------------- */
  function coursesLabel(n) {
    var m10 = n % 10, m100 = n % 100;
    if (n === 1) return '1 ukończony kurs';
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return n + ' ukończone kursy';
    return n + ' ukończonych kursów';
  }

  function initCourses() {
    var box = $('[data-courses]');
    if (!box) return;
    var list = $('.courses', box);
    var filters = $('.filters', box);
    var count = $('[data-courses-count]', box);
    var state = 'all';
    var cards = function () { return $$('.course', list); };

    var apply = function (animate) {
      var n = 0;
      cards().forEach(function (c) {
        var show = state === 'all' || c.getAttribute('data-category') === state;
        c.hidden = !show;
        c.classList.remove('is-filtered-in');
        if (show) {
          n++;
          if (animate && !isReduced()) { void c.offsetWidth; c.classList.add('is-filtered-in'); }
        }
      });
      return n;
    };
    var buildFilters = function () {
      var cats = [];
      cards().forEach(function (c) {
        var k = c.getAttribute('data-category');
        if (k && cats.indexOf(k) < 0) cats.push(k);
      });
      filters.innerHTML = '';
      ['all'].concat(cats).forEach(function (k) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip';
        b.setAttribute('data-value', k);
        b.setAttribute('aria-pressed', k === state ? 'true' : 'false');
        b.textContent = k === 'all' ? 'Wszystkie' : k;
        filters.appendChild(b);
      });
      filters.hidden = cats.length < 2;
      if (count) count.textContent = coursesLabel(cards().length);
    };
    filters.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-value]');
      if (!b) return;
      state = b.getAttribute('data-value');
      $$('button', filters).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      var n = apply(true);
      announce('Pokazano kursy: ' + n + ' z ' + cards().length);
    });

    var el = function (tag, cls, text) {
      var x = document.createElement(tag);
      x.className = cls;
      x.textContent = text;
      return x;
    };
    var render = function (data) {
      var rows = data.filter(function (k) { return k && k.nazwa; }).slice();
      rows.sort(function (a, b) {
        var ya = parseInt(a.rok, 10), yb = parseInt(b.rok, 10);
        if (isNaN(ya)) return 1;
        if (isNaN(yb)) return -1;
        return yb - ya;
      });
      list.innerHTML = '';
      rows.forEach(function (k) {
        var li = document.createElement('li');
        li.className = 'course';
        li.setAttribute('data-category', k.kategoria || 'Inne');
        li.appendChild(el('p', 'course__cat', k.kategoria || 'Inne'));
        li.appendChild(el('h3', 'course__name', k.nazwa));
        li.appendChild(el('p', 'course__meta', [k.organizator, k.rok].filter(Boolean).join(', ') || '[DO UZUPEŁNIENIA]'));
        list.appendChild(li);
      });
      state = 'all';
      buildFilters();
      apply(false);
    };

    buildFilters();
    apply(false);
    var src = list.getAttribute('data-src');
    if (src && window.fetch) {
      window.fetch(src, { cache: 'no-cache' })
        .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error(String(r.status))); })
        .then(function (data) { if (Array.isArray(data) && data.length) render(data); })
        .catch(function () { /* zostaje lista z HTML */ });
    }
  }

  /* ---------------------------------------------------------------------
     Pływający przycisk CV (telefon) — tylko gdy nie widać innego linku do CV
     --------------------------------------------------------------------- */
  function initFab() {
    var fab = $('.fab-cv');
    if (!fab) return;
    if (!('IntersectionObserver' in window)) { fab.classList.add('is-shown'); return; }
    var watched = $$('main a[href$=".pdf"], .site-footer, [data-fab-hide]');
    var visible = [];
    var update = function () {
      var show = visible.length === 0 && window.scrollY > 120;
      fab.classList.toggle('is-shown', show);
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var i = visible.indexOf(e.target);
        if (e.isIntersecting && i < 0) visible.push(e.target);
        if (!e.isIntersecting && i > -1) visible.splice(i, 1);
      });
      update();
    });
    watched.forEach(function (el) { io.observe(el); });
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  /* ---------------------------------------------------------------------
     14. Drobiazgi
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
    [initTheme, initMotion, initHeader, initMenu, initCareer, initCopy, initYear,
      initReveal, initCount, initRoles, initBand, initMagnetic, initParallax,
      initXp, initGallery, initTrail, initCourses, initFab].forEach(safe);
    window.addEventListener('storage', function (e) {
      if (e.key === MOTION_KEY) computeMotion();
      if (e.key === THEME_KEY && (e.newValue === 'light' || e.newValue === 'dark')) applyTheme(e.newValue);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
