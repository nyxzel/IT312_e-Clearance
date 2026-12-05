# Member 3 Implementation & Debugging Guide

> **Role:** Data Integration Engineer & Office Staff Dashboard (`docs/member3_data_staff`)  
> **Assigned Requirements:** **R1** (Drop-Folder Automation), **R2** (Daily HOLD Summary), **R9** (Data Mapping & Reject Log), **R10** (Report Formats)  
> **Design References:** [ui-design-system.md](../references/ui-design-system.md) · [template_light.png](../references/template_light.png) · [template_dark.png](../references/template_dark.png)

---

## 1. Current Codebase Findings (Branch `Itan`)

1. **Owned Route & View:**
   * Route `/staff` in [`src/router/index.js`](../../src/router/index.js) (`meta: { requiresAuth: true, roles: ['staff'] }`) renders [`src/views/staff/StaffDashboardView.vue`](../../src/views/staff/StaffDashboardView.vue).
   * `StaffDashboardView.vue` is currently a **24-line starter shell** using the older `AppShell.vue`.
2. **Auth & API Plumbing Already Ready:**
   * [`src/stores/auth.js`](../../src/stores/auth.js) provides `auth.user`, `auth.fullName`, `auth.hubRole`, and `auth.assignedOffices` (`user.assigned_offices`).
   * [`src/services/api.js`](../../src/services/api.js) handles Bearer JWT attachment, automatic token refresh on `401`, Render cold-start timeout (`75000ms`), envelope unwrapping (`unwrapEnvelope`), and error parsing (`extractApiError`).
   * [`src/services/hubApi.js`](../../src/services/hubApi.js) already implements all 4 staff methods:
     * `hubApi.getStudents({ status, office, office_status, search })` → `GET hub/students/`
     * `hubApi.getHoldSummary()` → `GET hub/reports/hold-summary/`
     * `hubApi.placeHold(itemId, remarks, amountDue = '0.00')` → `PATCH hub/clearance/${itemId}/hold/`
     * `hubApi.clearItem(itemId, remarks = 'Signed off by office staff.')` → `PATCH hub/clearance/${itemId}/clear/`
3. **Design System & Reusable Components Available:**
   * Follow [`docs/references/ui-design-system.md`](../references/ui-design-system.md) and match [`template_light.png`](../references/template_light.png) / [`template_dark.png`](../references/template_dark.png):
     * **Shell Pattern:** `dashboard-01` `SidebarInset` frame (`--adm-shell` outer frame + rounded `--adm-surface` main workspace), collapsible sidebar, theme toggle (`.dark` class on `<html>` persisted in `localStorage`), and [`ClearanceMark.vue`](../../src/components/ClearanceMark.vue).
     * **Tokens:** Use `--adm-*` and `--accent-*` variables from [`src/style.css`](../../src/style.css) (never hardcode colors so light/dark mode works automatically), plus `Manrope` typography and `tabular-nums` monospace for student IDs, balances (`Php ...`), and dates.
     * **Reusable Primitives:** [`Sheet.vue`](../../src/components/ui/Sheet.vue) (right slide-over drawer for inspecting a student and signing off / placing hold), [`Tooltip.vue`](../../src/components/ui/Tooltip.vue), [`ClearanceStatusPill.vue`](../../src/components/admin/ClearanceStatusPill.vue), [`AdminPagination.vue`](../../src/components/admin/AdminPagination.vue), and icons exclusively from `lucide-vue-next`.
4. **Local Environment State:**
   * `node_modules/` is not installed yet (`npm install` required).
   * `.env.local` is not created yet (copy from `.env.example`).
   * Backend (DRF API, R1/R2 automation, R9 mappers, R10 exports) is already built separately by your backend developer.

---

## 2. Step-by-Step Guide to Start & Build

### Step 1 — Local Setup & Git Identity
1. **Install dependencies and configure env (local only, never commit `.env.local` or credentials):**
   ```powershell
   npm install
   Copy-Item .env.example .env.local
   ```
2. **Check `.env.local`:**
   * Live Render API (default): `VITE_API_BASE_URL=https://dnsc-clearance-hub-api.onrender.com/api/v1/`
   * Local Django API (if running backend locally): `VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1/`
