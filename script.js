/* =============================================================
   F5 ARCHITECTS STUDIO
   Modular vanilla JS. Each controller owns one part of the
   experience and is initialised once from App.init() at the
   bottom of this file — see brief §26/§28 for the intent behind
   this structure (no giant single event-listener, one shared
   state object, predictable open/close lifecycles).
   ============================================================= */
(function () {
  'use strict';

  /* ---------------------------------------------------------
     Shared state + small utilities
     --------------------------------------------------------- */
  const state = {
    introComplete: false,
    activeProject: null,
    projectViewerOpen: false,
    activeArtwork: 0,
    artViewerOpen: false
  };

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const pad2 = (n) => String(n).padStart(2, '0');

  // Multiple overlays (intro, viewers, mobile nav) can each need the
  // page locked at once; a reason-set keeps the lock correct even if
  // two of them are open back-to-back.
  const lockReasons = new Set();
  function lockScroll(reason, on) {
    if (on) lockReasons.add(reason); else lockReasons.delete(reason);
    document.body.classList.toggle('is-locked', lockReasons.size > 0);
  }

  function trapFocus(e, container) {
    const focusables = container.querySelectorAll(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault(); first.focus();
    }
  }

  /* ---------------------------------------------------------
     NavigationController — condensed header + mobile drawer
     --------------------------------------------------------- */
  const NavigationController = (() => {
    const header = document.getElementById('siteHeader');
    const toggle = document.getElementById('navToggle');
    const navbar = document.getElementById('navbar');

    function closeMenu() {
      navbar.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      lockScroll('mobile-nav', false);
    }

    function init() {
      toggle.addEventListener('click', () => {
        const open = navbar.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', String(open));
        lockScroll('mobile-nav', open);
      });
      navbar.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeMenu));
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navbar.classList.contains('is-open')) closeMenu();
      });
    }

    function onScroll(scrollY) {
      header.classList.toggle('is-condensed', scrollY > 40);
    }

    return { init, onScroll };
  })();

  /* ---------------------------------------------------------
     ScrollController — progress bar + reveal-on-scroll
     --------------------------------------------------------- */
  const ScrollController = (() => {
    const progressBar = document.getElementById('scrollProgress');
    let ticking = false;

    function updateProgress() {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      progressBar.style.width = pct + '%';
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        NavigationController.onScroll(window.scrollY);
        updateProgress();
        BlueprintController.onScroll();
        WorkRowsController.onScroll();
        ticking = false;
      });
    }

    function initReveal() {
      const els = document.querySelectorAll('[data-reveal]');
      if (!('IntersectionObserver' in window)) {
        els.forEach((el) => el.classList.add('is-visible'));
        return;
      }
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
      els.forEach((el) => observer.observe(el));
    }

    function init() {
      initReveal();
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    return { init };
  })();

  /* ---------------------------------------------------------
     BlueprintController — Living Blueprint hero drawing
     Only listens to scroll while the hero is actually on screen.
     --------------------------------------------------------- */
  const BlueprintController = (() => {
    const hero = document.getElementById('home');
    const svg = document.getElementById('blueprint');
    const lines = Array.from(svg.querySelectorAll('.bp-line'));
    const lengths = [];
    let active = false;

    function prepare() {
      if (prefersReducedMotion) return;
      lines.forEach((el) => {
        if (el.tagName === 'circle') { lengths.push(0); el.style.opacity = '0'; return; }
        const len = el.getTotalLength();
        lengths.push(len);
        el.style.strokeDasharray = String(len);
        el.style.strokeDashoffset = String(len);
      });
    }

    function update() {
      if (prefersReducedMotion) return;
      const rect = hero.getBoundingClientRect();
      const total = rect.height + window.innerHeight;
      const progress = clamp((window.innerHeight - rect.top) / total, 0, 1);
      lines.forEach((el, i) => {
        if (el.tagName === 'circle') {
          el.style.opacity = progress > 0.82 ? '.9' : '0';
          return;
        }
        const draw = clamp(progress * 1.3, 0, 1);
        el.style.strokeDashoffset = String(lengths[i] * (1 - draw));
      });
    }

    function onScroll() { if (active) update(); }

    // Called once, when the loader's mark lands in the header. By then
    // update() has usually already snapped the lines straight to their
    // scroll-computed position (invisibly — the loader overlay was still
    // covering the hero) so there's nothing to actually draw from a cold
    // start; this briefly resets them to fully undrawn, then re-applies
    // that same target through a transition, so the house visibly
    // sketches itself in as the intro hands off, instead of just
    // appearing already-drawn the instant the overlay lifts.
    function revealIntro() {
      if (prefersReducedMotion) return;
      lines.forEach((el, i) => {
        el.style.transition = 'none';
        if (el.tagName === 'circle') { el.style.opacity = '0'; return; }
        el.style.strokeDashoffset = String(lengths[i]);
        el.style.transitionDelay = Math.min(i, 5) * 45 + 'ms';
      });
      void svg.getBoundingClientRect(); // force the reset above to commit before re-enabling transitions
      requestAnimationFrame(() => {
        lines.forEach((el) => {
          el.style.transition = el.tagName === 'circle'
            ? 'opacity .6s var(--ease)'
            : 'stroke-dashoffset 1.1s var(--ease)';
        });
        update();
        setTimeout(() => { lines.forEach((el) => { el.style.transition = ''; }); }, 1300);
      });
    }

    function init() {
      prepare();
      if (prefersReducedMotion || !('IntersectionObserver' in window)) { update(); return; }
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          active = entry.isIntersecting;
          if (active) update();
        });
      }, { threshold: 0 });
      observer.observe(hero);
    }

    return { init, onScroll, revealIntro };
  })();

  /* ---------------------------------------------------------
     HeroIntro — staggers the hero copy in as the loader's mark
     lands in the header, rather than it just being uncovered
     when the overlay lifts. The "hero-reveal" hidden state is
     ONLY ever added here, at runtime — never present in the
     markup — so a visitor with JS disabled always sees the hero
     at rest, the same guarantee the blueprint house above keeps.
     --------------------------------------------------------- */
  const HeroIntro = (() => {
    const hero = document.getElementById('home');
    const targets = hero
      ? ['.hero-eyebrow', '.hero-title', '.hero-sub', '.hero-cta']
          .map((sel) => hero.querySelector(sel))
          .filter(Boolean)
      : [];

    function arm() {
      if (prefersReducedMotion) return;
      targets.forEach((el, i) => {
        el.classList.add('hero-reveal');
        el.style.transitionDelay = i * 90 + 'ms';
      });
    }

    function release() {
      targets.forEach((el) => el.classList.add('is-visible'));
    }

    return { arm, release };
  })();

  /* ---------------------------------------------------------
     WorkRowsController — subtle scroll parallax on each Selected
     Work row's image, applied to a dedicated .work-row-media-inner
     wrapper (never the <img> itself) so this per-frame transform
     never fights the img's own CSS hover-zoom transition. Only rows
     currently near the viewport are recomputed on scroll — same
     active-flag pattern as BlueprintController above.
     --------------------------------------------------------- */
  const WorkRowsController = (() => {
    let rows = [];

    function update(row) {
      const rect = row.media.getBoundingClientRect();
      const total = rect.height + window.innerHeight;
      const progress = clamp((window.innerHeight - rect.top) / total, 0, 1);
      const range = rect.height * 0.08;
      const shift = (progress - 0.5) * range;
      row.inner.style.transform = `translateY(${shift.toFixed(1)}px)`;
    }

    function onScroll() {
      rows.forEach((row) => { if (row.active) update(row); });
    }

    function init() {
      if (prefersReducedMotion) return;
      const inners = document.querySelectorAll('.work-row-media-inner[data-parallax]');
      if (!inners.length) return;
      rows = Array.from(inners).map((inner) => ({
        inner, media: inner.closest('.work-row-media'), active: false
      }));

      if (!('IntersectionObserver' in window)) { rows.forEach(update); return; }
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          const row = rows.find((r) => r.media === entry.target);
          if (!row) return;
          row.active = entry.isIntersecting;
          if (row.active) update(row);
        });
      }, { threshold: 0 });
      rows.forEach((row) => observer.observe(row.media));
    }

    return { init, onScroll };
  })();

  /* ---------------------------------------------------------
     CursorController — desktop-only custom cursor
     --------------------------------------------------------- */
  const CursorController = (() => {
    function init() {
      if (!isFinePointer) return;
      const dot = document.getElementById('cursorDot');
      let tx = 0, ty = 0, cx = 0, cy = 0;

      window.addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; });

      function raf() {
        cx += (tx - cx) * 0.2;
        cy += (ty - cy) * 0.2;
        dot.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
        requestAnimationFrame(raf);
      }
      requestAnimationFrame(raf);

      document.querySelectorAll('a, button, .work-row').forEach((el) => {
        el.addEventListener('mouseenter', () => dot.classList.add('is-active'));
        el.addEventListener('mouseleave', () => dot.classList.remove('is-active'));
      });
      document.querySelectorAll('.art-item').forEach((el) => {
        el.addEventListener('mouseenter', () => dot.classList.add('is-view'));
        el.addEventListener('mouseleave', () => dot.classList.remove('is-view'));
      });
    }
    return { init };
  })();

  /* ---------------------------------------------------------
     ProjectGallery — vertical scroll-snap project viewer factory,
     shared by every Featured Project (Dar Nawara, Butterflackes...).
     Each call builds a reel of full-height slides from `images` and
     owns its own closure-scoped playback state (current index, lazy-
     load observer); only the project-level flags
     (state.activeProject/projectViewerOpen) are shared, matching
     brief §28. Navigation is the browser's native scroll-snap —
     wheel, trackpad, touch swipe and PageUp/Down all work for free;
     this module just keeps the counter/rail/blurred backdrop in sync
     with scroll position and exposes goTo() for the buttons/keyboard.
     --------------------------------------------------------- */

  // One board = the original JPEG (the fallback, and the only file that
  // has to exist when a new board is added) plus the AVIF/WebP ladder
  // that tools/optimize-images.py writes beside it in optimized/. The
  // widths listed by each gallery below must match what that script
  // produced for those files.
  function responsiveSource(jpg, stem, widths) {
    const set = (ext) => widths.map((w) => `${stem}-${w}.${ext} ${w}w`).join(', ');
    return { src: jpg, avif: set('avif'), webp: set('webp') };
  }

  function createProjectGallery({ projectKey, images, sizes, ids }) {
    const TOTAL = images.length;
    // `current` tracks the actual settled scroll position (updated from
    // the scroll handler, drives the counter/rail/background). `target`
    // tracks the last requested destination, updated synchronously the
    // instant goTo() is called. Keyboard/button nav increments from
    // `target`, not `current` — otherwise several rapid presses fired
    // before the first smooth-scroll settles would all read the same
    // stale `current` and coalesce into a single step instead of
    // accumulating.
    let current = 0;
    let target = 0;
    const ticks = [];
    const slideImgs = [];
    let io = null;
    let lazyReady = false;

    const card = document.getElementById(ids.card);
    const viewer = document.getElementById(ids.viewer);
    const bgA = document.getElementById(ids.bgA);
    const bgB = document.getElementById(ids.bgB);
    const closeBtn = document.getElementById(ids.closeBtn);
    const prevBtn = document.getElementById(ids.prevBtn);
    const nextBtn = document.getElementById(ids.nextBtn);
    const reel = document.getElementById(ids.reel);
    const rail = document.getElementById(ids.rail);
    const currentEl = document.getElementById(ids.currentEl);
    const totalEl = document.getElementById(ids.totalEl);

    let lastFocused = null;

    // Builds the reel + rail once from `images`, so no per-image markup
    // has to live in index.html. Every URL is parked in data-* for now —
    // hydrate() moves them into srcset/src as a slide scrolls near, and
    // that observer only starts when the viewer opens (setupLazyLoad in
    // open), so a 20-board gallery costs nothing at first paint and never
    // loads all 20 at once (brief §23).
    function buildReel() {
      images.forEach((image, i) => {
        const slide = document.createElement('div');
        slide.className = 'viewer-slide';
        const picture = document.createElement('picture');
        [['image/avif', image.avif], ['image/webp', image.webp]].forEach(([type, srcset]) => {
          const source = document.createElement('source');
          source.type = type;
          source.sizes = sizes;
          source.dataset.srcset = srcset;
          picture.appendChild(source);
        });
        const img = document.createElement('img');
        img.className = 'viewer-img';
        img.alt = `${ids.label} — image ${i + 1} of ${TOTAL}`;
        img.decoding = 'async';
        img.dataset.src = image.src;
        picture.appendChild(img);
        slide.appendChild(picture);
        reel.appendChild(slide);
        slideImgs.push(img);

        const tick = document.createElement('button');
        tick.type = 'button';
        tick.className = 'viewer-tick';
        tick.setAttribute('aria-label', `Go to image ${i + 1} of ${TOTAL}`);
        tick.addEventListener('click', () => goTo(i));
        rail.appendChild(tick);
        ticks.push(tick);
      });
      // Cap the rail's total height so a short gallery (Butterflackes,
      // 4 images) renders as compact ticks rather than four fat bars —
      // see .viewer-tick's flex:1 in style.css.
      rail.style.height = Math.min(TOTAL * 34, 380) + 'px';
    }

    // Sources first, then the fallback src, so the browser picks a format
    // once and the JPEG is never requested alongside the AVIF.
    function hydrate(slide) {
      slide.querySelectorAll('source[data-srcset]').forEach((source) => {
        source.srcset = source.dataset.srcset;
        delete source.dataset.srcset;
      });
      const img = slide.querySelector('img');
      if (img.dataset.src) {
        img.src = img.dataset.src;
        delete img.dataset.src;
      }
    }

    function setupLazyLoad() {
      if (lazyReady) return;
      lazyReady = true;
      const slides = Array.from(reel.children);
      if (!('IntersectionObserver' in window)) {
        slides.forEach(hydrate);
        return;
      }
      // rootMargin of one reel-height above/below means the current
      // slide plus its immediate neighbors are always ready before
      // they're reached — the brief's "preload next/previous", applied
      // uniformly instead of tracked by hand.
      io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          hydrate(entry.target);
          io.unobserve(entry.target);
        });
      }, { root: reel, rootMargin: '100% 0px', threshold: 0 });
      slides.forEach((slide) => io.observe(slide));
    }

    // The blurred backdrop reuses whichever file the browser picked for
    // the slide itself (img.currentSrc) — same bytes, no second download
    // of a full JPEG. If that board hasn't arrived yet, the layer swap
    // waits for its load so the two fade in together, unless the visitor
    // has moved on by then.
    function paintBackdrop(index) {
      const img = slideImgs[index];
      const paint = () => {
        if (current !== index || !img.currentSrc) return;
        const bgOut = [bgA, bgB].find((b) => b.classList.contains('is-active')) || bgA;
        if (bgOut.dataset.src === img.currentSrc) return;
        const bgIn = bgOut === bgA ? bgB : bgA;
        bgIn.dataset.src = img.currentSrc;
        bgIn.style.backgroundImage = `url('${img.currentSrc}')`;
        bgIn.classList.add('is-active');
        bgOut.classList.remove('is-active');
      };
      if (img.complete && img.currentSrc) paint();
      else img.addEventListener('load', paint, { once: true });
    }

    function updateChrome() {
      currentEl.textContent = pad2(current + 1);
      prevBtn.disabled = current === 0;
      nextBtn.disabled = current === TOTAL - 1;
      ticks.forEach((tick, i) => tick.classList.toggle('is-active', i === current));
      paintBackdrop(current);
    }

    let scrollTicking = false;
    let settleTimer = null;
    function onReelScroll() {
      if (scrollTicking) return;
      scrollTicking = true;
      requestAnimationFrame(() => {
        scrollTicking = false;
        const h = reel.clientHeight;
        if (!h) return;
        const raw = reel.scrollTop / h;
        const idx = clamp(Math.round(raw), 0, TOTAL - 1);
        if (idx !== current) { current = idx; updateChrome(); }

        // Sync target to wherever scrolling actually settles — covers
        // manual wheel/touch navigation (which never calls goTo, so
        // target would otherwise sit stale) without fighting an
        // in-flight goTo() animation, which keeps retargeting target
        // synchronously on every call: this only lands 150ms after
        // scrolling stops moving.
        clearTimeout(settleTimer);
        settleTimer = setTimeout(() => { target = current; }, 150);
      });
    }

    function goTo(index) {
      target = clamp(index, 0, TOTAL - 1);
      reel.scrollTo({ top: target * reel.clientHeight, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }

    function onKeydown(e) {
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); goTo(target + 1); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); goTo(target - 1); }
      else if (e.key === 'Home') { e.preventDefault(); goTo(0); }
      else if (e.key === 'End') { e.preventDefault(); goTo(TOTAL - 1); }
      else if (e.key === 'Tab') trapFocus(e, viewer);
    }

    function open() {
      state.activeProject = projectKey;
      state.projectViewerOpen = true;
      current = 0;
      target = 0;
      lastFocused = document.activeElement;

      lockScroll(projectKey, true);
      viewer.classList.add('is-open');
      viewer.setAttribute('aria-hidden', 'false');
      setupLazyLoad();
      reel.scrollTop = 0;
      updateChrome();
      document.addEventListener('keydown', onKeydown);
      reel.addEventListener('scroll', onReelScroll, { passive: true });
      closeBtn.focus();
    }

    function close() {
      state.projectViewerOpen = false;
      state.activeProject = null;
      viewer.classList.remove('is-open');
      viewer.setAttribute('aria-hidden', 'true');
      lockScroll(projectKey, false);
      document.removeEventListener('keydown', onKeydown);
      reel.removeEventListener('scroll', onReelScroll);
      clearTimeout(settleTimer);
      if (lastFocused) lastFocused.focus();
    }

    function init() {
      totalEl.textContent = pad2(TOTAL);
      buildReel();
      card.addEventListener('click', open);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
      });
      closeBtn.addEventListener('click', close);
      prevBtn.addEventListener('click', () => goTo(target - 1));
      nextBtn.addEventListener('click', () => goTo(target + 1));
    }

    return { init };
  }

  const DarNawaraGallery = createProjectGallery({
    projectKey: 'dar-nawara',
    images: Array.from({ length: 20 }, (_, i) =>
      responsiveSource(`Nawara/${i + 1}.jpg`, `Nawara/optimized/${i + 1}`, [800, 1200, 1626])),
    // portrait boards are height-bound inside the frame (86vh × 1626/2048)
    sizes: '(max-width: 760px) 100vw, 68vh',
    ids: {
      label: 'Dar Nawara',
      card: 'darCard', viewer: 'darViewer', bgA: 'darBgA', bgB: 'darBgB',
      closeBtn: 'darClose', prevBtn: 'darPrev', nextBtn: 'darNext',
      reel: 'darReel', rail: 'darRail',
      currentEl: 'darCurrent', totalEl: 'darTotal'
    }
  });

  const ButterflackesGallery = createProjectGallery({
    projectKey: 'butterflackes',
    images: [1, 2, 3, 4].map((n) =>
      responsiveSource(`assets/projects/butterflackes/${n}.jpg`, `assets/projects/butterflackes/optimized/${n}`, [800, 1200, 1626, 2000])),
    // landscape boards fill the frame's width (max 1040px)
    sizes: '(max-width: 760px) 100vw, 1040px',
    ids: {
      label: 'Butterflackes',
      card: 'butterflackesCard', viewer: 'butterflackesViewer', bgA: 'butterflackesBgA', bgB: 'butterflackesBgB',
      closeBtn: 'butterflackesClose', prevBtn: 'butterflackesPrev', nextBtn: 'butterflackesNext',
      reel: 'butterflackesReel', rail: 'butterflackesRail',
      currentEl: 'butterflackesCurrent', totalEl: 'butterflackesTotal'
    }
  });

  /* ---------------------------------------------------------
     PortfolioGallery — F5 Art asymmetric grid + artwork viewer
     --------------------------------------------------------- */
  const PortfolioGallery = (() => {
    let items = [];
    const grid = document.getElementById('artGrid');
    const viewer = document.getElementById('artViewer');
    const closeBtn = document.getElementById('artClose');
    const prevBtn = document.getElementById('artPrev');
    const nextBtn = document.getElementById('artNext');
    const imgEl = document.getElementById('artImg');
    const avifEl = document.getElementById('artSrcAvif');
    const webpEl = document.getElementById('artSrcWebp');
    const numEl = document.getElementById('artNum');
    const titleEl = document.getElementById('artTitle');
    const noteEl = document.getElementById('artNote');
    let lastFocused = null;

    function buildCaptions() {
      items = Array.from(grid.querySelectorAll('.art-item')).map((el, i) => {
        const cap = document.createElement('figcaption');
        cap.className = 'art-cap';
        cap.innerHTML =
          `<span class="art-cap-num">${pad2(i + 1)}</span>` +
          `<span class="art-cap-title">${el.dataset.title}</span>` +
          `<span class="art-cap-note">${el.dataset.note}</span>`;
        el.appendChild(cap);
        el.setAttribute('tabindex', '0');
        el.setAttribute('role', 'button');
        el.setAttribute('aria-label', `View artwork — ${el.dataset.title}`);
        // the viewer reuses the grid item's own <picture> ladder
        const avif = el.querySelector('source[type="image/avif"]');
        const webp = el.querySelector('source[type="image/webp"]');
        return {
          el,
          src: el.querySelector('img').getAttribute('src'),
          avif: avif ? avif.getAttribute('srcset') : '',
          webp: webp ? webp.getAttribute('srcset') : '',
          title: el.dataset.title,
          note: el.dataset.note
        };
      });
    }

    function render() {
      const item = items[state.activeArtwork];
      avifEl.srcset = item.avif; // sources before src, so the format is picked once
      webpEl.srcset = item.webp;
      imgEl.src = item.src;
      imgEl.alt = item.title;
      numEl.textContent = pad2(state.activeArtwork + 1) + ' / ' + pad2(items.length);
      titleEl.textContent = item.title;
      noteEl.textContent = item.note;
    }

    function goTo(index) {
      state.activeArtwork = (index + items.length) % items.length;
      render();
    }

    function onKeydown(e) {
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'ArrowRight') goTo(state.activeArtwork + 1);
      else if (e.key === 'ArrowLeft') goTo(state.activeArtwork - 1);
      else if (e.key === 'Tab') trapFocus(e, viewer);
    }

    function open(index) {
      state.activeArtwork = index;
      state.artViewerOpen = true;
      lastFocused = document.activeElement;
      lockScroll('art-viewer', true);
      viewer.classList.add('is-open');
      viewer.setAttribute('aria-hidden', 'false');
      render();
      document.addEventListener('keydown', onKeydown);
      closeBtn.focus();
    }

    function close() {
      state.artViewerOpen = false;
      viewer.classList.remove('is-open');
      viewer.setAttribute('aria-hidden', 'true');
      lockScroll('art-viewer', false);
      document.removeEventListener('keydown', onKeydown);
      if (lastFocused) lastFocused.focus();
    }

    function init() {
      buildCaptions();
      items.forEach((item, i) => {
        item.el.addEventListener('click', () => open(i));
        item.el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); }
        });
      });
      closeBtn.addEventListener('click', close);
      prevBtn.addEventListener('click', () => goTo(state.activeArtwork - 1));
      nextBtn.addEventListener('click', () => goTo(state.activeArtwork + 1));
    }

    return { init };
  })();

  /* ---------------------------------------------------------
     App bootstrap
     --------------------------------------------------------- */
  function init() {
    document.getElementById('footerYear').textContent = new Date().getFullYear();

    // The page boots scroll-locked (see body.is-locked in the HTML); the
    // loader in js/scroll-scene.js owns that lock now (it replaced the old
    // construction-line intro) and releases it by dispatching this event
    // once its animation — or its static/reduced-motion fallback — settles.
    lockScroll('loader', true);
    HeroIntro.arm();
    document.addEventListener('f5:loader-done', () => {
      lockScroll('loader', false);
      HeroIntro.release();
      BlueprintController.revealIntro();
    }, { once: true });

    NavigationController.init();
    BlueprintController.init();
    ScrollController.init();
    WorkRowsController.init();
    CursorController.init();
    DarNawaraGallery.init();
    ButterflackesGallery.init();
    PortfolioGallery.init();
  }

  // This script sits at the end of <body>, below every element it
  // touches, so it boots immediately rather than on DOMContentLoaded —
  // that event is held up by any synchronous script after us (the GSAP
  // CDN tags), and a hung CDN must not take the navigation and viewers
  // down with it. The DOMContentLoaded branch only matters if this file
  // is ever moved into <head>.
  if (document.readyState === 'loading' && !document.getElementById('cursorDot')) {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
