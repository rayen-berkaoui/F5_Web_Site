/* =============================================================
   F5 SCROLL SCENE
   Two additive modules layered on top of the existing site:

   Loader  — plays once per session. Draws two drafting rules in
             from the screen edges, then clones the shared #f5-mark
             paths into the loader SVG and draws them stroke by
             stroke (dasharray/dashoffset) behind a travelling pen,
             while a small meter tracks the page's REAL preload
             (fonts, load event, featured covers). Once both are
             done the finished mark flies into the header's logo
             slot and the page is released (see script.js, which
             owns the actual scroll-lock bookkeeping and just
             listens for the 'f5:loader-done' event dispatched
             here). Skip / Escape cut the whole thing short.

   Scene   — small, independent line-drawing figures (site plan,
             section cut, drafting compass, title-block stamp),
             one per section, each injected beside that section's
             own heading and drawn in with its own scroll-scrubbed
             ScrollTrigger. Deliberately NOT one shape morphing the
             length of the page — several distinct sketches instead,
             so different structures are moving at different times.
             The hero's own <svg id="blueprint"> house is untouched:
             it's the first thing visitors see, at rest or with JS
             disabled, and every figure below just continues that
             same thin hand-drafted line language down the page.

   Both modules no-op safely if GSAP/ScrollTrigger failed to load
   (e.g. the CDN is blocked) or motion is reduced.
   ============================================================= */