3. **Verify Git author config** (required so commits count toward your Member 3 individual grade):
   ```powershell
   git config user.name
   git config user.email
   ```
4. **Run the dev server:**
   ```powershell
   npm run dev
   ```
   Open `http://localhost:5173/login` and sign in with one of the staff accounts provided by your backend developer (`staff_library`, `staff_accounting`, `staff_sa`, `staff_registrar`).

---

### Step 2 — Build the Office Staff Portal (`/staff`)

Upgrade [`src/views/staff/StaffDashboardView.vue`](../../src/views/staff/StaffDashboardView.vue) to match the `dashboard-01` `SidebarInset` design in [`docs/references/ui-design-system.md`](../references/ui-design-system.md) (just like [`AdminLayout.vue`](../../src/layouts/AdminLayout.vue) + [`AdminClearancesView.vue`](../../src/views/admin/AdminClearancesView.vue)):

1. **Shell & Office Context:**
   * Sidebar with [`ClearanceMark.vue`](../../src/components/ClearanceMark.vue), navigation (e.g., `Clearance Queue`, `Hold Summary`, `Verify QR Slip`), assigned office badge(s) (`auth.assignedOffices`), light/dark mode toggle (`.dark` on `<html>`), and logout button.
   * Keep the main content inside a rounded `--adm-surface` panel with responsive mobile drawer (`<1024px`).
2. **KPI & Daily "Students on HOLD" Summary (`hubApi.getHoldSummary()`):**
   * Top summary cards (matching `template_light.png` / `template_dark.png`): total students in queue, cleared in your office, pending sign-off, and active holds (`total_holds` / office-scoped hold list).
   * Quick "Students on HOLD" card/panel showing students currently flagged with `has_issue` so staff can review reasons and balances immediately.
