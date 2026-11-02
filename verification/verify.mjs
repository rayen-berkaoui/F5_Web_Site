// Task 8 verification harness. Usage: node verify.mjs <url> <shots-dir>
import { chromium } from 'playwright';
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [,, URL, OUT] = process.argv;
const browser = await chromium.launch({ channel: 'chromium' });
const report = {};
const ok = (name, pass, detail) => { report[name] = { pass: !!pass, detail }; console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''}`); };

function attachConsole(page, bucket) {
  page.on('console', m => { if (m.type() === 'error') bucket.errors.push(m.text()); if (m.type() === 'warning') bucket.warnings.push(m.text()); });
  page.on('pageerror', e => bucket.errors.push('pageerror: ' + e.message));
  page.on('requestfailed', r => { if (!/cdn\.jsdelivr\.net/.test(r.url()) || !bucket.allowCdnFail) bucket.failed.push(r.url() + ' ' + (r.failure()?.errorText || '')); });
  page.on('response', r => { if (r.status() >= 400) bucket.failed.push(r.url() + ' HTTP ' + r.status()); });
}
const newBucket = (allowCdnFail = false) => ({ errors: [], warnings: [], failed: [], allowCdnFail });
const openCard = async (page, sel) => { await page.$eval(`${sel} .work-row-name`, e => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await page.waitForTimeout(200); await page.click(`${sel} .work-row-name`); };
const unlocked = (page) => page.waitForFunction(() => !document.body.classList.contains('is-locked'), null, { timeout: 12000 });

/* ---------- 1 + 2 + 3: intro on a fresh desktop context ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(); const b = newBucket(); attachConsole(page, b);
  await page.goto(URL, { waitUntil: 'domcontentloaded' });

  // wait for the resolved beat (all 6 strokes fully drawn), then let the brass settle
  // the resolved beat is followed by a 350ms hold before the handoff starts — screenshot + sample inside that window
  await page.waitForFunction(() => document.getElementById('loaderStrokes').classList.contains('is-resolved'), null, { timeout: 8000 });
  await page.screenshot({ path: `${OUT}/8-2_mark_drawn.png` });
  const drawnState = await page.evaluate(() => {
    const strokes = [...document.querySelectorAll('.loader-stroke')];
    return { count: strokes.length, offsets: strokes.map(p => getComputedStyle(p).strokeDashoffset), dash: strokes.map(p => getComputedStyle(p).strokeDasharray) };
  });
  // pixel check: sample 60 points along each of the 6 paths in screen space and confirm ink under each
  const samples = await page.evaluate(() => {
    const out = [];
    document.querySelectorAll('.loader-stroke').forEach((p, si) => {
      const len = p.getTotalLength(); const m = p.getScreenCTM();
      for (let i = 0; i <= 60; i++) { const pt = p.getPointAtLength(len * i / 60).matrixTransform(m); out.push([si, Math.round(pt.x), Math.round(pt.y)]); }
    });
    return out;
  });
  const png = PNG.sync.read(fs.readFileSync(`${OUT}/8-2_mark_drawn.png`));
  const darkAt = (x, y) => { let best = 999; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const i = ((y + dy) * png.width + (x + dx)) * 4; if (i < 0 || i >= png.data.length) continue; best = Math.min(best, png.data[i] + png.data[i+1] + png.data[i+2]); } return best; };
  const misses = samples.filter(([, x, y]) => darkAt(x, y) > 560);
  ok('8.2 mark draws to completion (all 6 strokes at offset 0)', drawnState.count === 6 && drawnState.offsets.every(o => parseFloat(o) === 0), drawnState);
  ok('8.2 no gaps: ink found under every sampled path point', misses.length === 0, `${samples.length - misses.length}/${samples.length} points inked${misses.length ? ' — misses at stroke/x/y ' + JSON.stringify(misses.slice(0, 8)) : ''}`);

  // handoff: header mark must stay hidden while the loader copy flies; record the last glyph rect before it vanishes
  await page.waitForFunction(() => document.getElementById('loaderStrokes').classList.contains('is-landing'), null, { timeout: 8000 });
  let frames = 0, headerHiddenDuringFlight = true, lastGlyph = null, shotTaken = false;
  while (true) {
    const st = await page.evaluate(() => {
      const g = document.getElementById('loaderStrokes').getBoundingClientRect();
      return { loaderShown: getComputedStyle(document.getElementById('loader')).display !== 'none', hdrOpacity: getComputedStyle(document.querySelector('.brand-mark')).opacity, glyph: [g.left, g.top, g.width, g.height] };
    });
    if (!st.loaderShown) break;
    frames++; if (st.hdrOpacity !== '0') headerHiddenDuringFlight = false; lastGlyph = st.glyph;
    if (frames === 14 && !shotTaken) { await page.screenshot({ path: `${OUT}/8-3_mid_handoff.png`, clip: { x: 0, y: 0, width: 720, height: 300 } }); shotTaken = true; }
  }
  const landed = await page.evaluate(() => {
    const u = document.querySelector('.brand-mark use').getBoundingClientRect();
    return { unlockAt: Math.round(performance.now()), dcl: Math.round(performance.timing.domContentLoadedEventStart - performance.timing.navigationStart), hdrOpacity: getComputedStyle(document.querySelector('.brand-mark')).opacity, locked: document.body.classList.contains('is-locked'), headerUse: [u.left, u.top, u.width, u.height], loaderDisplay: getComputedStyle(document.getElementById('loader')).display };
  });
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT}/8-3_landed_header.png`, clip: { x: 0, y: 0, width: 720, height: 120 } });
  await page.screenshot({ path: `${OUT}/8-3_landed_full.png` });
  const dl = lastGlyph && landed.headerUse ? lastGlyph.map((v, i) => +(v - landed.headerUse[i]).toFixed(1)) : null;
  ok('8.3 header mark hidden during the whole flight (no double image)', headerHiddenDuringFlight && landed.hdrOpacity === '1' && landed.loaderDisplay === 'none', { framesObserved: frames, hdrOpacityAfter: landed.hdrOpacity });
  ok('8.3 loader glyph lands on the header slot', dl && Math.abs(dl[0]) < 3 && Math.abs(dl[1]) < 3 && Math.abs(dl[2]) < 3, { lastLoaderGlyph: lastGlyph?.map(v => +v.toFixed(1)), headerUse: landed.headerUse.map(v => +v.toFixed(1)), delta_left_top_w_h: dl });
  ok('8.3 body.is-locked gone within 5s', !landed.locked && landed.unlockAt <= 5000, `unlocked at ${landed.unlockAt} ms after navigation start (DOMContentLoaded at ${landed.dcl} ms → ${landed.unlockAt - landed.dcl} ms after DCL)`);
  await page.waitForTimeout(800);
  ok('8.1 zero console errors / page errors on load (desktop 1440)', b.errors.length === 0 && b.failed.length === 0, { errors: b.errors, failedRequests: b.failed });
  ok('8.1 zero console warnings on load (desktop 1440)', b.warnings.length === 0, { warnings: b.warnings });
  await ctx.close();
}