(function () {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  /* ---------------------------------------------------------
     One small hand-drafted study per section. Each figure is a
     handful of thin <path>s (a lead-in stroke reaching out from
     the heading, plus the structure itself) drawn in local
     coordinates — no shared viewBox with the hero house, because
     nothing here morphs into anything else. Mount points are the
     existing heading wrappers already in index.html.
     --------------------------------------------------------- */
  const FIGURES = [
    {
      key: 'site-plan', mount: '#projects .section-frame', className: 'figure-plan',
      viewBox: '0 0 260 260',
      paths: [
        'M0,26 L40,26',                                                          // lead-in from the heading
        'M40,220 L40,60 L160,60 L160,20 L220,20 L220,140 L160,140 L160,220 Z',   // L-shaped floor plan
        'M40,140 L160,140',                                                      // interior partition
        'M200,200 L200,170 M200,170 L193,181 M200,170 L207,181 M200,200 m-16,0 a16,16 0 1,0 32,0 a16,16 0 1,0 -32,0' // north-arrow compass rose
      ]
    },
    {
      key: 'section-cut', mount: '#about .about-head', className: 'figure-section',
      viewBox: '0 0 260 220',
      paths: [
        'M0,26 L34,26',
        'M60,190 L60,90 L140,26 L220,90 L220,190',                              // wall + roof profile, cut through
        'M34,190 L250,190',                                                     // ground line
        'M60,190 L48,178 M78,190 L66,178 M96,190 L84,178 M204,190 L192,178 M222,190 L210,178' // section-cut hatching
      ]
    },
    {
      key: 'drafting-compass', mount: '#portfolio .section-frame', className: 'figure-compass',
      mobile: true, // the one figure kept on phones — see .figure-compass in scroll-scene.css
      viewBox: '0 0 200 240',
      paths: [
        'M0,20 L38,20',
        'M100,20 L44,214',                                                      // compass leg
        'M100,20 L152,150',                                                     // compass leg
        'M100,20 m-7,0 a7,7 0 1,0 14,0 a7,7 0 1,0 -14,0',                        // hinge
        'M44,214 A112,112 0 0,0 152,150'                                        // the arc it just swept
      ]
    },
    {
      key: 'title-block', mount: '#contact .contact-inner', className: 'figure-stamp',
      viewBox: '0 0 160 160',
      paths: [
        'M10,10 L150,10 L150,150 L10,150 Z',
        'M10,118 L150,118 M92,118 L92,150',
        'M10,4 L10,16 M4,10 L16,10 M150,4 L150,16 M144,10 L156,10 M10,144 L10,156 M4,150 L16,150 M150,144 L150,156 M144,150 L156,150' // corner crosshairs
      ]
    }
  ];

  function dispatchLoaderDone() {
    document.dispatchEvent(new CustomEvent('f5:loader-done'));
  }

  /* ===========================================================
     LOADER
     =========================================================== */
  const Loader = (() => {
    const overlay = document.getElementById('loader');
    if (!overlay) return { init() {} };

    const svg = document.getElementById('loaderSvg');
    const grid = overlay.querySelector('.loader-grid');
    const strokesLayer = document.getElementById('loaderStrokes');
    const guides = document.getElementById('loaderGuides');
    const pen = document.getElementById('loaderPen');
    const ruleLeft = document.getElementById('loaderRuleLeft');
    const ruleRight = document.getElementById('loaderRuleRight');
    const glow = document.getElementById('loaderGlow');
    const pct = document.getElementById('loaderPct');
    const skipBtn = document.getElementById('loaderSkip');
    const sourceSymbol = document.getElementById('f5-mark');
    const headerMark = document.querySelector('.brand-mark');
    const brandLink = document.querySelector('.brand');
    const caption = document.getElementById('loaderCaption');
    const captionLine = document.getElementById('loaderCaptionLine');

    const SESSION_KEY = 'f5-loader-seen';
    const MAX_MS = 5400;          // hard budget for the whole intro, handoff included
    const HANDOFF_S = 0.7;        // the flight into the header slot
    const DRAW_BUDGET = 2.3;      // seconds, split across all 6 strokes by relative length
    const STROKE_OVERLAP = 0.045; // each stroke starts this early, so the pen never dead-stops
    const HOLD_MS = 600;          // pause after the mark resolves, before the handoff
    // The overlay's own --bg, warmed a few degrees while the mark draws — a
    // lamp switching on over the table. The handoff below fades from this
    // SAME rgb to transparent, so the two tweens read as one continuous beat.
    const BG_WARM = 'rgb(248,234,208)';
    const BG_WARM_TRANSPARENT = 'rgba(248,234,208,0)';

    // Clones of the SAME #f5-mark paths (not retraced copies), so the
    // drawn result stays pixel-identical to the header/footer mark —
    // one pencil, one shape, everywhere it appears. Each clone's own
    // length sets how large a share of DRAW_BUDGET it gets, so the
    // pen appears to move at a roughly constant speed rather than
    // spending equal time on a short stroke and a long one.
    //
    // vector-effect:non-scaling-stroke makes the browser resolve
    // stroke-dasharray in SCREEN pixels, while getTotalLength() answers
    // in user units. This SVG renders at ~2.3× its 200-unit viewBox, so
    // every dash is multiplied by that ratio (k) — without it the dash
    // covers less than half of each path and the mark never finishes.
    function buildStrokes() {
      const k = (svg.getBoundingClientRect().width / svg.viewBox.baseVal.width) || 1;
      const sourcePaths = Array.from(sourceSymbol.querySelectorAll('path'));
      const strokes = sourcePaths.map((sp) => {
        const clone = sp.cloneNode();
        clone.classList.add('loader-stroke');
        strokesLayer.appendChild(clone);
        return { el: clone, len: clone.getTotalLength() };
      });
      const totalLen = strokes.reduce((sum, s) => sum + s.len, 0) || 1;
      strokes.forEach((s) => {
        s.dash = s.len * k;
        gsap.set(s.el, { strokeDasharray: s.dash, strokeDashoffset: s.dash });
        s.duration = Math.max(0.22, (s.len / totalLen) * DRAW_BUDGET);
      });
      return strokes;
    }

    function prepareCaptionLine() {
      const len = captionLine.getTotalLength();
      gsap.set(captionLine, { strokeDasharray: len, strokeDashoffset: len });
    }

    // Repositions the pen dot to the exact point along `pathEl` that's
    // currently being drawn — called on every tick of that stroke's own
    // dashoffset tween, using the SAME progress, so the dot never drifts
    // out of sync with the line tip it's supposed to be riding.
    function trackPen(pathEl, len) {
      return function () {
        const pt = pathEl.getPointAtLength(len * this.progress());
        pen.setAttribute('cx', pt.x.toFixed(2));
        pen.setAttribute('cy', pt.y.toFixed(2));
      };
    }

    // The construction sequence: the two drafting rules are drawn across
    // the screen from the left and right edges, the corner guides snap
    // in, the pen picks up at the first stroke's start and all 6 paths
    // draw in order as ONE pen movement — the first eases in from rest,
    // the last eases out to a stop, and everything between runs at a
    // constant speed with each stroke picked up STROKE_OVERLAP before
    // the previous one lands. Then the pen/guides retire and the
    // linework resolves from pencil to brass — that is the beat the
    // returned promise settles on; the caption wiping open beneath it
    // keeps playing through the hold that follows.
    function drawMark(strokes) {
      const first = strokes[0];
      const startPt = first.el.getPointAtLength(0);
      pen.setAttribute('cx', startPt.x.toFixed(2));
      pen.setAttribute('cy', startPt.y.toFixed(2));

      return new Promise((resolve) => {
        const tl = gsap.timeline();
        tl.fromTo(ruleLeft, { scaleX: 0 }, { scaleX: 1, duration: 0.65, ease: 'power2.out' }, 0);
        tl.fromTo(ruleRight, { scaleX: 0 }, { scaleX: 1, duration: 0.65, ease: 'power2.out' }, 0.08);
        tl.to(guides, { opacity: 1, duration: 0.35, ease: 'power1.out' }, 0.25);
        tl.to(glow, { opacity: 1, duration: 1.1, ease: 'power1.out' }, 0.3);
        tl.to(overlay, { backgroundColor: BG_WARM, duration: 1.3, ease: 'power1.inOut' }, 0.3);
        tl.to(pen, { opacity: 1, duration: 0.2 }, 0.45);
        const lastIdx = strokes.length - 1;
        strokes.forEach((s, i) => {
          const ease = i === 0 ? 'power1.in' : (i === lastIdx ? 'power1.out' : 'none');
          tl.to(s.el, {
            strokeDashoffset: 0, duration: s.duration, ease,
            onUpdate: trackPen(s.el, s.len)
          }, i === 0 ? 0.55 : `-=${STROKE_OVERLAP}`);
        });
        tl.to(pen, { opacity: 0, duration: 0.25 });
        tl.to(guides, { opacity: 0, duration: 0.35 }, '<');
        tl.to(glow, { opacity: 0, duration: 0.5 }, '<');
        tl.call(() => { strokesLayer.classList.add('is-resolved'); resolve(); });
        tl.call(() => caption.classList.add('is-visible'), null, '-=0.15');
        tl.to(captionLine, { strokeDashoffset: 0, duration: 0.5, ease: 'power2.out' }, '<');
      });
    }

    // Where the header actually paints the mark. .brand-mark's own box
    // is 38px wide, but #f5-mark's 200×186 viewBox is letterboxed
    // (xMidYMid meet) into that 220×120 viewBox, so the rendered glyph is
    // only ~22px wide, centred in the box. Measure the instantiated <use>
    // when the browser reports it, otherwise fall back to the same
    // letterbox arithmetic — both answers are the GLYPH's geometry box,
    // like strokesLayer.getBoundingClientRect() on the loader side.
    function measureHeaderMark() {
      const box = headerMark.getBoundingClientRect();
      const use = headerMark.querySelector('use');
      if (use) {
        const r = use.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && r.width <= box.width + 1 && r.height <= box.height + 1) return r;
      }
      const vb = headerMark.viewBox.baseVal;                                   // 220×120
      const sym = sourceSymbol.viewBox.baseVal;                                // 200×186
      const glyph = strokesLayer.getBBox();                                    // the paths' own extent within that
      const unit = (box.width / vb.width) * Math.min(vb.width / sym.width, vb.height / sym.height);
      const originX = box.left + (box.width - sym.width * unit) / 2;
      const originY = box.top + (box.height - sym.height * unit) / 2;
      return {
        left: originX + glyph.x * unit,
        top: originY + glyph.y * unit,
        width: glyph.width * unit,
        height: glyph.height * unit
      };
    }

    // Flies the drawn mark into the header slot. The header's own mark
    // stays hidden until the loader's copy has landed (see playFull /
    // finish), so there is never a moment with two marks on screen; the
    // brass linework is eased back to the header's pencil colour during
    // the flight so the swap on landing is invisible.
    function handoff() {
      if (!headerMark) return gsap.to(overlay, { opacity: 0, duration: 0.4 });
      const box = svg.getBoundingClientRect();            // the element gsap transforms (about its centre)
      const from = strokesLayer.getBoundingClientRect();  // the glyph drawn inside it
      const to = measureHeaderMark();
      const scale = to.width / Math.max(from.width, 1);
      const cx = box.left + box.width / 2, cy = box.top + box.height / 2;
      const gx = from.left + from.width / 2, gy = from.top + from.height / 2;
      const dx = (to.left + to.width / 2) - (cx + (gx - cx) * scale);
      const dy = (to.top + to.height / 2) - (cy + (gy - cy) * scale);

      strokesLayer.classList.add('is-landing');
      const tl = gsap.timeline();
      tl.to(svg, { x: dx, y: dy, scale, transformOrigin: '50% 50%', duration: HANDOFF_S, ease: 'power3.inOut' }, 0)
        .to([caption, captionLine, ruleLeft, ruleRight, pct, skipBtn, grid], { opacity: 0, duration: 0.3 }, 0)
        // fade the sheet, not the overlay, so the flying mark stays solid until it lands
        .to(overlay, { backgroundColor: BG_WARM_TRANSPARENT, duration: 0.45, ease: 'power1.inOut' }, HANDOFF_S - 0.45);
      return tl;
    }

    function timelinePromise(tl) {
      return new Promise((resolve) => { tl.eventCallback('onComplete', resolve); });
    }

    function wait(ms) {
      return new Promise((resolve) => setTimeout(resolve, ms));
    }

    // Real preload progress — the things the intro is genuinely waiting
    // on: the web fonts, the page's own load event, and the featured-
    // project covers (the first images below the fold; they're marked
    // loading="lazy" in the markup, so they are nudged to load now while
    // the network is otherwise idle). The 20 Dar Nawara boards are NOT
    // part of this — they belong to the viewer, not the first paint.
    // Drives the #loaderPct meter; a failed image counts as done so a
    // missing file can never stall the intro.
    function startPreload() {
      const items = [];
      const meter = { shown: 0 };
      let done = 0;

      function render() {
        const target = Math.round((done / items.length) * 100);
        gsap.to(meter, {
          shown: target, duration: 0.5, ease: 'power1.out', overwrite: true,
          onUpdate() {
            const n = Math.round(meter.shown);
            pct.textContent = String(n).padStart(2, '0') + '%';
          }
        });
      }
      function track(promise) {
        items.push(promise.then(() => { done += 1; render(); }));
      }

      track(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve());
      track(new Promise((resolve) => {
        if (document.readyState === 'complete') resolve();
        else window.addEventListener('load', resolve, { once: true });
      }));
      document.querySelectorAll('img[data-intro-preload]').forEach((img) => {
        track(new Promise((resolve) => {
          if (img.complete && img.naturalWidth) { resolve(); return; }
          img.addEventListener('load', resolve, { once: true });
          img.addEventListener('error', resolve, { once: true });
          img.loading = 'eager';
        }));
      });
      render();
      return Promise.all(items);
    }

    async function playFull(preload) {
      const started = performance.now();
      if (headerMark) gsap.set(headerMark, { opacity: 0 }); // the loader's mark IS the header mark until it lands
      const strokes = buildStrokes();
      prepareCaptionLine();
      await drawMark(strokes);
      // The dash was only needed while drawing; drop it so the finished
      // mark can't show a hairline gap once the SVG is scaled for the handoff.
      strokes.forEach((s) => gsap.set(s.el, { strokeDasharray: 'none', strokeDashoffset: 0 }));
      await wait(HOLD_MS); // hold, so the finished mark registers
      // Wait for the real preload — but never past the point where the
      // handoff could still finish inside MAX_MS; the meter just stops.
      const elapsed = performance.now() - started;
      await Promise.race([preload, wait(Math.max(0, MAX_MS - HANDOFF_S * 1000 - 150 - elapsed))]);
      await timelinePromise(handoff());
    }

    function playFast(cb) {
      gsap.to(overlay, {
        opacity: 0, duration: 0.4,
        onComplete: () => { overlay.style.display = 'none'; cb(); }
      });
    }

    function playStatic(cb) {
      overlay.classList.add('is-static');
      gsap.to(overlay, {
        opacity: 0, duration: 0.3, delay: 0.2,
        onComplete: () => { overlay.style.display = 'none'; cb(); }
      });
    }

    function init() {
      // The inline failsafe in index.html only exists for the case where
      // this script never got to run (a hung CDN). If it already fired,
      // honour it; otherwise it's ours to cancel from here on.
      clearTimeout(window.F5_LOADER_FAILSAFE);
      if (!hasGSAP || overlay.hasAttribute('data-forced')) {
        overlay.style.display = 'none';
        dispatchLoaderDone();
        return;
      }

      if (prefersReducedMotion) { playStatic(dispatchLoaderDone); return; }

      let seen = false;
      try { seen = sessionStorage.getItem(SESSION_KEY) === '1'; } catch (err) { /* storage blocked — treat as first visit */ }
      if (seen) { playFast(dispatchLoaderDone); return; }
      try { sessionStorage.setItem(SESSION_KEY, '1'); } catch (err) { /* ignore */ }

      let done = false;
      let capTimer = null;
      function onKeydown(e) { if (e.key === 'Escape') skip(); }
      function finish() {
        if (done) return;
        done = true;
        clearTimeout(capTimer);
        document.removeEventListener('keydown', onKeydown);
        gsap.killTweensOf([overlay, svg, grid, glow, guides, pen, caption, captionLine, ruleLeft, ruleRight, pct, skipBtn, '.loader-stroke']);
        gsap.set(overlay, { opacity: 0, display: 'none' });
        if (headerMark) gsap.set(headerMark, { clearProps: 'opacity' });
        dispatchLoaderDone();
      }
      // Skip / Escape: cut the whole sequence, hand the page back at once
      // and put keyboard focus where the mark would have landed.
      function skip() {
        if (done) return;
        finish();
        if (brandLink) brandLink.focus({ preventScroll: true });
      }
      skipBtn.addEventListener('click', skip);
      document.addEventListener('keydown', onKeydown);
      overlay.classList.add('is-playing');

      playFull(startPreload()).then(finish, (err) => { finish(); console.error(err); });
      capTimer = setTimeout(finish, MAX_MS); // hard cap: never trap a visitor behind the loader
    }

    return { init };
  })();

  /* ===========================================================
     SCENE — per-section line-drawing figures
     =========================================================== */
  const Scene = (() => {
    const isNarrow = () => window.innerWidth < 760;

    function buildFigure(cfg) {
      const mountEl = document.querySelector(cfg.mount);
      if (!mountEl) return null;

      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('viewBox', cfg.viewBox);
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('class', 'scene-figure ' + cfg.className);

      const pathEls = cfg.paths.map((d) => {
        const p = document.createElementNS(SVG_NS, 'path');
        p.setAttribute('d', d);
        svg.appendChild(p);
        return p;
      });

      mountEl.insertBefore(svg, mountEl.firstChild);
      return { svg, mountEl, pathEls };
    }

    // Each figure's paths draw in (dashoffset -> 0) in a short stagger,
    // scrubbed against its OWN section entering view — independent of
    // every other figure, so several distinct structures are mid-draw
    // at different scroll positions rather than one thing morphing.
    function animate(figure) {
      const lengths = figure.pathEls.map((p) => p.getTotalLength());
      figure.pathEls.forEach((p, i) => {
        gsap.set(p, { strokeDasharray: lengths[i], strokeDashoffset: lengths[i] });
      });
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: figure.mountEl,
          start: 'top 85%',
          end: 'top 30%',
          scrub: 0.6
        }
      });
      figure.pathEls.forEach((p, i) => {
        tl.to(p, { strokeDashoffset: 0, ease: 'none', duration: 1 }, i * 0.18);
      });
      return tl;
    }

    let mounted = [];

    function unmountAll() {
      mounted.forEach((figure) => {
        if (figure.timeline) {
          if (figure.timeline.scrollTrigger) figure.timeline.scrollTrigger.kill();
          figure.timeline.kill();
        }
        figure.svg.remove();
      });
      mounted = [];
    }

    function mountAll() {
      unmountAll();
      // On phones only the compass survives (flagged mobile:true), parked
      // beside the Portfolio heading — the rest are a desktop/tablet
      // embellishment. See the 760px rules in scroll-scene.css.
      const narrow = isNarrow();
      mounted = FIGURES.filter((cfg) => !narrow || cfg.mobile).map(buildFigure).filter(Boolean);
      mounted.forEach((figure) => { figure.timeline = animate(figure); });
    }

    let resizeTimer = null;
    function onResize() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(mountAll, 250);
    }

    function init() {
      if (prefersReducedMotion || !hasGSAP) return;
      gsap.registerPlugin(ScrollTrigger);
      mountAll();
      window.addEventListener('resize', onResize);
    }

    return { init };
  })();

  /* ===========================================================
     SHEETS — Selected Work rows, revealed as drafting sheets
     Every edge/corner/image/text piece of a .work-row starts at
     its normal, fully-visible CSS value — a visitor with no JS or
     a failed GSAP CDN still sees a complete, static drafting
     sheet. This module is the ONLY thing that ever pulls a row
     back to a hidden/collapsed starting point (gsap.set, at
     runtime), immediately before that row's own ScrollTrigger
     reveals it — same defensive shape as BlueprintController's
     revealIntro() in script.js. Each row is independent, so the
     two projects don't read as one template stamped twice.
     =========================================================== */
  const Sheets = (() => {
    function animateRow(row) {
      const edgeTop = row.querySelector('.work-row-edge.top');
      const edgeBottom = row.querySelector('.work-row-edge.bottom');
      const edgeLeft = row.querySelector('.work-row-edge.left');
      const edgeRight = row.querySelector('.work-row-edge.right');
      const corners = row.querySelectorAll('.work-row-corner');
      const media = row.querySelector('.work-row-media');
      const tbCells = row.querySelectorAll('.tb-cell');
      const name = row.querySelector('.work-row-name');
      const foot = row.querySelector('.work-row-foot');
      if (!edgeTop || !media) return;

      gsap.set([edgeTop, edgeBottom], { scaleX: 0 });
      gsap.set([edgeLeft, edgeRight], { scaleY: 0 });
      gsap.set(corners, { opacity: 0 });
      gsap.set(media, { clipPath: 'inset(0 0 100% 0)' });
      gsap.set([tbCells, name, foot], { opacity: 0, y: 14 });

      gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 82%', once: true } })
        .to([edgeTop, edgeBottom], { scaleX: 1, duration: 0.7, ease: 'power2.out' }, 0)
        .to([edgeLeft, edgeRight], { scaleY: 1, duration: 0.7, ease: 'power2.out' }, 0)
        .to(corners, { opacity: 1, duration: 0.4 }, 0.3)
        .to(media, { clipPath: 'inset(0 0 0% 0)', duration: 0.9, ease: 'power3.inOut' }, 0.25)
        .to(tbCells, { opacity: 1, y: 0, duration: 0.6, stagger: 0.08, ease: 'power2.out' }, 0.5)
        .to(name, { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out' }, 0.6)
        .to(foot, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }, 0.8);
    }

    function init() {
      if (prefersReducedMotion || !hasGSAP) return;
      gsap.registerPlugin(ScrollTrigger);
      document.querySelectorAll('.work-row').forEach(animateRow);
    }

    return { init };
  })();

  function boot() {
    Loader.init();
    Scene.init();
    Sheets.init();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

/* ---------------------------------------------------------------
   TUNING NOTES (see chat reply for the full version)
   - Each figure's draw window (start:'top 85%', end:'top 30%') is
     eyeballed, not measured — a figure whose section is very tall
     (e.g. #about) may finish drawing well before the reader scrolls
     past it. Fine for now; revisit per-section if it reads as early.
   - Figure paths are authored per-figure in local coordinates, not
     shared with the hero house's 900x560 space, since nothing here
     morphs into anything else.
   --------------------------------------------------------------- */
