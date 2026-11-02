# F5 Architects Studio — remediation task

You are working on an existing vanilla HTML/CSS/JS architecture-portfolio site.
Read the whole codebase before changing anything.

```
index.html
style.css
script.js
css/scroll-scene.css
js/scroll-scene.js
F5_Architecture_Project_Brief.md      <- the original design brief; read it, it is the source of truth for the visual direction
Nawara/1.jpg … 20.jpg                 <- Dar Nawara project boards
assets/projects/butterflackes/
assets/portfolio/
logo.png.png, test.png, nawaracover.jpg
```

## Ground rules

- Keep the existing warm palette and type system exactly as defined in `:root` in `style.css`. Do not restyle the site.
- Vanilla HTML/CSS/JS only. GSAP + ScrollTrigger are already in use; do not add React, Tailwind, a bundler, or any other dependency.
- Do not invent content — no fake awards, project counts, years of experience, or client names.
- Do not touch the real project images. They are the actual client work.
- Keep the console clean. Zero errors, zero warnings.
- Every change must respect `prefers-reduced-motion` and keep keyboard focus visible.
- Work through the tasks in order. After each task, tell me what you changed in one or two lines.

## Task 0 — check what is already fixed

The loader/intro in `js/scroll-scene.js`, `css/scroll-scene.css` and the `#loader` block in `index.html` may already have been rewritten. Check first:

- Does `buildStrokes()` multiply the dash length by a user-unit-to-screen-pixel ratio (a `k` variable) before setting `strokeDasharray`?
- Does the JS animate `#loaderRuleLeft` / `#loaderRuleRight`?
- Is there a `#loaderSkip` button and a `#loaderPct` meter?

If all three are true, the intro is done — skip to Task 1. If any is false, fix these first:

1. `.loader-stroke` uses `vector-effect: non-scaling-stroke`, which makes the browser resolve `stroke-dasharray` in **screen pixels** while `getTotalLength()` returns **user units**. The loader SVG is scaled up ~2.3×, so the dash is less than half the length it needs and the mark never finishes drawing. Multiply the dash by `svg.getBoundingClientRect().width / svg.viewBox.baseVal.width`.
2. `.loader-rule-left` / `.loader-rule-right` are styled `transform: scaleX(0)` in CSS and never animated by JS — two permanently invisible elements. Animate them to `scaleX(1)` at the start of the sequence.
3. The header handoff measures `.brand-mark`'s box (38px wide), but `#f5-mark` is 200×186 letterboxed into a 220×120 viewBox, so it actually renders at ~22px inside that box. Measure the rendered `<use>` element instead, with a geometric fallback.
4. The six stroke tweens are chained with `power1.inOut` each, so the pen decelerates to a dead stop six times. Ease only the first and last stroke; use `ease: 'none'` between, with a ~45ms overlap.
5. `#loaderSweep` uses `mix-blend-mode: screen` over a cream background and is invisible. Delete it.
6. `MIN_MS = 2200` is a fake minimum wait. Replace with real preload progress.
7. If the GSAP CDN hangs, `DOMContentLoaded` never fires, `body.is-locked` stays on, and the visitor is trapped behind a frozen loader. Add an inline `setTimeout` failsafe in `index.html` that force-hides `#loader` and removes `is-locked` after 6s.

## Task 1 — assets and payload

- `logo.png.png` is a 1024×1024, 1.5 MB PNG currently served as the favicon via `<link rel="icon">`. Rename it to `assets/brand/f5-logo.png`, generate `favicon-32.png`, `apple-touch-icon-180.png` and `f5-logo-512.png` from it, and wire up proper `<link rel="icon">` / `<link rel="apple-touch-icon">` tags. Use Pillow or ImageMagick, whichever is available.
- Delete `test.png` (1.8 MB, unreferenced) and `desktop.ini`. Confirm with grep that nothing references them first.
- The 20 Dar Nawara boards are 1626×2048 JPEGs totalling ~6.1 MB. Generate AVIF and WebP derivatives at 800w / 1200w / 1626w into `Nawara/optimized/`, keep the JPEGs as fallback, and serve them through `<picture>` / `srcset` in the viewer reel built by `createProjectGallery()` in `script.js`. Same treatment for `nawaracover.jpg`, `assets/projects/butterflackes/*`, `assets/portfolio/*` and `assets/contact-bg.jpg`.
- Do not preload the 20 boards. They belong to the viewer, not the first paint.
- Report the total page weight before and after.