/* ---------- 4: Skip button, Escape ---------- */
for (const how of ['skip-button', 'escape']) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(); const b = newBucket(); attachConsole(page, b);
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.getElementById('loader').classList.contains('is-playing'));
  await page.waitForTimeout(600); // mid-draw
  const t0 = await page.evaluate(() => performance.now());
  if (how === 'skip-button') await page.click('#loaderSkip'); else await page.keyboard.press('Escape');
  await unlocked(page);
  const st = await page.evaluate(() => ({ dt: Math.round(performance.now()), loader: getComputedStyle(document.getElementById('loader')).display, hdr: getComputedStyle(document.querySelector('.brand-mark')).opacity, focus: document.activeElement.className, canScroll: getComputedStyle(document.body).overflow }));
  await page.mouse.wheel(0, 600); await page.waitForTimeout(400);
  const scrolled = await page.evaluate(() => scrollY);
  await page.screenshot({ path: `${OUT}/8-4_after_${how}.png`, clip: { x: 0, y: 0, width: 1440, height: 400 } });
  ok(`8.4 ${how} cuts the intro and releases the page`, st.loader === 'none' && st.hdr === '1' && st.canScroll !== 'hidden' && scrolled > 0, { releasedMs: st.dt - Math.round(t0), focusAfter: st.focus, scrollYAfterWheel: scrolled, errors: b.errors });
  await ctx.close();
}

