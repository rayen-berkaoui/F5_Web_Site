# F5 Architecture Portfolio — Project Brief & AI Implementation Specification

## 1. Project Overview

Build a completely redesigned, premium architecture portfolio website for **F5 / Ghassen Architect**.

### Brand concept

**F5** represents "refresh".

The idea behind the brand is that the architect does not simply design buildings — he **refreshes spaces**, transforming existing ideas, houses, and architectural concepts into something more modern, refined, functional, and elegant.

The website must communicate:

- Architecture
- Transformation
- Modernity
- Precision
- Minimalism
- Creativity
- Premium / luxury presentation
- A strong connection between traditional architecture and contemporary design

The visual identity should feel like a combination of:

> **Architecture studio + digital art gallery + interactive blueprint/CAD experience**

Avoid generic portfolio templates.

---

# 2. Main Design Direction

The website should be:

- Minimal but visually rich
- Elegant
- Architectural
- Cinematic
- Futuristic without becoming "sci-fi"
- Experimental
- Smooth
- Responsive
- Fast
- Professional enough for a real architecture studio

### Visual language

Use a warm architectural palette rather than a typical black/white developer portfolio.

Suggested palette:

```text
Background:       #F4EEE5
Primary dark:     #343331
Warm beige:       #D8CCBC
Soft cream:       #FAF7F2
Muted gray:       #8B857D
Accent:           #B9A78F
```

The final colors may be adjusted if they improve the visual result.

### Typography

Use a sophisticated serif for major architectural titles and a clean modern sans-serif for supporting content.

Suggested combination:

- Lora / Cormorant Garamond / similar editorial serif
- Montserrat / Inter / similar modern sans-serif

Typography should have generous spacing and strong hierarchy.

---

# 3. Technical Direction

Start from a clean architecture rather than trying to patch the old implementation.

Preferred stack:

- HTML5
- CSS3
- Vanilla JavaScript
- GSAP for advanced animation where useful
- SVG for architectural line graphics
- CSS 3D transforms where appropriate

Avoid unnecessary frameworks unless they provide a clear benefit.

The result should be easy to maintain by a developer working with:

```text
index.html
style.css
script.js
assets/
```

Keep JavaScript modular and clearly commented.

---

# 4. IMPORTANT: F5 LOGO

The project already has an F5 logo asset.

Do not replace the visual identity with a generic text "F5".

The logo should be treated as the main visual identity of the website.

There is an existing SVG/logo asset in the project. Inspect the actual asset before deciding how to animate it.

## Critical requirement

Do NOT use a poor auto-traced/vectorized SVG for line animation if its paths are noisy or contain thousands of unnecessary points.

If the supplied SVG is unsuitable for clean drawing animation:

1. Keep the original logo visually intact.
2. Create a clean animation-ready SVG version.
3. Use a small number of deliberate paths.
4. Separate important architectural/logo lines into logical elements.
5. Prefer clean strokes for the drawing animation.
6. Keep the original logo available as a fallback.

The animation must never produce:
- glitches
- cropped sections
- broken paths
- random dots
- distorted geometry
- unexpected zoom
- flickering
- layout jumps

---

# 5. INTRO — F5 CINEMATIC REVEAL

The original concept was a rectangle-based F5 intro.

Keep the spirit of this concept but redesign it professionally.

## Desired sequence

### Phase 1 — Silence / anticipation

Display a warm cream background.

Very subtle architectural grid or drafting marks may appear.

The screen should feel almost empty.

### Phase 2 — F5 appears

The F5 logo appears in the center.

The logo should feel like it is being constructed rather than simply fading in.

Possible effect:

- architectural line drawing
- subtle blueprint lines
- precise stroke animation
- tiny drafting coordinates
- subtle grain

Do not overload the screen.

### Phase 3 — Interaction

The central F5 logo is interactive.

Hover:

- subtle scale
- slight brightness
- delicate architectural feedback

Click:

The logo becomes the transition itself.

### Phase 4 — F5 expands

This is the core concept:

> The F5 logo grows until it takes over the entire viewport.

Instead of a normal fade or slide, the logo/shape becomes a visual portal.

The expansion should feel like:

```text
small logo
      ↓
logo grows
      ↓
geometry fills viewport
      ↓
screen is completely covered
      ↓
website is revealed
```

### Phase 5 — Website reveal

As the expanded logo reaches the edges:

- the architecture interface is revealed
- background transitions smoothly
- no white flash
- no duplicate header
- no layout jump
- no scroll position glitch

The transition should feel like one continuous animation.

---

# 6. HOME PAGE

The homepage must immediately communicate:

> F5 — Refresh Your Space.

Do not create a generic hero with only:

"Architecture That Inspires"

Instead create a visual experience.

## Hero concept