## Task 2 — metadata

`index.html` has `og:title` and `og:image` only. Add: `og:description`, `og:url`, `og:type`, `og:site_name`, `twitter:card` (`summary_large_image`), `twitter:title`, `twitter:description`, `twitter:image`, `<link rel="canonical">`, and `<meta name="theme-color" content="#F4EEE5">`.

Add a JSON-LD `ProfessionalService` block: name "F5 Architects Studio", founder "Ghassen Berkaoui", `areaServed` Djerba, Tunisia, `@type` including `Architect`. Leave `sameAs`, `telephone` and `email` as clearly-marked TODOs — do not invent them.

## Task 3 — placeholders

`hello@f5architects.studio` and `+216 XX XXX XXX` in the contact section are placeholders. Leave the values alone but add an HTML comment above the block flagging them as pre-launch TODOs, and add the same note to the README.

## Task 4 — cursor

`.cursor-dot` in `style.css` uses `mix-blend-mode: difference`. Over the warm cream palette that renders as a cold cyan-blue dot — the only cool element in an entirely warm identity. Replace it: solid `var(--ink)` fill with a thin `var(--brass-deep)` ring, no blend mode. Keep the `.is-view` state working, keep it hidden on coarse pointers.

## Task 5 — motion budget

The intro is now one strong orchestrated moment. Everything else should get quieter, not louder.

- Remove `[data-reveal]` from `#about`, `#portfolio` and `#contact` in `index.html`. Keep it on `#projects` only. Leave the `[data-reveal]` CSS and the IntersectionObserver in place — they just have fewer targets.
- Gate `html { scroll-behavior: smooth }` in `style.css` behind `@media (prefers-reduced-motion: no-preference)`.
- Keep the `.work-row` hover zoom. Do not add any new hover effects.

## Task 6 — mobile

`css/scroll-scene.css` sets `.scene-figure { display: none }` under 760px, which removes all four drafting figures and the entire technical-line language from mobile. Keep the compass figure visible on mobile: reposition it so it sits behind the Portfolio heading without colliding with the text, reduce its opacity, and verify at 375px and 414px widths.

## Task 7 — section numbering

The eyebrows read `01 Featured Project`, `02 About`, `03 Portfolio`, `04 Contact`. Those sections are not a sequence, so the numbers are decoration rather than information. Remove the `.eyebrow-mark` numerals from About, Portfolio and Contact; keep the eyebrow text. Leave the `01` / `02` on the project rows — those are a real ordering.

## Task 8 — verification

Serve the site locally and drive it with Playwright (install chromium if needed). Check and report:

1. Zero console errors and zero page errors on load.
2. The F5 mark in the loader draws to completion — screenshot the frame after the draw finishes and confirm no gaps or disconnected segments.
3. The mark lands on the header logo slot with no visible double-image, and `body.is-locked` is gone within 5s.
4. The Skip button and Escape both cut the intro short and release the page.
5. Both project viewers open, navigate with arrows / wheel / keyboard, and close cleanly, at 1440px and 390px.
6. With `prefers-reduced-motion: reduce` forced, the page still loads, unlocks, and is fully usable.
7. With the GSAP CDN blocked via request interception, the page still loads, unlocks, and is fully usable.
8. Lighthouse performance and accessibility scores before and after Task 1.

Attach the screenshots. If any check fails, fix it and re-run rather than reporting it as a known issue.