/* ---------- 5: viewers at 1440 and 390 ---------- */
async function viewerSuite(page, key, total, label) {
  const ids = { card: `#${key}Card`, viewer: `#${key}Viewer`, cur: `#${key}Current`, next: `#${key}Next`, prev: `#${key}Prev`, close: `#${key}Close`, reel: `#${key}Reel` };
  const cur = () => page.$eval(ids.cur, e => e.textContent);
  const isOpen = () => page.$eval(ids.viewer, e => e.classList.contains('is-open') && e.getAttribute('aria-hidden') === 'false');
  const steps = [];
  await openCard(page, ids.card); await page.waitForTimeout(700);
  steps.push(['open', await isOpen(), await cur()]);
  const rendered = await page.$eval(ids.reel, r => { const img = r.querySelector('img'); return { src: img.currentSrc.split('/').pop(), w: Math.round(img.getBoundingClientRect().width), natural: img.naturalWidth }; });
  await page.click(ids.next); await page.waitForTimeout(800); steps.push(['next-btn', await cur()]);
  await page.keyboard.press('ArrowDown'); await page.waitForTimeout(800); steps.push(['ArrowDown', await cur()]);
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(800); steps.push(['ArrowRight', await cur()]);
  const reelBox = await page.$eval(ids.reel, r => { const b = r.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
  await page.mouse.move(reelBox.x, reelBox.y); await page.mouse.wheel(0, 900); await page.waitForTimeout(1100); steps.push(['wheel-down', await cur()]);
  await page.mouse.wheel(0, -900); await page.waitForTimeout(1100); steps.push(['wheel-up', await cur()]);
  await page.keyboard.press('ArrowUp'); await page.waitForTimeout(800); steps.push(['ArrowUp', await cur()]);
  await page.click(ids.prev); await page.waitForTimeout(800); steps.push(['prev-btn', await cur()]);
  await page.keyboard.press('End'); await page.waitForTimeout(1200); steps.push(['End', await cur()]);
  await page.screenshot({ path: `${OUT}/8-5_${key}_${label}_last.png` });
  await page.keyboard.press('Home'); await page.waitForTimeout(1200); steps.push(['Home', await cur()]);
  await page.screenshot({ path: `${OUT}/8-5_${key}_${label}_first.png` });
  await page.keyboard.press('Escape'); await page.waitForTimeout(600);
  const afterEsc = await page.evaluate((v) => ({ open: document.querySelector(v).classList.contains('is-open'), hidden: document.querySelector(v).getAttribute('aria-hidden'), locked: document.body.classList.contains('is-locked'), focus: document.activeElement.id }), ids.viewer);
  steps.push(['Escape-close', afterEsc]);
  await openCard(page, ids.card); await page.waitForTimeout(700); steps.push(['reopen', await isOpen(), await cur()]);
  await page.click(ids.close); await page.waitForTimeout(600);
  const afterBtn = await page.evaluate((v) => ({ open: document.querySelector(v).classList.contains('is-open'), locked: document.body.classList.contains('is-locked'), focus: document.activeElement.id }), ids.viewer);
  steps.push(['close-btn', afterBtn]);
  // expected counter after each step, clamped to the gallery length (Butterflackes has only 4 boards)
  const delta = { open: 0, 'next-btn': 1, ArrowDown: 1, ArrowRight: 1, 'wheel-down': 1, 'wheel-up': -1, ArrowUp: -1, 'prev-btn': -1 };
  const expect = {}; let idx = 0;
  for (const s of steps) { if (s[0] in delta) idx = Math.max(0, Math.min(total - 1, idx + delta[s[0]])); else if (s[0] === 'End') idx = total - 1; else if (s[0] === 'Home') idx = 0; else continue; expect[s[0]] = String(idx + 1).padStart(2, '0'); }
  const bad = steps.filter(s => (s[0] in expect) && (s[s.length - 1] !== expect[s[0]] && s[2] !== expect[s[0]]));
  const pass = steps[0][1] === true && bad.length === 0 && !afterEsc.open && afterEsc.hidden === 'true' && !afterEsc.locked && afterEsc.focus === `${key}Card` && steps.find(s => s[0] === 'reopen')[1] === true && !afterBtn.open && !afterBtn.locked;
  return { pass, steps, rendered };
}
for (const [label, ctxOpts] of [['1440', { viewport: { width: 1440, height: 900 } }], ['390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]]) {
  const ctx = await browser.newContext(ctxOpts); const page = await ctx.newPage(); const b = newBucket(); attachConsole(page, b);
  await page.goto(URL, { waitUntil: 'load' }); await page.keyboard.press('Escape'); await unlocked(page);
  const dar = await viewerSuite(page, 'dar', 20, label);
  ok(`8.5 Dar Nawara viewer @${label}: open / arrows / wheel / keyboard / close`, dar.pass, { rendered: dar.rendered, steps: dar.steps });
  const bf = await viewerSuite(page, 'butterflackes', 4, label);
  ok(`8.5 Butterflackes viewer @${label}: open / arrows / wheel / keyboard / close`, bf.pass, { rendered: bf.rendered, steps: bf.steps });
  ok(`8.5 console clean during viewer tests @${label}`, b.errors.length === 0 && b.warnings.length === 0 && b.failed.length === 0, { errors: b.errors, warnings: b.warnings, failed: b.failed });
  await ctx.close();
}

/* ---------- 6: prefers-reduced-motion ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage(); const b = newBucket(); attachConsole(page, b);
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  const t = Date.now(); await unlocked(page); const dt = Date.now() - t;
  await page.waitForTimeout(500);
  const st = await page.evaluate(() => ({ loader: getComputedStyle(document.getElementById('loader')).display, staticMark: getComputedStyle(document.querySelector('.loader-static')).opacity, reveal: getComputedStyle(document.querySelector('#projects')).opacity, figures: document.querySelectorAll('.scene-figure').length, smooth: getComputedStyle(document.documentElement).scrollBehavior, cursorTransition: getComputedStyle(document.getElementById('cursorDot')).transitionDuration }));
  await openCard(page, '#darCard'); await page.waitForTimeout(500);
  await page.keyboard.press('ArrowDown'); await page.waitForTimeout(300);
  const v = await page.evaluate(() => ({ open: document.getElementById('darViewer').classList.contains('is-open'), cur: document.getElementById('darCurrent').textContent }));
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  await page.evaluate(() => scrollTo(0, 2400)); await page.waitForTimeout(200);
  const y = await page.evaluate(() => scrollY);
  await page.screenshot({ path: `${OUT}/8-6_reduced_motion.png`, clip: { x: 0, y: 0, width: 1440, height: 500 } });
  ok('8.6 prefers-reduced-motion: loads, unlocks, usable', st.loader === 'none' && v.open && v.cur === '02' && y > 2000 && st.smooth === 'auto' && b.errors.length === 0, { unlockMs: dt, ...st, viewer: v, scrollY: y, errors: b.errors });
  await ctx.close();
}

/* ---------- 7: GSAP CDN blocked (aborted) and hung ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(); const b = newBucket(true); attachConsole(page, b);
  await page.route('**/cdn.jsdelivr.net/**', route => route.abort());
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  const t = Date.now(); await unlocked(page); const dt = Date.now() - t;
  await page.waitForTimeout(400);
  const st = await page.evaluate(() => ({ gsap: typeof window.gsap, loader: getComputedStyle(document.getElementById('loader')).display, headerMark: getComputedStyle(document.querySelector('.brand-mark')).opacity }));
  await openCard(page, '#darCard'); await page.waitForTimeout(500);
  await page.keyboard.press('ArrowDown'); await page.waitForTimeout(900);
  const v = await page.evaluate(() => ({ open: document.getElementById('darViewer').classList.contains('is-open'), cur: document.getElementById('darCurrent').textContent }));
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  await page.click('#navToggle').catch(() => {});
  await page.evaluate(() => scrollTo(0, 1500)); await page.waitForTimeout(300); const y = await page.evaluate(() => scrollY);
  await page.screenshot({ path: `${OUT}/8-7_cdn_blocked.png`, clip: { x: 0, y: 0, width: 1440, height: 500 } });
  const realErrors = b.errors.filter(e => !/cdn\.jsdelivr\.net|Failed to load resource|ERR_FAILED/.test(e));
  ok('8.7 GSAP CDN blocked: loads, unlocks, usable', st.gsap === 'undefined' && st.loader === 'none' && v.open && v.cur === '02' && y > 1000 && realErrors.length === 0, { unlockMs: dt, ...st, viewer: v, scrollY: y, consoleErrors: b.errors, note: 'only the blocked-script network errors are expected here' });
  await ctx.close();
}
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(); const b = newBucket(true); attachConsole(page, b);
  await page.route('**/cdn.jsdelivr.net/**', () => { /* never fulfil: simulate a hung CDN */ });
  const t = Date.now();
  page.goto(URL, { waitUntil: 'commit' }).catch(() => {});
  await page.waitForFunction(() => document.getElementById('cursorDot') !== null, null, { timeout: 10000 });
  const early = await page.evaluate(() => ({ readyState: document.readyState, navReady: !!document.getElementById('navbar'), locked: document.body.classList.contains('is-locked') }));
  await unlocked(page); const dt = Date.now() - t;
  const st = await page.evaluate(() => ({ readyState: document.readyState, loader: getComputedStyle(document.getElementById('loader')).display, forced: document.getElementById('loader').hasAttribute('data-forced') }));
  await openCard(page, '#darCard'); await page.waitForTimeout(500);
  const v = await page.evaluate(() => ({ open: document.getElementById('darViewer').classList.contains('is-open') }));
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  const lockedAfter = await page.evaluate(() => document.body.classList.contains('is-locked'));
  ok('8.7 GSAP CDN HUNG (never responds): failsafe releases page, viewers still work', early.readyState === 'loading' && st.loader === 'none' && st.forced && v.open && !lockedAfter && dt < 8000, { readyStateDuringHang: st.readyState, failsafeReleasedAfterMs: dt, ...early, viewerOpened: v.open, lockedAfterClose: lockedAfter });
  await ctx.close();
}

await browser.close();
fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2));
const fails = Object.entries(report).filter(([, r]) => !r.pass);
console.log(`\n${Object.keys(report).length - fails.length}/${Object.keys(report).length} checks passed${fails.length ? ' — FAILED: ' + fails.map(f => f[0]).join('; ') : ''}`);
process.exit(fails.length ? 1 : 0);