Possible structure:

### Left / central content

Large editorial statement:

```text
REFRESH
YOUR SPACE.
```

or a more refined variation.

Supporting text:

```text
Architecture, transformation and contemporary living.
```

### Visual layer

Behind/around the hero:

- architectural line drawings
- subtle house silhouette
- blueprint geometry
- coordinates
- dimension marks
- grid
- faint technical annotations

The technical graphics should remain subtle and never reduce readability.

---

# 7. INTERACTIVE ARCHITECTURAL BACKGROUND

One of the main experimental ideas is a background architectural drawing.

## Concept name

### "Living Blueprint"

A large architectural silhouette / line drawing exists in the background.

It should be drawn progressively.

For example:

```text
empty canvas
      ↓
first structural line
      ↓
walls
      ↓
openings
      ↓
curves
      ↓
complete house silhouette
```

The drawing should feel like an architect is constructing the project in real time.

## Scroll interaction

As the visitor scrolls:

The architectural drawing changes.

Possible transformations:

```text
house outline
      ↓
floor plan
      ↓
section
      ↓
facade
      ↓
abstract architectural composition
```

This should be smooth and subtle.

Do not create an overly distracting animation.

The architecture should remain the main subject.

---

# 8. NAVIGATION

Create a clean premium navigation.

Suggested sections:

```text
Home
Projects
Portfolio
About
Contact
```

The navigation can be fixed/sticky.

When scrolling:

- background can slightly change
- logo remains visible
- navigation can compress subtly

Avoid huge conventional navbar animations.

---

# 9. FEATURED PROJECTS

The existing website has a "Featured Projects" section.

Keep this concept but redesign it significantly.

Projects should not look like generic cards.

## Card concept

Each project card should behave like an architectural presentation board.

Use:

- large image
- project name
- project type
- location if available
- year if available
- subtle technical information
- elegant hover interaction

On hover:

- image slowly zooms
- technical grid appears
- project number appears
- small architectural coordinates/dimensions can appear
- title shifts subtly

Do not overdo effects.

---

# 10. DAR NAWARA — MAIN PROJECT

One of the main projects is:

# DAR NAWARA

The project currently has approximately **20 ordered images**.

The images are already organized from:

```text
1
2
3
...
20
```

The first image is the project description/presentation.

The other images contain the actual architectural project material.

The website must use these images as a premium project presentation rather than simply displaying them as a gallery.

---

# 11. DAR NAWARA PROJECT EXPERIENCE

When the user clicks the DAR NAWARA project:

Do NOT simply navigate to a boring full-screen gallery.

Open a dedicated project presentation section/overlay that feels like an architectural exhibition.

## Visual concept

The main project viewer should be:

- centered
- not literally edge-to-edge fullscreen
- surrounded by the site's warm background
- backed by a blurred enlarged version of the current project image
- visually separated from the page
- elegant
- cinematic

Example:

```text
┌─────────────────────────────────────────────┐
│                                             │
│      blurred architectural background      │
│                                             │
│        ┌───────────────────────────┐        │
│        │                           │        │
│        │       PROJECT IMAGE       │        │
│        │                           │        │
│        └───────────────────────────┘        │
│                                             │
└─────────────────────────────────────────────┘
```

---

# 12. HORIZONTAL PROJECT NAVIGATION

The project images must be navigated:

### LEFT → RIGHT

NOT vertically.

The visitor should be able to:

- drag horizontally
- use mouse wheel intelligently
- use left/right arrows
- use keyboard arrows
- use touch/swipe on mobile

The experience should feel similar to moving through an architectural presentation board.

## Important

The image must never be randomly cropped.

The original project images can be high resolution, for example:

```text
1626 × 2048
```

The viewer must preserve their aspect ratio.

Use:

```css
object-fit: contain;
```

where appropriate.

The presentation frame can scale to the available viewport while keeping the complete image visible.

---

# 13. DAR NAWARA VIEWER

Add:

- current image number
- total image count
- previous/next controls
- progress indicator
- close button
- optional project title
- subtle image transition
- keyboard navigation

Example:

```text
DAR NAWARA

01 / 20

[ architectural image ]

←                         →
```

The close interaction should be elegant.

Do not use a basic browser-style popup.

---

# 14. DAR NAWARA BACKGROUND

The background should dynamically use the current image.

Example:

```text
current image
      ↓
duplicate enlarged image
      ↓
heavy blur
      ↓
low opacity
      ↓
warm color treatment
```

This creates an immersive atmosphere while keeping the main image readable.

The background should transition smoothly when moving between images.

---

# 15. PROJECT IMAGE TRANSITIONS

Do not simply swap images.

Use subtle transitions such as:

- horizontal slide
- masked reveal
- architectural wipe
- soft scale
- opacity
- slight depth shift

