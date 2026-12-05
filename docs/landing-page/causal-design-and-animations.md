# Causal (`https://causal.so/`) — Design System & Animation Reference

Extracted and analyzed from [https://causal.so/](https://causal.so/) (bundles: `root-CS2DxC5N.css`, `home-DL54nMDs.css`, `animations-DUYWwfhK.css`, `root-CMi0GVBY.js`, `site-BMGaW_si.js`, `sectionLink-B9ZEhjQ3.js`, `useHeroIntro-DAEwuxYm.js`, `home-D0NzNBsQ.js`, `animations-D3NEpB3X.js`, `CallToAction-DTDIjmdC.js`, `CTAButton-Co9ZCrNK.js`, `useDragScroll-D5xORt1q.js`, `Reviews-esjptchT.js`, `Footer-BCcEDLg4.js`).

---

## Table of Contents

1. [Architecture & Tech Stack](#1-architecture--tech-stack)
2. [Design System & Exact CSS](#2-design-system--exact-css)
   - [2.1 Marketing Site Palette, Typography & Layout Tokens](#21-marketing-site-palette-typography--layout-tokens)
   - [2.2 Embedded App Canvas Tokens (`.anim-scope`)](#22-embedded-app-canvas-tokens-anim-scope)
   - [2.3 Keyframes & FOUC Prevention](#23-keyframes--fouc-prevention)
   - [2.4 Sticky Header, Morphing Dropdown & Mobile Drawer CSS](#24-sticky-header-morphing-dropdown--mobile-drawer-css)
   - [2.5 Sticky Scroll "About" Section CSS](#25-sticky-scroll-about-section-css)
   - [2.6 Gallery, Marquee & Copy-Widget CSS](#26-gallery-marquee--copy-widget-css)
3. [Motion System, Easing & Smooth Scroll](#3-motion-system-easing--smooth-scroll)
   - [3.1 Cubic-Bezier Tokens & Evaluator](#31-cubic-bezier-tokens--evaluator)
   - [3.2 Lenis Smooth Scroll](#32-lenis-smooth-scroll)
   - [3.3 GSAP Scroll-Triggered Reveals (`[data-reveal]`)](#33-gsap-scroll-triggered-reveals-data-reveal)
4. [Hero Section & Logo Genesis](#4-hero-section--logo-genesis)
   - [4.1 Metaball / Gooey Logo SVG Generator & GSAP Timeline](#41-metaball--gooey-logo-svg-generator--gsap-timeline)
   - [4.2 Hero Intro Choreography](#42-hero-intro-choreography)
   - [4.3 Hero Frosted Glass & Grain Wallpaper Markup](#43-hero-frosted-glass--grain-wallpaper-markup)
5. [Sticky Scroll "About" Orbit Scene](#5-sticky-scroll-about-orbit-scene)
6. [UI Components & Micro-Interactions](#6-ui-components--micro-interactions)
   - [6.1 Expanding Arrow Pill CTA Button](#61-expanding-arrow-pill-cta-button)
   - [6.2 Desktop Morphing Nav Dropdown & Mobile Circular Menu](#62-desktop-morphing-nav-dropdown--mobile-circular-menu)
   - [6.3 Causal MCP Logo Spread](#63-causal-mcp-logo-spread)
   - [6.4 Reviews Masonry & FAQ Accordion](#64-reviews-masonry--faq-accordion)
   - [6.5 Giant Cropped Footer Wordmark](#65-giant-cropped-footer-wordmark)
7. [Carousels, Marquee & Drag Physics](#7-carousels-marquee--drag-physics)
   - [7.1 Exponential Momentum Drag-Scroll](#71-exponential-momentum-drag-scroll)
   - [7.2 Horizontal Snap Rail & 6s Auto-Advance](#72-horizontal-snap-rail--6s-auto-advance)
   - [7.3 Infinite 3× Template Marquee](#73-infinite-3-template-marquee)
8. [Interactive Canvas Dot-Field CTA](#8-interactive-canvas-dot-field-cta)
9. [Feature & Productivity Micro-Animations](#9-feature--productivity-micro-animations)
   - [9.1 Shared Stage & Visibility-Aware `rAF` Loop](#91-shared-stage--visibility-aware-raf-loop)
   - [9.2 OKLab Perceptual Color Interpolation](#92-oklab-perceptual-color-interpolation)
   - [9.3 AI Agent 3D Superellipse & Spring Engine](#93-ai-agent-3d-superellipse--spring-engine)
   - [9.4 Scripted Feature Card Animations Overview](#94-scripted-feature-card-animations-overview)

---

## 1. Architecture & Tech Stack

| Layer | Implementation |
| --- | --- |
| **Framework & Bundler** | React + React Router / Vite |
| **Styling** | Tailwind CSS v4 (`@layer theme, base, components, utilities`, `@container`, `@starting-style`) + CSS Modules |
| **Fonts** | `Manrope Variable` (weights `200–800`, marketing UI) & `Inter Variable` (weights `100–900`, `.anim-scope` app demos) |
| **Scroll Engine** | **Lenis** (`v1.3.25`, `duration: 1.2`, `smoothWheel: true`) synced with **GSAP ScrollTrigger** |
| **Animation Engines** | GSAP timelines for page intro/reveals; custom `requestAnimationFrame` + `IntersectionObserver` + `ResizeObserver` loops for canvas, SVG metaballs, OKLab colors, and 3D spring mascot |

---

## 2. Design System & Exact CSS

### 2.1 Marketing Site Palette, Typography & Layout Tokens

Extracted from `root-CS2DxC5N.css`:

```css
:root {
  /* Typography */
  --font-sans: "Manrope Variable", ui-sans-serif, system-ui, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;

  --font-weight-normal: 500;
  --font-weight-medium: 600;
  --font-weight-semibold: 650;
  --font-weight-bold: 700;

  /* Light & Dark Palette Tokens */
  --canvas-light: #f9f9f9;
  --canvas-light-clear: #f9f9f900;
  --surface-light: #eee;
  --ink-light: #1a1a1a;
  --muted-light: #878787;
  --accent-light: #2988c1;

  --canvas-dark: #060606;
  --canvas-dark-clear: #06060600;
  --surface-dark: #111;
  --ink-dark: #e5e5e5;
  --muted-dark: #8a8a8a;
  --accent-dark: #4aa8dd;

  --palette-canvas: var(--canvas-light);
  --palette-canvas-clear: var(--canvas-light-clear);
  --palette-surface: var(--surface-light);
  --palette-ink: var(--ink-light);
  --palette-muted: var(--muted-light);
  --palette-accent: var(--accent-light);

  --color-canvas: var(--palette-canvas);
  --color-surface: var(--palette-surface);
  --color-ink: var(--palette-ink);
  --color-muted: var(--palette-muted);
  --color-accent: var(--palette-accent);

  /* Semantic Status & Tag Accents */
  --color-violet-soft: #f6f3fd;
  --color-violet-pill: #ebe4fb;
  --color-violet-ink: #6342c4;
  --color-blue-soft: #f1f7fb;
  --color-blue-pill: #ddecf7;
  --color-blue-ink: #1b6896;
  --color-blue-bright: #2988c1;
  --color-amber-soft: #fcf7ee;
  --color-amber-pill: #f8e8cd;
  --color-amber-ink: #95570a;
  --color-amber-bright: #c27a12;
  --color-green-bright: #2a9d5c;

  /* Fluid Type Scale */
  --text-display: clamp(1.75rem, .841rem + 3.879vw, 3.75rem);
  --text-display--line-height: clamp(2.375rem, 1.409rem + 4.121vw, 4.5rem);
  --text-display--font-weight: var(--font-weight-bold);

  --text-h1: clamp(1.875rem, 1.307rem + 2.424vw, 3.125rem);
  --text-h1--line-height: clamp(2.375rem, 1.466rem + 3.879vw, 4.375rem);
  --text-h1--font-weight: var(--font-weight-semibold);

  --text-h2: clamp(1.625rem, 1.227rem + 1.697vw, 2.5rem);
  --text-h2--line-height: clamp(2.125rem, 1.67rem + 1.939vw, 3.125rem);
  --text-h2--font-weight: var(--font-weight-semibold);

  --text-h3: clamp(1.1875rem, 1.045rem + .606vw, 1.5rem);
  --text-h3--line-height: clamp(1.75rem, 1.466rem + 1.212vw, 2.375rem);
  --text-h3--font-weight: var(--font-weight-medium);

  --text-h4: clamp(1.0625rem, .977rem + .364vw, 1.25rem);
  --text-h4--line-height: clamp(1.625rem, 1.511rem + .485vw, 1.875rem);
  --text-h4--font-weight: var(--font-weight-medium);

  --text-body: clamp(.9375rem, .909rem + .121vw, 1rem);
  --text-body--line-height: clamp(1.3125rem, 1.256rem + .242vw, 1.4375rem);
  --text-body--font-weight: var(--font-weight-normal);

  --text-body-bold: var(--text-body);
  --text-body-bold--line-height: var(--text-body--line-height);
  --text-body-bold--font-weight: var(--font-weight-medium);

  --text-label: 14px;
  --text-label--line-height: 20px;
  --text-label--font-weight: var(--font-weight-normal);

  --text-label-medium: var(--text-label);
  --text-label-medium--line-height: var(--text-label--line-height);
  --text-label-medium--font-weight: var(--font-weight-medium);

  --text-caption: 12px;
  --text-caption--line-height: 16px;
  --text-caption--font-weight: var(--font-weight-normal);

  --text-nav: 1.75rem;
  --text-nav--line-height: 2.25rem;
  --text-nav--font-weight: var(--font-weight-semibold);

  /* Layout, Radii & Shadows */
  --container-content: 1200px;
  --spacing-section: clamp(4rem, 2.409rem + 6.788vw, 7.5rem);
  --spacing-section-gap: clamp(2.5rem, .795rem + 7.273vw, 6.25rem);
  --spacing-box-gap: clamp(1rem, .773rem + .97vw, 1.5rem);
  --spacing-gallery-inset: clamp(3.5rem, 5vw, 6rem);
  --spacing-gallery-inset-tight: clamp(2.5rem, 3.5vw, 4rem);

  --radius-sm: 15px;
  --radius-md: 30px;
  --radius-pill: 100px;

  --shadow-subtle: 0 1px 8px #00000008;
  --shadow-default: 0 2px 12px #0000000a;
  --shadow-large: 0 4px 18px #0000000f;

  /* Motion Curves & Durations */
  --ease-glide: cubic-bezier(.33, 1, .68, 1);
  --ease-emerge: cubic-bezier(.22, 1, .36, 1);
  --ease-release: cubic-bezier(.55, 0, .35, 1);
  --ease-ui: cubic-bezier(.4, 0, .2, 1);

  --duration-hover: .15s;
  --duration-press: .1s;
  --duration-hover-cta: .3s;
  --duration-gallery-tint: .4s;
  --duration-gallery-tint-out: calc(var(--duration-gallery-tint) * .6);
  --duration-disclosure: .3s;
  --duration-swap: .26s;
  --stagger-step-swap: calc(var(--duration-swap) * .18);
  --duration-cascade: .48s;
  --stagger-cascade: 70ms;
  --duration-menu: .44s;
  --duration-menu-exit: calc(var(--duration-menu) * .75);
  --delay-menu-content: calc(var(--duration-menu) * .35);
  --stagger-menu: calc(var(--duration-menu) * .13);
  --duration-enter: .8s;
  --duration-exit: 1s;

  /* Controls & Hero Glass */
  --control-sm-height: 2.25rem;
  --control-sm-inset: .875rem;
  --nav-inset: .5rem;
  --nav-fade: 1.875rem;
  --nav-veil: 80%;
  --nav-blur: 12px;
  --nav-inset-x: 1rem;
  --nav-burger-size: 2.75rem;
  --nav-burger-line: 1.25rem;
  --nav-burger-stroke: .125rem;
  --nav-burger-gap: .375rem;
  --nav-burger-stage: calc(var(--duration-disclosure) / 2);
  --nav-height: 0px;

  --walkthrough-glass-veil: #dedee0cc;
  --walkthrough-glass-blur: 40px;
  --walkthrough-glass-saturate: 1.4;
  --walkthrough-grain: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E");

  --gallery-gap: .75rem;
  --gallery-min-height: 22rem;
  --gallery-control-inset: 1.25rem;
  --gallery-control-gap: .75rem;
  --gallery-caption-room: calc(2 * var(--gallery-control-inset) + var(--text-body--line-height));
  --widget-control-fill: #fff;
}

@media (width >= 40rem) {
  :root {
    --nav-inset: 1rem;
    --nav-fade: 2.25rem;
  }
}

:root.dark {
  --palette-canvas: var(--canvas-dark);
  --palette-canvas-clear: var(--canvas-dark-clear);
  --palette-surface: var(--surface-dark);
  --palette-ink: var(--ink-dark);
  --palette-muted: var(--muted-dark);
  --palette-accent: var(--accent-dark);
}

.shadow-bloom {
  --tw-shadow: 0 0 60px -10px var(--tw-shadow-color, #00000059),
               0 0 140px -25px var(--tw-shadow-color, #00000040);
  box-shadow: var(--tw-shadow);
}

@media (prefers-reduced-motion: reduce) {
  :root {
    --stagger-step-swap: 0s;
    --stagger-cascade: 0s;
    --duration-menu: 1ms;
    --delay-menu-content: 0s;
    --stagger-menu: 0s;
    --nav-burger-stage: 1ms;
  }
}
```

### 2.2 Embedded App Canvas Tokens (`.anim-scope`)

Extracted from `animations-DUYWwfhK.css` (isolates the live app simulations from Tailwind resets):

```css
@layer animations {
  :where(.anim-scope :not(svg, svg *)),
  :where(.anim-scope :not(svg, svg *)):before,
  :where(.anim-scope :not(svg, svg *)):after {
    all: revert;
  }
  :where(.anim-scope svg) {
    display: revert;
    vertical-align: revert;
  }
  .anim-scope {
    color-scheme: light;
    font-family: var(--font-family-sans);
    letter-spacing: normal;
    word-spacing: normal;
    color: var(--color-text-primary);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    font-size: 16px;
    font-weight: 400;
    line-height: normal;
  }
}

.anim-scope {
  --font-family-sans: "Inter Variable", "Inter", system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-family-mono: ui-monospace, "SF Mono", "Cascadia Code", monospace;
  --color-canvas-background: #f2f2f2;
  --color-canvas-dot: #b0b0b0;
  --color-sidebar-background: #eaeaea;
  --color-white: #fff;
  --color-surface-primary: #fcfcfc;
  --color-surface-muted: #f3f4f6;
  --color-surface-pill: #eaeaea;
  --color-surface-pill-hover: #1118270d;
  --color-surface-pill-active: #1118271a;
  --color-surface-hint: #1a1a1a0f;
  --color-caption-scrim: #fff9;
  --color-caption-glow: #ccc9;
  --color-material-glass-border: #ffffff40;
  --glass-blur: blur(20px);
  --color-text-primary: #1a1a1a;
  --color-text-secondary: #555;
  --color-text-tertiary: #666;
  --color-text-muted: #737373;
  --color-text-placeholder: #9ca3af;
  --color-text-inverse: #fff;
  --color-text-link: #2563eb;
  --color-accent: #2988c1;
  --color-status-completed: #22c55e;
  --color-cell-body: var(--color-text-primary);
  --color-cell-eyes: var(--color-surface-primary);
  --color-border-subtle: #f2f2f2;
  --color-border-default: #e4e4e4;
  --color-border-selected: #1a1a1a;
  --shadow-subtle: 0 1px 10px #00000003;
  --shadow-default: 0 2px 10px #0000000a;
  --shadow-large: 0 4px 10px #0000000f;
  --radius-sharp: 0;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 20px;
  --radius-xl: 30px;
  --radius-circle: 999px;
  --text-xs: 12px;
  --text-sm: 14px;
  --text-md: 16px;
  --text-lg: 18px;
  --text-xl: 20px;
  --text-2xl: 24px;
  --text-3xl: 30px;
  --text-heading-xl-weight: 650;
  --text-heading-lg-weight: 600;
  --text-heading-sm-weight: 500;
  --text-body-line-height: 1.6;
  --text-heading-line-height: 1.4;
  --card-content-font-size: 14px;
  --card-content-line-height: 1.5;
  --card-block-gap: 12px;
  --card-heading-top-gap: 24px;
  --card-body-to-list-gap: 8px;
  --page-controls-height: 44px;
  --page-column-max: 700px;
  --page-padding-x: 34px;
  --page-padding-top: 20px;
  --page-title-gap: 24px;
  --block-handle-size: 24px;
  --block-handle-gap: 4px;
  --block-drop-line-thickness: 2px;
  --opacity-drag-preview: .8;
  --opacity-drag-source: .4;
  --link-row-height: 60px;
  --link-icon-tile: 26px;
  --link-icon-tile-fill: #d8d8d8;
  --link-icon-glyph: #7f7f87;
  --color-surface-file-node: #fcfcfc;
  --color-selection-fill: #709edc57;
  --sidebar-width: 277px;
  --grid-size: 20px;
  --icon-stroke-width: 2;
  --square-size: 640px;
  --square-background: #eee;
  --world-size: 480px;
  --world-scale: 1.3333;
}

.anim-scope [data-appearance="dark"],
.anim-scope[data-appearance="dark"] {
  color-scheme: dark;
  --color-canvas-background: #1e1e1e;
  --color-surface-primary: #2b2b2b;
  --color-surface-pill-hover: #eee7d814;
  --color-surface-pill-active: #eee7d824;
  --color-caption-scrim: color-mix(in srgb, #000000ad, var(--color-surface-primary) 40%);
  --color-text-primary: #e5e5e5;
  --color-text-secondary: #aaa;
  --color-text-muted: #969696;
  --color-border-subtle: var(--color-canvas-background);
}
```

### 2.3 Keyframes & FOUC Prevention

Inline `<head>` script prevents flash of unstyled/unanimated elements before GSAP initializes, with a 3-second failsafe:

```html
<script>
  document.documentElement.dataset.motion = 'pending';
  setTimeout(function () {
    document.documentElement.removeAttribute('data-motion');
  }, 3000);
</script>
```

```css
@media (prefers-reduced-motion: no-preference) {
  [data-motion=pending] [data-intro=title],
  [data-motion=pending] [data-intro=subhead],
  [data-motion=pending] [data-intro=wallpaper],
  [data-motion=pending] [data-intro=walkthrough],
  [data-motion=pending] [data-intro=cta],
  [data-motion=pending] [data-reveal],
  [data-motion=pending] [data-nav],
  [data-motion=pending] [data-closing=cta] {
    opacity: 0;
  }
}

[data-reveal-glass] { position: relative; }
[data-reveal-glass]:after {
  content: "";
  inset: calc(var(--reveal-veil-bleed, 0px) * -1);
  z-index: 2000;
  background: var(--color-canvas);
  opacity: var(--reveal-veil, 0);
  pointer-events: none;
  position: absolute;
}

@keyframes price-swap {
  0% { opacity: 0; translate: 0 .5rem; }
  to { opacity: 1; translate: 0; }
}
@keyframes step-swap {
  0% { opacity: 0; translate: 0 .375rem; }
  to { opacity: 1; translate: 0; }
}
@keyframes cascade-in {
  0% { opacity: 0; translate: 0 -.75rem; }
  to { opacity: 1; translate: 0; }
}
@keyframes roadmap-pulse {
  0% { opacity: .35; scale: 1; }
  70%, to { opacity: 0; scale: 2.4; }
}
@keyframes widget-copy-word {
  0% { opacity: 0; }
}
```

### 2.4 Sticky Header, Morphing Dropdown & Mobile Drawer CSS

```css
.nav-shell {
  padding-block: var(--nav-inset);
  z-index: 10;
  position: relative;
}

.nav-band {
  pointer-events: none;
  background-color: color-mix(in srgb, var(--palette-canvas) var(--nav-veil), var(--palette-canvas-clear));
  position: absolute;
  inset: 0;
  -webkit-backdrop-filter: blur(var(--nav-blur));
  backdrop-filter: blur(var(--nav-blur));
  -webkit-mask-image: linear-gradient(to bottom,
    #000 calc(100% - var(--nav-fade)),
    #000000fc calc(100% - var(--nav-fade) * .9375),
    #000000f4 calc(100% - var(--nav-fade) * .875),
    #000000d7 calc(100% - var(--nav-fade) * .75),
    #000000ae calc(100% - var(--nav-fade) * .625),
    #00000080 calc(100% - var(--nav-fade) * .5),
    #00000051 calc(100% - var(--nav-fade) * .375),
    #00000028 calc(100% - var(--nav-fade) * .25),
    #0000000b calc(100% - var(--nav-fade) * .125),
    #00000003 calc(100% - var(--nav-fade) * .0625),
    #0000 100%);
  mask-image: linear-gradient(to bottom,
    #000 calc(100% - var(--nav-fade)),
    #000000fc calc(100% - var(--nav-fade) * .9375),
    #000000f4 calc(100% - var(--nav-fade) * .875),
    #000000d7 calc(100% - var(--nav-fade) * .75),
    #000000ae calc(100% - var(--nav-fade) * .625),
    #00000080 calc(100% - var(--nav-fade) * .5),
    #00000051 calc(100% - var(--nav-fade) * .375),
    #00000028 calc(100% - var(--nav-fade) * .25),
    #0000000b calc(100% - var(--nav-fade) * .125),
    #00000003 calc(100% - var(--nav-fade) * .0625),
    #0000 100%);
}

/* Desktop Morphing Dropdown */
.nav-dropdown {
  --nav-dropdown-glide: var(--duration-disclosure);
  --nav-dropdown-swap: calc(var(--nav-dropdown-glide) * .7);
  --nav-dropdown-exit: calc(var(--duration-disclosure) * .6);
  --nav-dropdown-shift: 1.5rem;
  --nav-dropdown-rise: .375rem;
  padding-top: calc(var(--nav-inset) + .25rem);
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition: opacity var(--nav-dropdown-exit) var(--ease-release),
              visibility 0s linear var(--nav-dropdown-exit);
  position: absolute;
  top: 100%;
  left: 0;
}
.nav-dropdown[data-open=true] {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transition: opacity var(--duration-disclosure) var(--ease-glide), visibility 0s;
}
.nav-dropdown[data-open=true][data-settled=true] {
  transition: opacity var(--duration-disclosure) var(--ease-glide),
              visibility 0s,
              translate var(--nav-dropdown-glide) var(--ease-emerge);
}
.nav-dropdown-surface {
  border-radius: var(--radius-sm);
  background-color: var(--palette-canvas);
  box-shadow: var(--shadow-large), 0 0 0 1px color-mix(in srgb, var(--palette-ink) 4%, transparent);
  position: relative;
  overflow: hidden;
  translate: 0 calc(var(--nav-dropdown-rise) * -1);
  transition: translate var(--duration-disclosure) var(--ease-glide);
}
.nav-dropdown[data-open=true] .nav-dropdown-surface {
  translate: 0;
}
.nav-dropdown[data-open=true][data-settled=true] .nav-dropdown-surface {
  transition: translate var(--duration-disclosure) var(--ease-glide),
              width var(--nav-dropdown-glide) var(--ease-emerge),
              height var(--nav-dropdown-glide) var(--ease-emerge);
}
.nav-dropdown-pane {
  opacity: 0;
  visibility: hidden;
  width: max-content;
  transition: opacity var(--nav-dropdown-swap) var(--ease-ui),
              translate var(--nav-dropdown-glide) var(--ease-emerge),
              visibility 0s linear var(--nav-dropdown-swap);
  position: absolute;
  top: 0;
  left: 0;
}
.nav-dropdown-pane[data-side=before] { translate: calc(var(--nav-dropdown-shift) * -1) 0; }
.nav-dropdown-pane[data-side=after]  { translate: var(--nav-dropdown-shift) 0; }
.nav-dropdown-pane[data-side=active] {
  opacity: 1;
  visibility: visible;
  translate: 0;
  transition: opacity var(--nav-dropdown-swap) var(--ease-ui),
              translate var(--nav-dropdown-glide) var(--ease-emerge),
              visibility 0s;
}
.nav-dropdown:not([data-settled=true]) .nav-dropdown-pane { transition: none; }
.nav-dropdown-item { border-radius: calc(var(--radius-sm) - .5rem); }
.nav-dropdown-item:hover,
.nav-dropdown-item:focus-visible,
.nav-dropdown-item[data-picked=true] {
  background-color: var(--palette-surface);
}
.nav-dropdown-preview {
  border-radius: calc(var(--radius-sm) - .5rem);
  background-color: var(--palette-surface);
  flex: none;
  position: relative;
  overflow: hidden;
}
.nav-dropdown-preview-layer {
  z-index: 0;
  opacity: 0;
  transition: opacity 0s linear var(--duration-swap);
  position: absolute;
  inset: 0;
}
.nav-dropdown-preview-layer[data-picked=true] {
  z-index: 1;
  opacity: 1;
  transition: opacity var(--duration-swap) var(--ease-ui);
}

/* Mobile Hamburger & Circular Clip-Path Menu */
.nav-burger-line {
  width: var(--nav-burger-line);
  height: var(--nav-burger-stroke);
  margin-left: calc(var(--nav-burger-line) / -2);
  margin-top: calc(var(--nav-burger-stroke) / -2);
  border-radius: var(--radius-pill);
  transition: rotate var(--nav-burger-stage) var(--ease-emerge),
              translate var(--nav-burger-stage) var(--ease-emerge) var(--nav-burger-stage),
              opacity var(--nav-burger-stage) var(--ease-emerge) var(--nav-burger-stage);
  background-color: currentColor;
  position: absolute;
  top: 50%;
  left: 50%;
}
.nav-burger-line:first-child { translate: 0 calc(var(--nav-burger-gap) * -1); }
.nav-burger-line:last-child  { translate: 0 var(--nav-burger-gap); }

[data-menu-open=true] .nav-burger-line {
  transition: translate var(--nav-burger-stage) var(--ease-emerge),
              opacity var(--nav-burger-stage) var(--ease-emerge),
              rotate var(--nav-burger-stage) var(--ease-emerge) var(--nav-burger-stage);
  translate: 0;
}
[data-menu-open=true] .nav-burger-line:first-child   { rotate: 45deg; }
[data-menu-open=true] .nav-burger-line:nth-child(2)  { opacity: 0; }
[data-menu-open=true] .nav-burger-line:last-child    { rotate: -45deg; }

.nav-menu {
  visibility: hidden;
  transition: visibility 0s linear var(--duration-menu-exit);
  position: fixed;
  inset: 0;
  overflow: hidden;
}
[data-menu-open=true] .nav-menu {
  visibility: visible;
  transition-delay: 0s;
}
.nav-menu-ground {
  --nav-menu-x: calc(100% - var(--nav-inset-x) - var(--nav-burger-size) / 2);
  --nav-menu-y: calc(var(--nav-inset) + var(--nav-burger-size) / 2);
  background-color: var(--palette-canvas);
  clip-path: circle(0% at var(--nav-menu-x) var(--nav-menu-y));
  transition: clip-path var(--duration-menu-exit) var(--ease-release);
  position: absolute;
  inset: 0;
}
[data-menu-open=true] .nav-menu-ground {
  clip-path: circle(150% at var(--nav-menu-x) var(--nav-menu-y));
  transition: clip-path var(--duration-menu) var(--ease-glide);
}
.nav-menu-body {
  overscroll-behavior: contain;
  touch-action: manipulation;
  padding-top: var(--nav-height);
  padding-inline: var(--nav-inset-x);
  padding-bottom: calc(2rem + env(safe-area-inset-bottom));
  flex-direction: column;
  display: flex;
  position: absolute;
  inset: 0;
  overflow-y: auto;
}
.nav-menu-item {
  --nav-menu-item-exit: calc(var(--duration-menu-exit) * .6);
  opacity: 0;
  transition: opacity var(--nav-menu-item-exit) var(--ease-release),
              translate var(--nav-menu-item-exit) var(--ease-release);
  translate: 0 .75rem;
}
[data-menu-open=true] .nav-menu-item {
  --nav-menu-delay: calc(var(--delay-menu-content) + var(--stagger-menu) * var(--menu-index, 0));
  opacity: 1;
  transition: opacity var(--duration-disclosure) var(--ease-glide) var(--nav-menu-delay),
              translate var(--duration-disclosure) var(--ease-glide) var(--nav-menu-delay);
  translate: 0;
}
```

### 2.5 Sticky Scroll "About" Section CSS

Extracted from `home-DL54nMDs.css`:

```css
.about-root {
  --bottom-safe-space: clamp(120px, 14vh, 240px);
  min-height: calc(390vh + var(--bottom-safe-space));
  padding-bottom: var(--bottom-safe-space);
  background: var(--color-canvas);
  color: var(--color-ink);
  z-index: 1;
  position: relative;
}

.about-scene {
  --copy-opacity: 1;
  --copy-y: 0px;
  isolation: isolate;
  place-items: center;
  width: 100%;
  min-height: max(740px, 100svh);
  padding-inline: 1.5rem;
  display: grid;
  position: sticky;
  top: 0;
  overflow: hidden;
}

.about-media-layer {
  pointer-events: none;
  position: absolute;
  inset: 0;
}

.about-media-item {
  --media-width: 280px;
  --media-mobile-width: var(--media-width);
  --media-z-index: 1;
  z-index: var(--media-z-index);
  width: var(--media-width);
  will-change: transform;
  transform-origin: 50%;
  place-items: center;
  display: grid;
  position: absolute;
  top: 50%;
  left: 50%;
}

.about-media-item > img {
  border-radius: var(--radius-sm);
  user-select: none;
  pointer-events: none;
  width: 100%;
  height: auto;
  display: block;
}

.about-logo-wrap {
  z-index: 4;
  color: var(--color-ink);
  pointer-events: none;
  transform-origin: 50%;
  will-change: transform, opacity;
  position: absolute;
  top: 50%;
  left: 50%;
}

.about-logo {
  width: 260px;
  height: auto;
  display: block;
}

.about-statement {
  z-index: 20;
  text-align: center;
  width: 850px;
  max-width: calc(100vw - 3rem);
  opacity: var(--copy-opacity);
  transform: translateY(var(--copy-y));
  will-change: opacity, transform;
  pointer-events: none;
  margin: 0;
  position: relative;
}

.about-statement-word {
  --word-opacity: 1;
  opacity: var(--word-opacity);
}

@media (width <= 700px) {
  .about-root {
    --bottom-safe-space: clamp(120px, 16vh, 260px);
    min-height: calc(345vh + var(--bottom-safe-space));
  }
  .about-scene { min-height: max(680px, 100svh); }
  .about-logo { width: 192px; }
  .about-media-item { width: var(--media-mobile-width); }
  .about-statement-break { display: none; }
  .about-statement { max-width: min(30ch, 100vw - 3rem); }
}
```

### 2.6 Gallery, Marquee & Copy-Widget CSS

```css
.gallery-marquee {
  --gallery-marquee-tile: calc(100cqw - 2rem);
  touch-action: pan-y;
  overflow: clip;
  container-type: inline-size;
}
@media (width >= 40rem) {
  .gallery-marquee {
    --gallery-marquee-tile: calc((100cqw - 4rem - var(--gallery-gap)) / 2);
  }
}
@media (width >= 64rem) {
  .gallery-marquee {
    --gallery-marquee-tile: calc((100cqw - 4rem - 2 * var(--gallery-gap)) / 3);
  }
}
.gallery-marquee__track {
  will-change: transform;
  width: max-content;
  display: flex;
  transform: translate(-33.3333%);
}
.gallery-marquee__set { display: flex; }
.gallery-marquee .gallery-box {
  width: var(--gallery-marquee-tile);
  margin: 0 var(--gallery-gap) 0 0;
  flex: none;
}

.no-scrollbar { scrollbar-width: none; -ms-overflow-style: none; }
.no-scrollbar::-webkit-scrollbar { display: none; }
```

---

## 3. Motion System, Easing & Smooth Scroll

### 3.1 Cubic-Bezier Tokens & Evaluator

Extracted from `sectionLink-B9ZEhjQ3.js`. GSAP consumes exact JavaScript bezier functions matching CSS `cubic-bezier(...)` curves via Newton-Raphson inversion:

```js
const BEZIER_POINTS = {
  glide:   [0.33, 1, 0.68, 1],
  emerge:  [0.22, 1, 0.36, 1],
  release: [0.55, 0, 0.35, 1],
  trace:   [0.33, 0, 0.2, 1],
  ui:      [0.4, 0, 0.2, 1],
  flood:   [0.4, 0, 1, 1],
};

const DURATIONS_MS = {
  hover: 150,
  press: 100,
  enter: 800,
  exit: 1000,
  genesis: 2000,
};

const TIMING = {
  staggerRatio: 0.13,
  beatRatio: 0.6,
  get staggerMs() { return DURATIONS_MS.enter * this.staggerRatio; }, // 104ms
  get beatMs()    { return DURATIONS_MS.enter * this.beatRatio; },    // 480ms
};

const SCROLL_REVEAL = {
  riseY: 24,
  start: "top 85%",
  once: true,
};

function createCubicBezier(x1, y1, x2, y2) {
  const A = (a1, a2) => 1 - 3 * a2 + 3 * a1;
  const B = (a1, a2) => 3 * a2 - 6 * a1;
  const C = (a1) => 3 * a1;
  const sample = (t, a1, a2) => ((A(a1, a2) * t + B(a1, a2)) * t + C(a1)) * t;
  const slope = (t, a1, a2) => 3 * A(a1, a2) * t * t + 2 * B(a1, a2) * t + C(a1);

  return (x) => {
    const clamped = x < 0 ? 0 : x > 1 ? 1 : x;
    if (clamped === 0 || clamped === 1) return clamped;

    let t = clamped;
    for (let i = 0; i < 8; i++) {
      const d = slope(t, x1, x2);
      if (d === 0) break;
      const err = sample(t, x1, x2) - clamped;
      if (Math.abs(err) < 1e-6) return sample(t, y1, y2);
      t -= err / d;
    }

    let lo = 0, hi = 1;
    t = clamped;
    while (hi - lo > 1e-6) {
      if (sample(t, x1, x2) < clamped) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return sample(t, y1, y2);
  };
}

export const EASINGS = {
  glide:   createCubicBezier(...BEZIER_POINTS.glide),
  emerge:  createCubicBezier(...BEZIER_POINTS.emerge),
  release: createCubicBezier(...BEZIER_POINTS.release),
  trace:   createCubicBezier(...BEZIER_POINTS.trace),
  ui:      createCubicBezier(...BEZIER_POINTS.ui),
  flood:   createCubicBezier(...BEZIER_POINTS.flood),
};

export const GSAP_PRESETS = {
  enter:   { duration: DURATIONS_MS.enter / 1000, ease: EASINGS.glide },     // 0.8s
  exit:    { duration: DURATIONS_MS.exit / 1000, ease: EASINGS.release },    // 1.0s
  genesis: { duration: DURATIONS_MS.genesis / 1000, ease: EASINGS.trace },   // 2.0s
  hover:   { duration: DURATIONS_MS.hover / 1000, ease: EASINGS.ui },        // 0.15s
  press:   { duration: DURATIONS_MS.press / 1000, ease: EASINGS.ui },        // 0.1s
};
```

### 3.2 Lenis Smooth Scroll

Extracted from `root-CMi0GVBY.js`:

```js
// Skipped when prefers-reduced-motion: reduce
const lenis = new Lenis({
  duration: 1.2,
  smoothWheel: true,
});

// Synced to GSAP ticker so ScrollTrigger tracks smooth scroll
gsap.ticker.add((time) => lenis.raf(time * 1000));
```

### 3.3 GSAP Scroll-Triggered Reveals (`[data-reveal]`)

Extracted from `CallToAction-DTDIjmdC.js`:

```js
function useSectionReveal(containerRef, { onComplete } = {}) {
  const reducedMotion = useReducedMotion();

  useGSAP(() => {
    const root = containerRef.current;
    if (!root) return;

    const elements = gsap.utils.toArray(root.querySelectorAll("[data-reveal]"));
    if (!elements.length || reducedMotion) {
      onComplete?.();
      return;
    }

    const groups = new Map();
    for (const el of elements) {
      const order = Number(el.dataset.reveal) || 0;
      if (!groups.has(order)) groups.set(order, []);
      groups.get(order).push(el);
    }

    const sorted = [...groups.entries()].sort(([a], [b]) => a - b);
    const isGlass = (el) => el.hasAttribute("data-reveal-glass");

    gsap.set(elements.filter((el) => !isGlass(el)), {
      opacity: 0,
      y: SCROLL_REVEAL.riseY,
      willChange: "transform, opacity",
    });
    gsap.set(elements.filter(isGlass), {
      y: SCROLL_REVEAL.riseY,
      willChange: "transform",
      "--reveal-veil": 1,
    });

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: elements[0] ?? root,
        start: SCROLL_REVEAL.start, // "top 85%"
        once: SCROLL_REVEAL.once,   // true
      },
      onComplete: () => {
        gsap.set(elements, { clearProps: "transform,willChange" });
        onComplete?.();
      },
    });

    const staggerS = TIMING.staggerMs / 1000; // 0.104s
    const beatS = TIMING.beatMs / 1000;       // 0.48s

    sorted.forEach(([, group], groupIdx) => {
      group.forEach((el, itemIdx) => {
        tl.to(
          el,
          isGlass(el)
            ? { "--reveal-veil": 0, y: 0, ...GSAP_PRESETS.enter }
            : { opacity: 1, y: 0, ...GSAP_PRESETS.enter },
          groupIdx * staggerS + itemIdx * beatS
        );
      });
    });
  }, { scope: containerRef, dependencies: [reducedMotion], revertOnUpdate: true });
}
```

---

## 4. Hero Section & Logo Genesis

### 4.1 Metaball / Gooey Logo SVG Generator & GSAP Timeline

Extracted from `CallToAction-DTDIjmdC.js` & `home-D0NzNBsQ.js`. Computes 6 radial circles + center circle (`r = 33.273`, `viewBox="0 0 238 264.518"`) joined by concave cubic-Bezier metaball bridges:

```js
const LOGO_H = 264.518;
const LOGO_CY = LOGO_H / 2;
const HALF_PI = Math.PI / 2;
const NODE_RADIUS = 33.273;

function tangentPoint(p, center, r, other, handleLength) {
  let dx = (p.x - center.x) / r;
  let dy = -((p.y - center.y) / r);
  let nx = dx;
  if (dy * (other.x - p.x) + nx * (other.y - p.y) < 0) {
    dy = -dy;
    nx = -nx;
  }
  return { x: p.x + dy * handleLength, y: p.y + nx * handleLength };
}

function metaballBridge(c1, r1, c2, r2, blend1, blend2) {
  const dist = Math.hypot(c2.x - c1.x, c2.y - c1.y);
  if (r1 < 0.5 || r2 < 0.5 || dist <= Math.abs(r1 - r2) + 0.5) return "";

  let u1 = 0, u2 = 0;
  if (dist < r1 + r2) {
    u1 = Math.acos((r1 * r1 + dist * dist - r2 * r2) / (2 * r1 * dist));
    u2 = Math.acos((r2 * r2 + dist * dist - r1 * r1) / (2 * r2 * dist));
  }

  const angle = Math.atan2(c2.y - c1.y, c2.x - c1.x);
  const rev = angle + Math.PI;
  const a1 = u1 + (HALF_PI - u1) * blend1;
  const a2 = u2 + (HALF_PI - u2) * blend2;

  const p1 = { x: c1.x + r1 * Math.cos(angle + a1), y: c1.y + r1 * Math.sin(angle + a1) };
  const p2 = { x: c1.x + r1 * Math.cos(angle - a1), y: c1.y + r1 * Math.sin(angle - a1) };
  const p3 = { x: c2.x + r2 * Math.cos(rev - a2),   y: c2.y + r2 * Math.sin(rev - a2) };
  const p4 = { x: c2.x + r2 * Math.cos(rev + a2),   y: c2.y + r2 * Math.sin(rev + a2) };

  const span = Math.hypot(p1.x - p3.x, p1.y - p3.y);
  const scale = Math.min(((blend1 + blend2) * 0.5) * 2.4, span / Math.max(r1 + r2, 0.01));

  const h1 = tangentPoint(p1, c1, r1, p3, r1 * scale);
  const h2 = tangentPoint(p3, c2, r2, p1, r2 * scale);
  const h3 = tangentPoint(p2, c1, r1, p4, r1 * scale);
  const h4 = tangentPoint(p4, c2, r2, p2, r2 * scale);

  const fmt = (n) => n.toFixed(2);
  return (
    `M${fmt(p1.x)},${fmt(p1.y)} ` +
    `C${fmt(h1.x)},${fmt(h1.y)} ${fmt(h2.x)},${fmt(h2.y)} ${fmt(p3.x)},${fmt(p3.y)} ` +
    `L${fmt(p4.x)},${fmt(p4.y)} ` +
    `C${fmt(h4.x)},${fmt(h4.y)} ${fmt(h3.x)},${fmt(h3.y)} ${fmt(p2.x)},${fmt(p2.y)}Z`
  );
}

function renderCausalMarkSVG(state) {
  const t = 0.12 + (state.blend / 100) * 0.78;
  const center = { x: 119, y: LOGO_CY };
  const r = state.radius * state.centerScale;
  const bridgeOpacity = Math.max(0, Math.min(1, state.distance / NODE_RADIUS));
  const satellites = [];

  for (let i = 0; i < 6; i++) {
    const a = -HALF_PI + (Math.PI / 3) * i;
    satellites.push({
      x: 119 + state.distance * Math.cos(a),
      y: LOGO_CY + state.distance * Math.sin(a),
      r: NODE_RADIUS * state[`p${i}`],
    });
  }

  let bridges = "";
  let circles = "";
  for (let i = 0; i < 6; i++) {
    if (r > 0.5 && satellites[i].r > 0.5) {
      bridges += `<path d="${metaballBridge(center, r, satellites[i], satellites[i].r, t, t)}"/>`;
    }
  }
  if (r > 0.5) circles += `<circle cx="119" cy="${LOGO_CY}" r="${r.toFixed(2)}"/>`;
  for (const sat of satellites) {
    if (sat.r > 0.5) circles += `<circle cx="${sat.x.toFixed(2)}" cy="${sat.y.toFixed(2)}" r="${sat.r.toFixed(2)}"/>`;
  }

  return `<g fill="currentColor">${bridgeOpacity > 0.001 ? `<g opacity="${bridgeOpacity.toFixed(3)}">${bridges}</g>` : ""}${circles}</g>`;
}

function createGenesisTimeline(onUpdate) {
  const state = {
    radius: 0, distance: 0, blend: 0, centerScale: 0,
    p0: 0, p1: 0, p2: 0, p3: 0, p4: 0, p5: 0,
  };
  const tl = gsap.timeline({ paused: true, onUpdate: () => onUpdate(state) });
  tl.to(state, { radius: NODE_RADIUS, centerScale: 1, duration: 1.1, ease: "power3.out" }, 0.25);
  tl.set(state, { p0: 1, p1: 1, p2: 1, p3: 1, p4: 1, p5: 1, blend: 80 }, 1.35);
  tl.to(state, { distance: 99, duration: 1.6, ease: "power2.out" }, 1.4);
  return { state, timeline: tl }; // Scrubbed by timeline.time(progress * 3)
}
```

### 4.2 Hero Intro Choreography

Extracted from `useHeroIntro-DAEwuxYm.js` and `site-BMGaW_si.js`:

```js
const STAGGER_S = TIMING.staggerMs / 1000;          // 0.104s
const BEAT_S = TIMING.beatMs / 1000;                // 0.48s
const LOGO_DOCK_TIME = GSAP_PRESETS.genesis.duration * 0.6; // 1.2s
const FIRST_BEAT_TIME = LOGO_DOCK_TIME + BEAT_S;            // 1.68s
export const NAV_INTRO_DELAY = FIRST_BEAT_TIME + STAGGER_S * 2; // 1.888s

function useHeroIntro(heroRef, { onGenesisProgress, onComplete }) {
  const reducedMotion = useReducedMotion();

  useGSAP(() => {
    const root = heroRef.current;
    if (!root) return;

    const q = (attr) => root.querySelector(`[data-intro="${attr}"]`);
    const logo = q("logo");
    const title = q("title");
    const subhead = q("subhead");
    const cta = q("cta");
    const wallpaper = q("wallpaper");
    const walkthrough = q("walkthrough");

    if (reducedMotion || window.scrollY > 0) {
      onGenesisProgress(1);
      onComplete?.();
      return;
    }

    const rising = [wallpaper, title, walkthrough, subhead].filter(Boolean);
    gsap.set(rising, { opacity: 0.001, y: SCROLL_REVEAL.riseY, willChange: "transform, opacity" });
    gsap.set(cta, { opacity: 0, willChange: "opacity" });

    if (logo) {
      const rect = logo.getBoundingClientRect();
      gsap.set(logo, {
        x: window.innerWidth / 2 - (rect.left + rect.width / 2),
        y: window.innerHeight / 2 - (rect.top + rect.height / 2),
        scale: 1,
        willChange: "transform",
      });
    }

    const proxy = { value: 0 };
    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set([...rising, cta].filter(Boolean), { clearProps: "transform,opacity,willChange" });
        if (logo) gsap.set(logo, { clearProps: "willChange" });
        onComplete?.();
      },
    });

    tl.to(proxy, {
      value: 1,
      ...GSAP_PRESETS.genesis,
      onUpdate: () => onGenesisProgress(proxy.value),
    }, 0);

    if (logo) {
      tl.to(logo, { x: 0, y: 0, scale: 0.25, ...GSAP_PRESETS.enter }, LOGO_DOCK_TIME);
    }
    tl.to([wallpaper, title].filter(Boolean), { opacity: 1, y: 0, ...GSAP_PRESETS.enter }, FIRST_BEAT_TIME);
    tl.to([walkthrough, subhead].filter(Boolean), { opacity: 1, y: 0, ...GSAP_PRESETS.enter }, FIRST_BEAT_TIME + STAGGER_S);
    if (cta) {
      tl.to(cta, { opacity: 1, ...GSAP_PRESETS.enter }, NAV_INTRO_DELAY);
    }
  }, { scope: heroRef, dependencies: [reducedMotion], revertOnUpdate: true });
}
```

### 4.3 Hero Frosted Glass & Grain Wallpaper Markup

```html
<div
  data-intro="wallpaper"
  class="mt-16 flex w-full items-center px-4 py-section sm:mt-24 sm:px-6"
  style="
    background-image: var(--walkthrough-grain), url(/assets/walkthrough-bg-DPcu8gFY.webp);
    background-size: 240px 240px, cover;
    background-position: 0 0, center;
    background-repeat: repeat, no-repeat;
    background-blend-mode: overlay, normal;
  "
>
  <div
    data-intro="walkthrough"
    class="mx-auto aspect-[1100/596] w-full max-w-content overflow-hidden shadow-bloom"
    style="
      border-radius: 1.25% / 2.307%;
      background: var(--walkthrough-glass-veil);
      backdrop-filter: blur(var(--walkthrough-glass-blur)) saturate(var(--walkthrough-glass-saturate));
      -webkit-backdrop-filter: blur(var(--walkthrough-glass-blur)) saturate(var(--walkthrough-glass-saturate));
    "
  >
    <!-- Scaled 1100x596 walkthrough app frame -->
  </div>
</div>
```

---

## 5. Sticky Scroll "About" Orbit Scene

Extracted from `home-D0NzNBsQ.js`. Combines sticky scroll progress (`0.085` to `0.90`), elliptical orbital paths, dual-sine continuous drift, magnetic pointer attraction (`80px–520px` falloff), and word-by-word text opacity reveal (`0.14` to `1`):

```js
const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (edge0, edge1, x) => {
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

// Scroll remapping
const START_OFFSET = 0.12 - 0.035; // 0.085
const END_OFFSET = 0.9;
const remapScroll = (scrollP) => clamp((scrollP - START_OFFSET) / (END_OFFSET - START_OFFSET));

// Word-by-word reveal for:
// "The most ambitious ideas require space to proliferate." / "Give your plan the space it deserves."
const WORD_TRAIL = 3;
const WORD_BASE_OPACITY = 0.14;
const wordOpacity = (wordIdx, wordPhase, totalWords) =>
  lerp(WORD_BASE_OPACITY, 1, clamp((wordPhase * (totalWords + WORD_TRAIL) - wordIdx) / WORD_TRAIL));

// Logo motion config (scales from 1/5 up to 1, synced to genesis scrub [1.35/3 .. 1])
const ABOUT_LOGO_CONFIG = {
  start: { x: 0, y: -21, rotate: 0, scale: 0.2 },
  end: { x: 0, y: 0, rotate: 0, scale: 1 },
  mobileEnd: { x: 0, y: 0, rotate: 0, scale: 1 },
  phase: 1.35, drift: 0.68, swirl: 2.2, turns: 0.62, pull: 12,
  enterStart: 0.04, enterEnd: 0.62, fadeIn: false, rotationDrift: 0,
};

// Orbiting canvas items (exact parameters)
const ABOUT_ITEMS = [
  { id: "image-2", width: "clamp(140px, 14vw, 250px)", mobileWidth: "clamp(110px, 38vw, 180px)", zIndex: 6,
    start: { x: -98, y: -6, rotate: -9, scale: 0.95 }, end: { x: 40, y: 2, rotate: 8, scale: 1 },
    mobileStart: { x: -96, y: -6, rotate: -8, scale: 0.85 }, mobileEnd: { x: 38, y: 2, rotate: 7, scale: 0.9 },
    phase: 0.55, drift: 0.7, swirl: 3.5, turns: 0.6, pull: 18, enterStart: 0, enterEnd: 0.42 },

  { id: "image-1-1", width: "clamp(140px, 14vw, 245px)", mobileWidth: "clamp(108px, 37vw, 176px)", zIndex: 7,
    start: { x: 99, y: 7, rotate: 10, scale: 0.95 }, end: { x: -41, y: 0, rotate: -8, scale: 1 },
    mobileStart: { x: 96, y: 7, rotate: 9, scale: 0.85 }, mobileEnd: { x: -39, y: 0, rotate: -7, scale: 0.9 },
    phase: 5.55, drift: 0.66, swirl: 3.2, turns: 0.6, pull: 18, enterStart: 0.06, enterEnd: 0.48 },

  { id: "branding-brief", width: "clamp(195px, 20vw, 305px)", mobileWidth: "clamp(170px, 60vw, 250px)", zIndex: 3,
    start: { x: -20, y: -12, rotate: -12, scale: 0.72 }, end: { x: -20, y: -12, rotate: -6, scale: 0.98 },
    mobileStart: { x: -19, y: -12, rotate: -10, scale: 0.66 }, mobileEnd: { x: -19, y: -12, rotate: -5, scale: 0.84 },
    orbit: { centerX: 0, centerY: 0, radiusX: 58, radiusY: 50, startAngle: 40, endAngle: -140, mobileRadiusX: 46, mobileRadiusY: 40 },
    phase: 4.2, drift: 0.7, swirl: 5, turns: 0.8, pull: 18, enterStart: 0.2, enterEnd: 0.86 },

  { id: "image-3", width: "clamp(145px, 15vw, 258px)", mobileWidth: "clamp(112px, 38vw, 185px)", zIndex: 2,
    start: { x: -29, y: -27, rotate: 11, scale: 0.72 }, end: { x: -29, y: -27, rotate: 6, scale: 1 },
    mobileStart: { x: -28, y: -27, rotate: 9, scale: 0.66 }, mobileEnd: { x: -28, y: -27, rotate: 5, scale: 0.9 },
    orbit: { centerX: 0, centerY: 0, radiusX: 60, radiusY: 52, startAngle: 128, endAngle: -72, mobileRadiusX: 47, mobileRadiusY: 42 },
    phase: 2.85, drift: 0.63, swirl: 6, turns: 0.95, pull: 20, enterStart: 0.26, enterEnd: 0.92 },

  { id: "mood-board", width: "clamp(136px, 13.6vw, 220px)", mobileWidth: "clamp(120px, 41.6vw, 180px)", zIndex: 3,
    start: { x: 21, y: -17, rotate: 12, scale: 0.74 }, end: { x: 21, y: -17, rotate: 7, scale: 1 },
    mobileStart: { x: 20, y: -17, rotate: 10, scale: 0.66 }, mobileEnd: { x: 20, y: -17, rotate: 6, scale: 0.84 },
    orbit: { centerX: 0, centerY: 0, radiusX: 60, radiusY: 52, startAngle: 156, endAngle: -34, mobileRadiusX: 47, mobileRadiusY: 42 },
    phase: 1.8, drift: 0.58, swirl: 5.5, turns: 1, pull: 16, enterStart: 0.3, enterEnd: 0.95 },

  { id: "image-3-1", width: "clamp(138px, 14vw, 245px)", mobileWidth: "clamp(108px, 37vw, 176px)", zIndex: 2,
    start: { x: 30, y: -27, rotate: -12, scale: 0.72 }, end: { x: 30, y: -27, rotate: -5, scale: 0.98 },
    mobileStart: { x: 28, y: -27, rotate: -10, scale: 0.66 }, mobileEnd: { x: 28, y: -27, rotate: -5, scale: 0.88 },
    orbit: { centerX: 0, centerY: 0, radiusX: 62, radiusY: 50, startAngle: 129, endAngle: -20, mobileRadiusX: 48, mobileRadiusY: 40 },
    phase: 4.85, drift: 0.72, swirl: 6.5, turns: 1.05, pull: 20, enterStart: 0.34, enterEnd: 0.98 },

  { id: "website-brief", width: "clamp(195px, 20vw, 305px)", mobileWidth: "clamp(170px, 60vw, 250px)", zIndex: 3,
    start: { x: 1, y: 30, rotate: -11, scale: 0.74 }, end: { x: 1, y: 30, rotate: -6, scale: 0.98 },
    mobileStart: { x: 1, y: 30, rotate: -9, scale: 0.66 }, mobileEnd: { x: 1, y: 30, rotate: -5, scale: 0.82 },
    orbit: { centerX: 0, centerY: 0, radiusX: 58, radiusY: 50, startAngle: -42, endAngle: 138, mobileRadiusX: 46, mobileRadiusY: 40 },
    phase: 0.2, drift: 0.62, swirl: 5, turns: 0.9, pull: 16, enterStart: 0.4, enterEnd: 1 },

  { id: "causal-link", width: "clamp(205px, 21vw, 325px)", mobileWidth: "clamp(175px, 62vw, 255px)", zIndex: 8,
    start: { x: 33, y: 17, rotate: 8, scale: 0.72 }, end: { x: 33, y: 17, rotate: 3, scale: 0.98 },
    mobileStart: { x: 31, y: 17, rotate: 6, scale: 0.66 }, mobileEnd: { x: 31, y: 17, rotate: 2, scale: 0.84 },
    orbit: { centerX: 0, centerY: 0, radiusX: 56, radiusY: 50, startAngle: -120, endAngle: 70, mobileRadiusX: 45, mobileRadiusY: 40 },
    phase: 1.12, drift: 0.6, swirl: 5.5, turns: 0.85, pull: 18, enterStart: 0.46, enterEnd: 1 },

  { id: "image-2-1", width: "clamp(135px, 13vw, 235px)", mobileWidth: "clamp(105px, 36vw, 170px)", zIndex: 2,
    start: { x: -6, y: 32, rotate: 12, scale: 0.72 }, end: { x: -6, y: 32, rotate: 7, scale: 0.98 },
    mobileStart: { x: -6, y: 32, rotate: 10, scale: 0.66 }, mobileEnd: { x: -6, y: 32, rotate: 6, scale: 0.88 },
    orbit: { centerX: 0, centerY: 0, radiusX: 54, radiusY: 48, startAngle: 220, endAngle: 35, mobileRadiusX: 44, mobileRadiusY: 38 },
    phase: 2.25, drift: 0.64, swirl: 6, turns: 1, pull: 20, enterStart: 0.5, enterEnd: 1 },

  { id: "todo", width: "clamp(170px, 17vw, 270px)", mobileWidth: "clamp(150px, 52vw, 210px)", zIndex: 8,
    start: { x: -31, y: 14, rotate: -12, scale: 0.74 }, end: { x: -31, y: 14, rotate: -7, scale: 0.96 },
    mobileStart: { x: -29, y: 14, rotate: -10, scale: 0.66 }, mobileEnd: { x: -29, y: 14, rotate: -6, scale: 0.82 },
    orbit: { centerX: 0, centerY: 0, radiusX: 60, radiusY: 50, startAngle: 342, endAngle: 162, mobileRadiusX: 47, mobileRadiusY: 40 },
    phase: 3.6, drift: 0.56, swirl: 5, turns: 0.95, pull: 16, enterStart: 0.55, enterEnd: 1 },
];

function computeOrbitTransform(item, state) {
  const { progress, time, viewportWidth: vw, viewportHeight: vh } = state;
  const u = smoothstep(item.enterStart ?? 0, item.enterEnd ?? 1, progress);
  const s = smoothstep(0, 1, u);
  const isMobile = vw < 700;
  const start = isMobile ? (item.mobileStart ?? item.start) : item.start;
  const end = isMobile ? item.mobileEnd : item.end;

  const arcBoost = Math.sin(u * Math.PI);
  const swirlAngle = progress * Math.PI * 2 * item.turns + item.phase;

  let baseX, baseY;
  if (item.orbit) {
    const angle = lerp(item.orbit.startAngle, item.orbit.endAngle, s) * (Math.PI / 180);
    const rx = isMobile ? (item.orbit.mobileRadiusX ?? item.orbit.radiusX) : item.orbit.radiusX;
    const ry = isMobile ? (item.orbit.mobileRadiusY ?? item.orbit.radiusY) : item.orbit.radiusY;
    const ox = (isMobile ? (item.orbit.mobileCenterX ?? item.orbit.centerX) : item.orbit.centerX) + Math.cos(angle) * rx;
    const oy = (isMobile ? (item.orbit.mobileCenterY ?? item.orbit.centerY) : item.orbit.centerY) + Math.sin(angle) * ry;
    const settle = smoothstep(0.4, 1, s);
    baseX = lerp(ox, end.x, settle);
    baseY = lerp(oy, end.y, settle);
  } else {
    baseX = lerp(start.x, end.x, s);
    baseY = lerp(start.y, end.y, s);
  }

  const px = ((baseX + Math.cos(swirlAngle) * item.swirl * arcBoost) / 100) * vw;
  const py = ((baseY + Math.sin(swirlAngle) * item.swirl * arcBoost) / 100) * vh;

  const floatX = Math.sin(time * item.drift + item.phase) * 8 + Math.sin(time * 0.31 + item.phase * 1.7) * 4;
  const floatY = Math.cos(time * (item.drift * 0.82) + item.phase) * 7 + Math.sin(time * 0.27 + item.phase) * 4;

  const dx = state.pointerX - px;
  const dy = state.pointerY - py;
  const dist = Math.hypot(dx, dy);
  const pullFactor = smoothstep(520, 80, dist) * state.pointerStrength;
  const pullX = dist > 0.01 ? (dx / dist) * item.pull * pullFactor : 0;
  const pullY = dist > 0.01 ? (dy / dist) * item.pull * pullFactor : 0;

  const rot = lerp(start.rotate, end.rotate, s) + Math.sin(swirlAngle * 0.7) * (item.rotationDrift ?? 3.5) * arcBoost;
  const scale = lerp(start.scale, end.scale, s);
  const fadeIn = item.fadeIn === false || item.enterStart === undefined ? 1 : smoothstep(item.enterStart, item.enterStart + 0.18, progress);

  return {
    opacity: fadeIn,
    transform: `translate3d(calc(-50% + ${px + floatX + pullX}px), calc(-50% + ${py + floatY + pullY}px), 0) rotate(${rot}deg) scale(${scale})`,
  };
}
```

---

## 6. UI Components & Micro-Interactions

### 6.1 Expanding Arrow Pill CTA Button

Extracted from `CTAButton-Co9ZCrNK.js`:

```jsx
<a
  href="https://app.causal.so"
  className="group inline-flex items-center justify-center overflow-hidden rounded-pill bg-ink px-4 py-2.5 text-body-bold text-canvas transition-ui duration-cta hover:opacity-90 active:scale-[0.98] active:duration-press focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
>
  Start for free
  <span
    className="flex w-0 shrink-0 transition-ui-width duration-cta group-hover:w-[1.875rem] group-focus-visible:w-[1.875rem] motion-reduce:w-[1.875rem] motion-reduce:transition-none"
    aria-hidden="true"
  >
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="ml-2.5 size-5 shrink-0 translate-x-3 transition-ui duration-cta group-hover:translate-x-0 group-focus-visible:translate-x-0 motion-reduce:translate-x-0 motion-reduce:transition-none"
    >
      <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </span>
</a>
```

### 6.2 Desktop Morphing Nav Dropdown & Mobile Circular Menu

Extracted from `site-BMGaW_si.js`:
- **Open/Close Intent Delays:** `100ms` pointer-enter open delay, `250ms` pointer-leave close delay, `140ms` preview hover-switch debounce, `400ms` unmount grace period.
- **Horizontal Centering & Resize Morphing:** Measures each pane with `ResizeObserver`, sets explicit `width` / `height` on `.nav-dropdown-surface`, and translates `.nav-dropdown` horizontally to center under the active trigger while clamping inside the nav padding.
- **Directional Pane Slide:** Each pane sets `data-side="before" | "active" | "after"` based on index relative to the active group.
- **Mobile Drawer:** Locks Lenis + `document.documentElement.style.overflow = "hidden"`, marks sibling landmarks `inert`, and animates `.nav-menu-ground` from `circle(0%)` to `circle(150%)` centered at the burger button (`var(--nav-menu-x), var(--nav-menu-y)`).

### 6.3 Causal MCP Logo Spread

Extracted from `home-D0NzNBsQ.js`. Hovering/focusing the card spreads `Claude` & `ChatGPT` left (`-2x` and `-1x` `--spread`) and `Cursor` & `VS Code` right (`+1x` and `+2x` `--spread`) around the Causal mark:

```jsx
<a
  href="/mcp"
  data-reveal="1"
  className="group mx-auto flex aspect-square w-full max-w-[440px] items-center justify-center rounded-md bg-surface lg:aspect-auto lg:h-[calc((100cqw_-_2*var(--gallery-gap))/3)] lg:max-w-none [--mark:2.25rem] [--spread:0.5rem] sm:[--mark:3rem]"
>
  <span className="flex items-center gap-5 text-ink sm:gap-10">
    {/* Left icons: outer translates -2 * --spread, inner translates -1 * --spread */}
    <ClaudeMark className="h-(--mark) w-auto transition-ui duration-cta ease-emerge group-hover:-translate-x-[calc(var(--spread)*2)]" />
    <ChatGPTMark className="h-(--mark) w-auto transition-ui duration-cta ease-emerge group-hover:-translate-x-(--spread)" />
    <CausalMark className="h-[calc(var(--mark)*1.15)] w-auto" />
    {/* Right icons: inner translates +1 * --spread, outer translates +2 * --spread */}
    <CursorMark className="h-(--mark) w-auto transition-ui duration-cta ease-emerge group-hover:translate-x-(--spread)" />
    <VSCodeMark className="h-(--mark) w-auto transition-ui duration-cta ease-emerge group-hover:translate-x-[calc(var(--spread)*2)]" />
  </span>
</a>
```

### 6.4 Reviews Masonry & FAQ Accordion

Extracted from `Reviews-esjptchT.js`:
- **Reviews:** Uses CSS multi-column masonry (`columns-1 sm:columns-(--reviews-sm) lg:columns-(--reviews-lg)`) with `break-inside-avoid` cards.
- **FAQ Accordion:** Uses CSS Grid row interpolation (`grid-rows-[0fr] opacity-0 ease-contract` → `grid-rows-[1fr] opacity-100`) paired with `inert={!open}` and a `+` SVG that rotates `45deg` (`transition-disclosure`).

### 6.5 Giant Cropped Footer Wordmark

Extracted from `Footer-BCcEDLg4.js`:

```jsx
<div
  aria-hidden="true"
  className="mt-section -mb-6 overflow-hidden text-surface select-none sm:-mb-8"
  style={{ fontSize: "calc(100cqw / 3.07)", height: "0.625em" }}
>
  <span className="block font-normal leading-none" style={{ marginTop: "-0.148em" }}>
    causal
  </span>
</div>
```

---

## 7. Carousels, Marquee & Drag Physics

### 7.1 Exponential Momentum Drag-Scroll

Extracted from `useDragScroll-D5xORt1q.js`:

```js
const DRAG_THRESHOLD_PX = 5;
const DECAY_TAU_S = 0.32;
const MIN_VELOCITY = 20;
const VELOCITY_BLEND = 0.4;
const STALE_RELEASE_MS = 90;
const MAX_DT_S = 0.05;

function attachDragScroll(container, { axis = "x", reducedMotion = false } = {}) {
  const state = {
    active: false, pointerId: null, startPos: 0, startScroll: 0,
    lastPos: 0, lastMoveTime: 0, velocity: 0, moved: false, suppressClick: false,
  };
  let rafId = 0;

  const getPos = (e) => (axis === "x" ? e.clientX : e.clientY);
  const getScroll = () => (axis === "x" ? container.scrollLeft : container.scrollTop);
  const setScroll = (val) => {
    if (axis === "x") container.scrollLeft = val;
    else container.scrollTop = val;
  };

  const stopMomentum = () => {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  };

  const startMomentum = () => {
    let lastTime = performance.now();
    const tick = (now) => {
      const dt = Math.min((now - lastTime) / 1000, MAX_DT_S);
      lastTime = now;
      const prev = getScroll();
      setScroll(prev + state.velocity * dt);
      state.velocity *= Math.exp(-dt / DECAY_TAU_S);
      const stalled = getScroll() === prev && Math.abs(state.velocity) > 0;
      if (Math.abs(state.velocity) < MIN_VELOCITY || stalled) {
        state.velocity = 0;
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  };

  const onPointerDown = (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    stopMomentum();
    state.active = true;
    state.pointerId = e.pointerId;
    state.startPos = getPos(e);
    state.lastPos = getPos(e);
    state.startScroll = getScroll();
    state.lastMoveTime = e.timeStamp;
    state.velocity = 0;
    state.moved = false;
    state.suppressClick = false;
  };

  const onPointerMove = (e) => {
    if (!state.active || e.pointerId !== state.pointerId) return;
    const deltaTotal = getPos(e) - state.startPos;
    if (Math.abs(deltaTotal) > DRAG_THRESHOLD_PX && !state.moved) {
      state.moved = true;
      container.dataset.grabbing = "";
    }
    const deltaStep = getPos(e) - state.lastPos;
    const dt = Math.max((e.timeStamp - state.lastMoveTime) / 1000, 1 / 240);
    state.lastPos = getPos(e);
    state.lastMoveTime = e.timeStamp;
    setScroll(state.startScroll - deltaTotal);
    state.velocity = state.velocity * (1 - VELOCITY_BLEND) + (-deltaStep / dt) * VELOCITY_BLEND;
  };

  const onPointerUp = (e) => {
    if (!state.active || e.pointerId !== state.pointerId) return;
    state.active = false;
    state.pointerId = null;
    delete container.dataset.grabbing;
    if (e.type === "pointercancel" || !state.moved) {
      state.velocity = 0;
      return;
    }
    state.suppressClick = true;
    if (e.timeStamp - state.lastMoveTime > STALE_RELEASE_MS) state.velocity = 0;
    if (!reducedMotion && state.velocity !== 0) startMomentum();
  };

  // Register pointerdown, pointermove, pointerup, pointercancel, dragstart (preventDefault), click (capture suppress)
}
```

### 7.2 Horizontal Snap Rail & 6s Auto-Advance

Extracted from `home-D0NzNBsQ.js` (`Bt`):
- **Rail Grid Formula:**
  ```css
  --rail-edge: max(1.5rem, calc((100% - var(--container-content)) / 2));
  --rail-view: calc(100% - var(--rail-edge));
  --rail-column: min(100% - 3rem, var(--container-content));
  --rail-tile-2: min(calc((var(--rail-view) - 2 * var(--spacing-box-gap)) / 2.25), calc((var(--rail-column) - var(--spacing-box-gap)) / 2));
  --rail-tile-3: min(calc((var(--rail-view) - 3 * var(--spacing-box-gap)) / 3.25), calc((var(--rail-column) - 2 * var(--spacing-box-gap)) / 3));
  --rail-tail: calc(var(--rail-view) - var(--rail-tile));
  ```
- **Autoplay Timer:** Advances every `6000ms` when playing, visible (`intersectionRatio >= 0.5`), not hovered, and not focused; drives `[transform:scaleX(var(--progress,1))]` on the active pagination pill.

### 7.3 Infinite 3× Template Marquee

Extracted from `home-D0NzNBsQ.js` (`Kt`):

```js
const SETS = 3;
const PACE_S_PER_TILE = 8;
const VELOCITY_TAU = 0.45;
const DRAG_BLEND = 0.4;
const FOCUS_PAD = 24;

// Inside rAF loop:
// targetSpeed = (hovered || focusWithin || reducedMotion) ? 0 : setWidth / (itemCount * PACE_S_PER_TILE)
// speed += (targetSpeed - speed) * (1 - Math.exp(-dt / VELOCITY_TAU))
// offset = ((offset + speed * dt) % setWidth + setWidth) % setWidth
// track.style.transform = `translate3d(${-(setWidth + offset)}px, 0, 0)`
```

---

## 8. Interactive Canvas Dot-Field CTA

Extracted from `CallToAction-DTDIjmdC.js`. Draws an `18px` grid of dots (`r = 1.5px`) and pluses (`arm = 2.1px`), stamps the Causal mark via `Path2D.isPointInPath`, spawns autonomous glowing blooms avoiding `[data-dot-field-clear]`, and reacts to pointer hover:

```js
const GRID_STEP = 18;
const DOT_RADIUS = 1.5;
const PLUS_PROBABILITY = 0.5;
const PLUS_ARM = DOT_RADIUS * 1.4;
const PLUS_STROKE = DOT_RADIUS * 0.6;
const MARK_DOT_R = 2.4;
const MARK_PLUS_ARM = 2.4;
const MARK_PLUS_STROKE = 2.4 * 0.9;
const IDLE_ALPHA = 0.06;

const GLOW_RADIUS_POINTER = 60;
const GLOW_TIMEOUT_MS = 500;
const AUTO_SPAWN_MAX = 8;
const AUTO_SPAWN_MIN_R = 50;
const AUTO_SPAWN_MAX_R = 85;
const AUTO_SPAWN_MIN_S = 0.6;
const AUTO_SPAWN_MAX_S = 1.4;

function hash2D(x, y) {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

// Initialization per resize:
// 1. Build grid of cells: baseIsPlus = hash2D(j, i) < 0.5, accent = hash2D(i, j) > 0.78
// 2. Measure [data-dot-field-mark] bounding box and test each cell against the 7 circles + 6 metaball Path2Ds:
//    if inside path -> cell.mark = true (always rendered at alpha = 1)
// 3. Measure [data-dot-field-clear] bounding boxes (shrunk to 60% center) to block auto-bloom spawns over CTA button
//
// Per-frame update (dt capped to 0.05s):
// - Spawn random ambient blooms if pointer inactive and blooms.length < 8
// - Mark cells inside active blooms (inGlow = 1, fed = 1 if bloom moved/ambient)
// - Propagate `lit` across 8-neighbors at rate 10 * dt
// - Extinguish `lit` cells after 500ms if at glow boundary
// - Flip morphTarget (0 <-> 1) randomly & propagate flips to neighbors
// - Advance `cell.morph` toward `cell.morphTarget` at speed 1.8 + 5 * cell.lit
// - Render idle dots in 1 path, idle pluses in 1 path, mark dots/pluses at alpha 1, and active cells individually
```

---

## 9. Feature & Productivity Micro-Animations

All embedded feature/productivity squares live in `animations-D3NEpB3X.js`.

### 9.1 Shared Stage & Visibility-Aware `rAF` Loop

Every square runs inside a virtual `640×640` (or `960×640`) `.anim-scope` coordinate space scaled responsively via `ResizeObserver`, and pauses automatically when scrolled out of view (`IntersectionObserver`) or when `document.visibilityState === "hidden"`:

```js
function useLoopFrame(computeFrame, { loopMs, stillMs, playing = true, fromStart = false }) {
  const ref = useRef(null);
  const reducedMotion = useReducedMotion();
  const [frame, setFrame] = useState(() => (fromStart ? computeFrame(0, 0) : computeFrame(stillMs, stillMs / 1000)));

  useEffect(() => {
    if (reducedMotion || !playing) {
      setFrame(fromStart ? computeFrame(0, 0) : computeFrame(stillMs, stillMs / 1000));
      return;
    }

    let raf = 0;
    let elapsed = fromStart ? 0 : stillMs;
    let last = 0;
    let running = false;
    let visible = true;

    const tick = (now) => {
      const dt = Math.min(Math.max(now - last, 0), 100);
      last = now;
      elapsed += dt;
      setFrame(computeFrame(elapsed % loopMs, elapsed / 1000));
      raf = requestAnimationFrame(tick);
    };

    const start = () => { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(tick); } };
    const stop  = () => { if (running) { running = false; cancelAnimationFrame(raf); } };

    const observer = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
      if (visible && document.visibilityState !== "hidden") start();
      else stop();
    });
    if (ref.current) observer.observe(ref.current);

    const onVis = () => (document.visibilityState === "hidden" ? stop() : visible && start());
    document.addEventListener("visibilitychange", onVis);

    return () => {
      stop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [reducedMotion, playing, fromStart, loopMs, stillMs]);

  return { ref, frame };
}
```

### 9.2 OKLab Perceptual Color Interpolation

Used in both the **Colours** swatch cycler (`Bamboo #DA6304` → `Gray Chateau #A2AAB3` → `Bean #3D0C02` → `Hampton #E5D8AF`) and the **Widgets** morpher (`Habits` → `Skills` → `Priorities`):

```js
function hexToOklab(hex) {
  const toLinear = (c) => {
    c /= 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const r = toLinear(parseInt(hex.slice(1, 3), 16));
  const g = toLinear(parseInt(hex.slice(3, 5), 16));
  const b = toLinear(parseInt(hex.slice(5, 7), 16));

  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  return [
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  ];
}

function oklabToCss(lab) {
  const l = (lab[0] + 0.3963377774 * lab[1] + 0.2158037573 * lab[2]) ** 3;
  const m = (lab[0] - 0.1055613458 * lab[1] - 0.0638541728 * lab[2]) ** 3;
  const s = (lab[0] - 0.0894841775 * lab[1] - 1.2914855480 * lab[2]) ** 3;

  const toByte = (v) => {
    v = Math.max(0, Math.min(1, v));
    return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
  };
  return `rgb(${toByte(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s)}, ` +
             `${toByte(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s)}, ` +
             `${toByte(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)})`;
}
```

### 9.3 AI Agent 3D Superellipse & Spring Engine

Extracted from `animations-D3NEpB3X.js`. The Causal AI assistant mascot uses a 2nd-order damped spring solver (`stiffness k`, `damping c`, sub-stepped at `120Hz`) driving 20 body channels and 9 tile channels:

```js
const SPRING_PRESETS = {
  soft:   [120, 20],
  cell:   [200, 18],
  bouncy: [300, 15],
  snappy: [520, 34],
  gaze:   [640, 42],
  turn:   [150, 19],
  shake:  [700, 26],
  travel: [180, 26],
};

class Spring {
  constructor(initial, [k, c] = SPRING_PRESETS.soft) {
    this.v = initial;
    this.t = initial;
    this.vel = 0;
    this.k = k;
    this.c = c;
  }
  to(target, preset) {
    this.t = target;
    if (preset) [this.k, this.c] = preset;
    return this;
  }
  snap(val) {
    this.v = this.t = val;
    this.vel = 0;
    return this;
  }
  kick(impulse) {
    this.vel += impulse;
  }
  step(dt) {
    const substeps = Math.max(1, Math.ceil(dt * 120));
    const h = dt / substeps;
    for (let i = 0; i < substeps; i++) {
      this.vel += (-this.k * (this.v - this.t) - this.c * this.vel) * h;
      this.v += this.vel * h;
    }
  }
}
```

### 9.4 Scripted Feature Card Animations Overview

| Component | Loop | Key Animation Mechanics |
| --- | --- | --- |
| **Text editor** (`fe`) | `6000ms` | Gradient text selection sweep (`background-size: (sel*100)% 100%`), frosted formatting popover (`clipPath: inset(...)`), bold hover/active toggle (`fontWeight: 350 -> 550`). |
| **Images** (`Se`) | `5200ms` | Caption glass pill (`24px` → `360px` square), `backdrop-filter: blur(20px)`, `clipPath` reveal, and per-word `blur(2px) -> 0` opacity wave. |
| **Links** (`je`) | `5600ms` | Placeholder → typed URL `clipPath` wipe → title rise → banner image height `0 -> 158px` with `scale(1.08 -> 1)` → metadata description slide-down. |
| **Colours** (`We`) | `6000ms` | `1500ms` per swatch, OKLab background interpolation, subtle `-2.5%` breathing scale dip (`Math.sin(Math.PI * a)`), staggered hex/name vertical swap. |
| **Voice memos** (`rt`) | `6000ms` | Deterministic procedural waveform scrolling past `#2988c1` playhead (`0.04 px/ms`), linear-gradient shimmer (`"Transcribing audio"`), `clipPath` transcript expansion. |
| **Drawing tools** (`Dt`) | `6000ms` | Variable-width tapered ink paths (`ut`), two-stroke multiply highlighter (`#fcdf23` at `0.5` opacity), and SVG `<mask>` eraser stroke while 3 rotated tool SVGs lift and arc between slots. |
| **Widgets** (`li`) | `9000ms` | Morphs card bounds (`340×200` → `420×420` → `400×420`), OKLab surface color, and transforms 28 Habits dots → 6 Skills radar points → 4 Priorities matrix pills along curved arcs (`ni`). |
| **Hero Walkthrough** (`Ws`) | `10930ms` | Curved Bezier pointer drag with velocity-based `perspective(500px) rotateX/Y` tilt, `#2988c1` drop-line + `grid-template-rows` expansion, `20ms/word` AI streaming, HSV color picker popup, and animated checklist re-ordering. |
