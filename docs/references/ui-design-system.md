# DNSC e-Clearance Portal — UI & Design System Guide

Shared visual, typography, color, layout, and component guidelines for all team members (**Member 1–4**) so public pages (`/`, `/login`, `/verify`) and role portals (`/admin`, `/staff`, `/student`) look like one cohesive product.

---

## 1. Typography

- **Primary Font:** `"Manrope"` (`400`, `500`, `600`, `700`, `800`), loaded in [`index.html`](../../index.html) and set globally via `--landing-font` in [`src/style.css`](../../src/style.css).
- **Monospace / Numeric Data:** Use `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` with `font-variant-numeric: tabular-nums` for Student IDs (`2023-59928`), currency (`Php 150.00`), dates, and counts.
- **Heading Scale & Tracking:**
  - Page titles (`h1`): `26px`, `font-weight: 600`, `letter-spacing: -0.04em`
  - Card / section headings (`h2`): `15px–18px`, `font-weight: 650`, `letter-spacing: -0.02em`
  - Table column headers (`th`): `10.5px`, `font-weight: 700`, uppercase, `letter-spacing: 0.06em`
  - Body / inputs: `13px–13.5px`

---

## 2. Color Tokens ([`src/style.css`](../../src/style.css))

Always reference CSS variables instead of hardcoded colors so Light and Dark modes work automatically.

### Brand & Accent (Exact Landing Sage-Green Palette)

| Token | Light Mode | Dark Mode (`.dark`) | Usage |
| --- | --- | --- | --- |
| `--landing-green` | `#77937c` | `#77937c` | Charts, spotlight glow, progress accents |
| `--accent-primary` | `#526a57` | `#77937c` | Active nav icons, progress bar fills, focus borders |
| `--accent-tint` | `#edf2ed` | `rgba(119, 147, 124, 0.16)` | Cleared/success pill backgrounds, deadline highlight card, subtle active tints |
| `--accent-ink` | `#3c5040` | `#b2cbb6` | Text/icons on `--accent-tint` |
| `--accent-border` | `#d5e0d6` | `rgba(119, 147, 124, 0.34)` | Hairline borders for active/tinted cards |

### Surfaces, Ink & Semantic States

| Token | Light Mode | Dark Mode (`.dark`) | Usage |
| --- | --- | --- | --- |
| `--adm-shell` | `#f6f6f5` | `#09090b` | Outer sidebar / `SidebarInset` frame |
| `--adm-surface` | `#ffffff` | `#121215` | Elevated inset workspace, cards, tables, drawers |
| `--adm-surface-muted` | `#f9f9f9` | `#18181b` | Tab bars, spec boxes, subtle surface blocks |
| `--adm-surface-hover` | `#f3f5f3` | `#1e2022` | Table row & nav hover states |
| `--adm-border` | `#e8e8e7` | `#26262a` | Card, input, and header borders |
| `--adm-ink` | `#1a1a1a` | `#f0f0f2` | Primary text |
| `--adm-muted` | `#757575` | `#93939b` | Secondary descriptions, labels, timestamps |
| `--adm-btn-bg` / `--adm-btn-ink` | `#1a1a1a` / `#fff` | `#f4f4f5` / `#111113` | Primary CTA buttons & brand badge |

### Status Pills ([`ClearanceStatusPill.vue`](../../src/components/admin/ClearanceStatusPill.vue))

- **Cleared / Completed / Enrolled:** `--accent-tint` + `--accent-ink`
- **In progress / LOA:** `--adm-pill-prog-bg` (`#fcf7ee`) + `--adm-pill-prog-ink` (`#95570a`)
- **On hold (`has_issue`) / Rejected:** `--adm-pill-warn-bg` (`#fef2f2`) + `--adm-pill-warn-ink` (`#991b1b`)
- **Pending:** `--adm-pill-pend-bg` (`#f2f2f2`) + `--adm-pill-pend-ink` (`#666666`)

---

## 3. Layout & Brand Rules

1. **Public Pages (`src/views/public/`):**
   - Use `--landing-canvas` (`#f9f9f9`) background, clean `#ffffff` cards (`1px solid #e6e6e6`, `border-radius: 11px–12px`), and [`ClearanceMark.vue`](../../src/components/ClearanceMark.vue) inside a `28px–34px` `#1a1a1a` rounded badge (`border-radius: 8px–9px`).
   - Avoid decorative marketing eyebrows (`• PORTAL`) or heavy drop shadows on auth/verification forms.
2. **Role Dashboards (`dashboard-01` `SidebarInset` Pattern):**
   - Outer shell uses `--adm-shell` with a collapsible sidebar (`242px` / `68px`, mobile drawer `<1024px`).
   - Main content sits inside a rounded `--adm-surface` card (`border-radius: 14px`, `1px solid var(--adm-border)`).
   - **Active sidebar item:** Elevated `--adm-surface` pill with subtle shadow + `1px solid var(--adm-border)` + `--accent-primary` active icon (no thick left border stripe).
   - **Brand badge in dark mode:** Uses `--adm-btn-bg` (`#f4f4f5`) with `core-fill="var(--adm-btn-bg)"` cutout.
3. **Cards, Tables & Drawers:**
   - Card radius: `11px–12px`; inputs/buttons: `7px–8px`; segmented tab tracks: `10px` outer / `7px` active pill.
   - Use **slide-over `Sheet` drawers** (`src/components/ui/Sheet.vue`) instead of centered modals when inspecting records so table context stays visible.
   - Wrap wide tables in `overflow-x: auto` inside a `min-width: 0` grid/flex parent so mobile viewports (`360px+`) never overflow horizontally.

---

## 4. Reusable Components & Motion

- **Available Primitives:**
  - [`src/components/ClearanceMark.vue`](../../src/components/ClearanceMark.vue) — 5-petal DNSC e-Clearance logo mark
  - [`src/components/ui/Sheet.vue`](../../src/components/ui/Sheet.vue) — Accessible right slide-over drawer (`reka-ui`)
  - [`src/components/ui/Tooltip.vue`](../../src/components/ui/Tooltip.vue) — Hover tooltips (`reka-ui`)
  - [`src/components/ui/FileDropzone.vue`](../../src/components/ui/FileDropzone.vue) — Drag-and-drop file upload field
  - [`src/components/admin/ClearanceStatusPill.vue`](../../src/components/admin/ClearanceStatusPill.vue) — Unified semantic status pill
  - [`src/components/admin/AdminPagination.vue`](../../src/components/admin/AdminPagination.vue) — Rows-per-page + numbered pagination bar
- **Icons:** Import exclusively from `lucide-vue-next` (do not mix icon libraries).
- **Motion:** Use `.admin-stagger` with `--stagger: 0..N` (`cubic-bezier(0.22, 1, 0.36, 1)`), subtle `160ms` route transitions, and always respect `@media (prefers-reduced-motion: reduce)`.