A good direction is:

```text
current image exits horizontally
new image enters from the opposite side
background blur follows the movement
```

Keep animation around 500–900ms depending on the effect.

---

# 16. PORTFOLIO — ARTISTIC TABLEAUX

Create a new section named:

# Portfolio

This section showcases artistic work designed by F5.

These are not necessarily conventional architectural projects.

Treat them like curated art pieces.

## Concept

An interactive digital exhibition.

Each artwork can have:

- large visual
- title
- number
- short description
- year/category if available

Possible layout:

```text
PORTFOLIO

01
        [ large artwork ]

02
                         [ artwork ]

03
      [ artwork ]
```

Use asymmetry.

Avoid a standard 3-column grid.

---

# 17. ART GALLERY INTERACTION

When hovering over an artwork:

- image can subtly distort/scale
- title appears
- technical coordinates appear
- cursor can transform into a custom architectural pointer

When clicking:

Open a refined artwork viewer.

Possible features:

- large artwork
- metadata
- close
- next/previous
- subtle background blur

---

# 18. ABOUT SECTION

Redesign the About section.

Do not use a simple paragraph followed by three generic statistic cards.

The About section should feel like a studio statement.

Suggested structure:

```text
ABOUT F5

Architecture is not only about creating.
It is about refreshing what already exists.

[statement]

[visual architectural line]

[studio philosophy]
```

If real information about Ghassen is available, use it.

Do not invent professional experience, awards, project counts, years of experience, or qualifications.

---

# 19. CONTACT SECTION

Create a sophisticated contact area.

Possible concept:

```text
LET'S REFRESH
YOUR SPACE.
```

Then:

- email
- phone
- social links if available
- location if provided

Use a large architectural closing animation.

---

# 20. FOOTER

Minimal.

Include:

```text
F5
Refresh Your Space
© [current year] Ghassen Architect
```

Do not use excessive footer links.

---

# 21. MICRO-INTERACTIONS

Add subtle interactions throughout the website.

Examples:

- custom cursor
- hover line drawing
- image depth
- magnetic buttons
- architectural grid appearing on hover
- coordinates
- subtle grain
- scroll progress
- section number indicators

But:

## Rule

Every animation must serve the architecture concept.

Do not add animations simply because they are technically possible.

---

# 22. RESPONSIVE DESIGN

The site must work on:

- desktop
- laptop
- tablet
- mobile

The DAR NAWARA viewer must adapt intelligently.

Desktop:

```text
large centered architectural board
```

Mobile:

```text
large image
horizontal swipe
compact controls
```

Do not force desktop layouts onto mobile.

---

# 23. PERFORMANCE

Important because the site uses large architectural images.

Implement:

- lazy loading
- responsive image sizing where possible
- preload only the first important image
- avoid loading all 20 large images immediately if unnecessary
- smooth GPU-friendly animations
- transform/opacity animations where possible
- avoid expensive continuous JavaScript loops

The project viewer can preload the next/previous image.

---

# 24. ACCESSIBILITY

Include:

- alt text
- keyboard navigation
- visible focus states
- buttons instead of clickable divs where appropriate
- `aria-label` on icon buttons
- reduced-motion support

Respect:

```css
@media (prefers-reduced-motion: reduce)
```

Animations should be reduced rather than completely breaking the experience.

---

# 25. CODE ORGANIZATION

Recommended structure:

```text
architecture-site/
│
├── index.html
├── style.css
├── script.js
│
├── assets/
│   ├── logo/
│   │   ├── f5-logo.svg
│   │   └── f5-logo-fallback.png
│   │
│   ├── projects/
│   │   └── dar-nawara/
│   │       ├── 1.jpg
│   │       ├── 2.jpg
│   │       ├── ...
│   │       └── 20.jpg
│   │
│   └── portfolio/
│
└── README.md
```

Adapt the structure to the actual existing files if necessary.

---

# 26. JAVASCRIPT ARCHITECTURE

Keep features separated logically.

Suggested modules/functions:

```text
IntroController
NavigationController
BlueprintController
ProjectViewer
DarNawaraGallery
PortfolioViewer
ScrollController
CursorController
```

Do not put the entire application into one giant event listener.

---

# 27. ANIMATION PRINCIPLES

The animation system must prioritize:

1. Smoothness
2. Continuity
3. No layout jumps
4. No flashing
5. No duplicate elements
6. No race conditions
7. Correct cleanup when closing overlays
8. Correct reset when reopening
9. Responsive behavior

The previous implementation suffered from:

- intro transition glitches
- rectangle animation interruptions
- duplicate header appearance
- project viewer display issues
- image cropping
- horizontal navigation problems

The new implementation should avoid these problems by designing the architecture cleanly from the beginning.

