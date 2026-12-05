# Admin & Registrar Control Center — Architecture & Implementation

Documentation for the **DNSC e-Clearance Hub** Admin Portal (`proyd/admin-side`), implementing the `dashboard-01` `SidebarInset` layout in Vue 3 with Tailwind CSS v4, `reka-ui`, and `lucide-vue-next`.

---

## 1. Module & File Relationships

```text
src/router/index.js (/admin, meta: { requiresAuth: true, roles: ['admin'] })
  └── src/layouts/AdminLayout.vue
        ├── Uses: src/composables/useAdminSummary.js (shared reactive state)
        ├── Uses: src/components/ClearanceMark.vue (sidebar brand emblem)
        ├── Uses: reka-ui Popover (live RejectLog + AuditLog alerts bell)
        ├── Controls: Light / Dark theme (.dark on <html>, persisted in localStorage)
        └── Renders nested <RouterView />:
              ├── /admin               -> AdminOverviewView.vue
              │     ├── Uses: ClearanceAreaChart.vue (Offices / Programs / 7-Day Activity)
              │     ├── Uses: ClearanceStatusPill.vue
              │     └── Links to: /admin/clearances?status=..., ?hold=1, /admin/logs
              ├── /admin/clearances    -> AdminClearancesView.vue
              │     ├── Syncs bidirectionally with route.query (?status, ?office, ?hold=1)
              │     ├── Uses: Tooltip.vue (R·L·A·S office dot tooltips)
              │     ├── Uses: Sheet.vue (right slide-over inspection drawer)
              │     └── Uses: AdminPagination.vue & ClearanceStatusPill.vue
              ├── /admin/integrations  -> AdminIntegrationsView.vue
              │     ├── Uses: FileDropzone.vue (.csv/.xml + .manifest.json)
              │     ├── Triggers: useAdminSummary().refreshSummary() after sync/upload
              │     └── Displays: Recent Import Rejections -> links to /admin/logs
              ├── /admin/logs          -> AdminLogsView.vue
              │     └── Uses: useAdminSummary() (rejectLogs + auditLogs) & AdminPagination.vue
              └── /admin/reports       -> AdminReportsView.vue
                    └── Uses: hubApi.getReportJson(maskId) & downloadReportFile(fmt, maskId)
```

---

## 2. Routing & Access Control (`src/router/index.js`)

| Route | Component | Access / Guard |
| --- | --- | --- |
| `/admin` | `AdminOverviewView.vue` | `requiresAuth: true`, `roles: ['admin']` |
| `/admin/clearances` | `AdminClearancesView.vue` | `requiresAuth: true`, `roles: ['admin']` |
| `/admin/integrations` | `AdminIntegrationsView.vue` | `requiresAuth: true`, `roles: ['admin']` |
| `/admin/logs` | `AdminLogsView.vue` | `requiresAuth: true`, `roles: ['admin']` |
| `/admin/reports` | `AdminReportsView.vue` | `requiresAuth: true`, `roles: ['admin']` |

All routes render inside [`AdminLayout.vue`](../../src/layouts/AdminLayout.vue), which provides the collapsible desktop sidebar, mobile slide-over drawer, breadcrumb header, quick `Export` / `Sync & Import` actions, theme toggle, and alerts popover.

---

## 3. Shared State (`src/composables/useAdminSummary.js`)

`useAdminSummary()` maintains module-level reactive state so data stays synchronized across nested admin routes without redundant fetches:

- **Parallel Fetch (`refreshSummary()`):** Calls `hubApi.getStudents()`, `hubApi.getRejectLogs()`, `hubApi.getAuditLogs()`, and `hubApi.getDeadline(workingDays.value)` via `Promise.allSettled`.
- **Cross-View Synchronization:**
  - `workingDays` (`5`, `10`, `15`, `20`) persists across route switches and updates both [`AdminOverviewView.vue`](../../src/views/admin/AdminOverviewView.vue) and the sidebar `Clearance rate` / `Due <date>` widget in [`AdminLayout.vue`](../../src/layouts/AdminLayout.vue).
  - `AdminIntegrationsView.vue` and `AdminOverviewView.vue` invoke `refreshSummary()` after `syncRegistrar()` or `uploadDropFolder()` so sidebar badges, KPI cards, charts, and the alerts popover update immediately.

---

## 4. `hubApi` Endpoint Integration Map

| View / Composable | `hubApi` Method | Backend Endpoint | Purpose |
| --- | --- | --- | --- |
| `useAdminSummary` | `getStudents()` | `GET /api/v1/hub/students/` | Masterlist counts, clearance rate, chart & table data |
| `useAdminSummary` | `getDeadline(days)` | `GET /api/v1/hub/deadline/` | Target deadline & skipped PH holidays (Nager.Date) |
| `useAdminSummary` | `getRejectLogs()` | `GET /api/v1/hub/reports/reject-log/` | Alerts bell, sidebar badge, Recent Rejections, Logs view |
| `useAdminSummary` | `getAuditLogs()` | `GET /api/v1/hub/audit-logs/` | Alerts bell, Overview Recent Activity, Audit Trail tab |
| `AdminOverviewView` | `getHoldSummary()` | `GET /api/v1/hub/reports/hold-summary/` | Active office holds KPI count |
| `AdminOverviewView` / `AdminIntegrationsView` | `syncRegistrar()` | `POST /api/v1/hub/sync/registrar/` | Pull student masterlist from Mock Registrar API |
| `AdminClearancesView` | `getStudentClearance(id)` | `GET /api/v1/hub/students/<id>/clearance/` | Refresh live office sign-offs inside slide-over `Sheet` |
| `AdminIntegrationsView` | `uploadDropFolder(data, manifest)` | `POST /api/v1/hub/drop-folder/upload/` | Upload `.csv`/`.xml` + `.manifest.json` with HMAC/nonce verification |
| `AdminReportsView` | `getReportJson(maskId)` | `GET /api/v1/hub/reports/clearance/?format=json` | Live report preview with Student ID masking |
| `AdminReportsView` | `downloadReportFile(fmt, maskId)` | `GET /api/v1/hub/reports/clearance/?format=...` | Download `CSV`, `JSON`, or `XML` report blobs |

---

## 5. Clearance Status Semantics

Per backend [`hub_clearance_service.py`](../../../../xampp/htdocs/dnsc_clearance_hub_api/api/hub/services/hub_clearance_service.py):
- **`completed`**: All 4 office items (`Registrar`, `Library`, `Accounting`, `Student Affairs`) are `cleared`.
- **`in_progress`**: At least one office item has `has_issue` (an active hold).
- **`pending`**: Not all items are cleared, and **no** office has a hold.

KPI drill-downs on `AdminOverviewView.vue` map directly to `AdminClearancesView.vue` query parameters:
- `Total Students` → `/admin/clearances`
- `Fully Cleared` → `/admin/clearances?status=completed`
- `Pending Sign-Off` → `/admin/clearances?status=pending`
- `Active Holds` → `/admin/clearances?hold=1` (filters students with any `has_issue` item)

---

## 6. Styling & UI Primitives

- **Theme Tokens ([`src/style.css`](../../src/style.css)):** Uses the landing sage-green palette (`#77937c`, `#526a57`, `#edf2ed`) paired with `--adm-*` light and `.dark` semantic tokens, `Manrope` typography, and `.admin-stagger` CSS entrance animations (`prefers-reduced-motion` compliant).
- **UI Primitives (`src/components/ui/`):** Built on `reka-ui` (`Sheet.vue`, `Tooltip.vue`), `FileDropzone.vue`, and `cn()` in `src/lib/utils.js`.