3. **Filter & Search Toolbar (`hubApi.getStudents(...)`):**
   * Segmented status tabs (`All`, `Cleared`, `On Hold`, `Pending`) matching `.status-tabs` styling.
   * Search input (`student_name`, `student_id`, `program`) and office selector (shown/enabled when `auth.assignedOffices?.length > 1`, or auto-scoped to the staff member's assigned office).
4. **Student Clearance Table + Mobile Overflow Safety:**
   * Wrap the table in `overflow-x: auto` inside a `min-width: 0` container.
   * Display student avatar/initials, name, `student_id` (monospace), program & year, office item status via `ClearanceStatusPill.vue` (`cleared`, `has_issue`, `pending`), remarks, `amount_due` (`Php 0.00`), and quick actions (`Clear` / `Hold` / `Inspect`).
   * Add `AdminPagination.vue` for paging rows cleanly.
5. **Slide-Over `Sheet.vue` Action Drawer (`placeHold` & `clearItem`):**
   * Clicking a student row opens `Sheet.vue` on the right while keeping table context visible.
   * Inside the drawer, locate the clearance item matching the staff member's assigned office (`item.id` is the `itemId` parameter).
   * **Sign Off / Clear (`hubApi.clearItem(item.id, remarks)`):** Optional/default remarks (`"Signed off by office staff."`), loading spinner, disables submit while pending.
   * **Place Hold (`hubApi.placeHold(item.id, remarks, amountDue)`):** Requires non-empty `remarks` (and validates non-negative numeric `amount_due`, formatted e.g. `'150.00'`). Also serves Student Affairs manual holds/equipment entries.
   * After either mutation succeeds, re-fetch `hubApi.getStudents(...)` and `hubApi.getHoldSummary()`, update the drawer state, and show a clean success/error banner using `extractApiError`.

**Expected Response Fields (from existing Admin views):**
* `getStudents()` items: `id`, `student_id`, `student_name`, `program`, `year_level`, `student_status`, `status` (`completed` | `in_progress` | `pending` | `rejected`), `date_completed`, and `items[]` where each item has `id`, `office_name`, `sequence`, `status` (`cleared` | `has_issue` | `pending`), `remarks`, `amount_due`, `cleared_at`.
* `getHoldSummary()`: includes `total_holds` (inspect the live JSON payload in DevTools for any per-office/student breakdown fields).

---

### Step 3 — How to Debug Backend & API Issues

Because the backend is already built separately, use these checks whenever something looks wrong in `/staff`:

1. **Check Render Cold Start vs. Real Errors:**
   * Render free-tier instances sleep after inactivity. First request can take 30–60s (`src/services/api.js` waits up to `75000ms`).
   * You can verify the backend is awake by opening `<API_ORIGIN>/healthz` in the browser (e.g. `https://dnsc-clearance-hub-api.onrender.com/healthz`).
2. **Inspect Live API Payloads in Browser DevTools (`F12` → Network → Fetch/XHR):**
   * **Login (`POST /api/v1/login/` & `GET /api/v1/hub/me/`):** Verify `hub_role === "staff"` and `assigned_offices` is populated (e.g. `["Library"]`). If `assigned_offices` is empty or wrong, the account's office assignment must be fixed in the backend.
   * **Students (`GET /api/v1/hub/students/`):** Inspect the raw JSON `data` envelope. Check what exact string `office_name` uses (e.g., `"Library"`, `"Accounting"`, `"Student Affairs"`, `"Registrar"`) and confirm each `items[]` entry has a numeric/UUID `id` to pass as `itemId`.
   * **Hold Summary (`GET /api/v1/hub/reports/hold-summary/`):** Inspect the exact JSON structure returned by `data` so your HOLD summary list maps the right property names.
   * **Mutations (`PATCH /api/v1/hub/clearance/{itemId}/hold/` and `/clear/`):**
     * `400 Bad Request`: Usually missing/blank `remarks` on `placeHold` or invalid `amount_due` format (send string/decimal like `"150.00"` or `"0.00"`).
     * `403 Forbidden`: You are trying to modify an `itemId` belonging to a different office than `auth.assignedOffices`.
     * `401 Unauthorized`: Access token expired and refresh failed — sign out and sign back in.
     * **CORS error in Console:** Happens if your local origin (`http://localhost:5173`) isn't whitelisted on the backend, or if `VITE_API_BASE_URL` has a typo.
3. **Check Response Envelope Unwrapping:**
   * `hubApi` calls `unwrapEnvelope(res.data)` which returns `payload.data` whenever `{ status_code, message, data }` is returned. If an endpoint returns `{ count, results }` (paginated) or a plain object, check `console.log(res)` during development before rendering.
4. **Verify Production Build:**
   ```powershell
   npm run build
   ```

---

### Step 4 — Member 3 Documentation Deliverables (`docs/member3_data_staff/`)

Even though your backend teammate implemented the backend logic for **R1, R2, R9, R10**, your folder must still document them for the final compiled report and Week 18 Q&A:

1. **Request from your backend dev (if not yet shared):**
   * Exact field mapping & reject rules used in the backend adapters so your **Appendix F** tables (`Registrar JSON`, `Library XML`, `Accounting CSV`, `Student Affairs`) match the live code 1:1.
   * Sample automation run logs (**R1**), daily HOLD summary script/cron output (**R2**), and dirty-data reject logs (**R9**).
2. **Capture Appendix H Screenshots:**
   * Log in as `staff_library`, `staff_accounting`, `staff_sa`, and `staff_registrar` and save screenshots of the working `/staff` dashboard in `docs/member3_data_staff/`.
3. **Record Your Test Cases (Appendix G):**
   * Test office scoping (cannot modify another office), search/filter, clearing an item, placing a hold with remarks + `amount_due`, validation errors (empty remarks), and responsive mobile view.

---

## 3. Readiness Checklist

- [ ] `npm install` completed and `.env.local` created locally (never committed)
- [ ] `git config user.name` and `user.email` verified on branch `Itan`
- [ ] `src/views/staff/StaffDashboardView.vue` implemented with `--adm-*` design system (`SidebarInset`, `Sheet.vue`, `ClearanceStatusPill.vue`, `AdminPagination.vue`)
- [ ] Tested all 4 `hubApi` calls across `staff_library`, `staff_accounting`, `staff_sa`, `staff_registrar`
- [ ] `npm run build` passes with zero errors
- [ ] Appendix F mapping tables, R1/R2 run & reject logs, and 4 Appendix H screenshots saved in `docs/member3_data_staff/`