---

# 28. STATE MANAGEMENT

For overlays/viewers, maintain a clear state.

Example:

```js
const state = {
    introComplete: false,
    activeProject: null,
    activeImage: 0,
    projectViewerOpen: false
};
```

Do not create multiple competing overlays for the same project.

Opening a project should:

1. Lock page scrolling.
2. Set active project.
3. Set active image.
4. Load required image.
5. Update background.
6. Animate viewer in.
7. Enable controls.

Closing should:

1. Animate viewer out.
2. Restore page scrolling.
3. Clean temporary classes.
4. Reset viewer state if appropriate.

---

# 29. IMPORTANT IMAGE RULE

Never force an architectural image into an arbitrary aspect ratio.

For project images:

```css
img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
}
```

The viewer frame should adapt around the image.

The image itself should remain faithful to the original composition.

---

# 30. FUTURISTIC ARCHITECTURAL DETAILS

Use these sparingly:

- blueprint grid
- measurement ticks
- coordinate labels
- section numbers
- thin construction lines
- tiny technical annotations
- elevation marks
- subtle scan lines
- architectural crosshair
- plan/facade labels
- cursor coordinates

The site should feel like:

> a future architecture studio presenting its work through an interactive digital drawing board.

Not:

> a gaming website.

---

# 31. FINAL CREATIVE DIRECTION

The website should tell a visual story:

```text
F5 LOGO
   ↓
REFRESH
   ↓
ARCHITECTURAL DRAWING
   ↓
ARCHITECTURAL SPACE
   ↓
PROJECTS
   ↓
DAR NAWARA
   ↓
ARTISTIC PORTFOLIO
   ↓
STUDIO PHILOSOPHY
   ↓
CONTACT
```

The visitor should feel that the entire website is one continuous architectural experience.

---

# 32. IMPLEMENTATION RULES FOR THE AI

When implementing:

### DO

- inspect existing assets first
- preserve the actual F5 identity
- reuse the real Dar Nawara images
- keep image quality
- build components cleanly
- test every animation
- test opening/closing states
- test desktop and mobile
- keep the console free of errors
- prioritize smoothness

### DO NOT

- invent project information
- invent awards or experience
- use generic stock architecture images when real project images exist
- create unnecessary frameworks
- create duplicate headers
- use multiple competing project viewers
- crop architectural plans aggressively
- use noisy SVG tracing for line animation
- create animation glitches
- hide content behind broken overlays
- sacrifice usability for visual effects

---

# 33. DEVELOPMENT PHASES

Implement in this order.

## Phase 1 — Foundation

- clean HTML structure
- design system
- responsive layout
- navigation
- typography
- base animations

## Phase 2 — F5 Intro

- clean logo
- architectural drawing animation
- F5 expansion transition
- smooth reveal

## Phase 3 — Homepage

- hero
- Living Blueprint background
- scroll interactions
- Featured Projects

## Phase 4 — DAR NAWARA

- project card
- project viewer
- blurred background
- horizontal navigation
- image controls
- responsive behavior

## Phase 5 — Portfolio

- artistic tableau section
- gallery interactions
- artwork viewer

## Phase 6 — About / Contact

- studio philosophy
- contact experience
- footer

## Phase 7 — Polish

- micro-interactions
- cursor
- performance
- accessibility
- reduced motion
- mobile testing
- animation cleanup

---

# 34. SUCCESS CRITERIA

The redesign is successful when:

- The website feels like a real architecture studio.
- F5 is immediately recognizable as the brand.
- The opening animation feels unique and cinematic.
- The F5 logo animation is clean and never glitches.
- The homepage feels premium.
- The architectural background feels alive.
- DAR NAWARA feels like a curated architectural exhibition.
- Images preserve their original proportions.
- Horizontal navigation works with mouse, keyboard and touch.
- The viewer opens and closes smoothly.
- The Portfolio feels artistic rather than like another project grid.
- The entire website feels like one coherent visual system.
- There are no console errors.
- There are no duplicated elements.
- There are no transition/layout glitches.
- The site remains usable even when animations are disabled.

---

# 35. FINAL INSTRUCTION TO THE IMPLEMENTING AI

Do not simply modify the old website piece by piece.

Treat this as a **full redesign and clean rebuild**.

First inspect the existing project files and assets.

Then create a clear architecture for the new website.

Preserve the real content and assets, especially:

- F5 logo
- DAR NAWARA
- 20 ordered DAR NAWARA images

Everything else can be redesigned.

The final result should feel:

**Architectural. Editorial. Cinematic. Futuristic. Elegant. Experimental.**

The central philosophy is:

# F5 — REFRESH YOUR SPACE.

The website itself should demonstrate that philosophy by being a complete "refresh" of the conventional architecture portfolio.
