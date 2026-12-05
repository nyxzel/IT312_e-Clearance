# Member 2: API Developer & Admin Control Center

**Assigned Requirements:** R5 (Registrar API Client), R6 (Nager.Date Holiday API), R7 (Hub REST API Spec)

## Owned Frontend Modules
* [`src/layouts/AdminLayout.vue`](../../src/layouts/AdminLayout.vue) (`/admin` inset shell, sidebar, theme toggle, alerts popover)
* [`src/views/admin/AdminOverviewView.vue`](../../src/views/admin/AdminOverviewView.vue) (`/admin`)
* [`src/views/admin/AdminClearancesView.vue`](../../src/views/admin/AdminClearancesView.vue) (`/admin/clearances`)
* [`src/views/admin/AdminIntegrationsView.vue`](../../src/views/admin/AdminIntegrationsView.vue) (`/admin/integrations`)
* [`src/views/admin/AdminLogsView.vue`](../../src/views/admin/AdminLogsView.vue) (`/admin/logs`)
* [`src/views/admin/AdminReportsView.vue`](../../src/views/admin/AdminReportsView.vue) (`/admin/reports`)
* [`src/composables/useAdminSummary.js`](../../src/composables/useAdminSummary.js) & [`src/components/admin/`](../../src/components/admin/)

## `hubApi` Methods Wired
* `hubApi.syncRegistrar()` — Pull student masterlist from Mock Registrar API
* `hubApi.uploadDropFolder(dataFile, manifestFile)` — Upload `.csv`/`.xml` + `.manifest.json` (with SHA-256, HMAC, and nonce checks)
* `hubApi.getRejectLogs(source)` — Quarantined dirty rows from XML/CSV imports
* `hubApi.getAuditLogs(action)` — Immutable audit log table (who, what, when)
* `hubApi.getReportJson(maskId)` & `hubApi.downloadReportFile(format, maskId)` — Preview & download `CSV`, `JSON`, `XML` Registrar reports
* `hubApi.getDeadline(days)` — Computed clearance deadline & PH holidays (Nager.Date)
* `hubApi.getStudents()` & `hubApi.getHoldSummary()` & `hubApi.getStudentClearance(id)` — Read-only clearance inspection & analytics

## Documentation in This Folder
* [Admin Portal Architecture & Implementation](admin-portal-architecture.md) — Module relationships, routing, state flow, and `hubApi` mapping
* Hub REST API Specification Table (Appendix E)
* Request/response payload notes & Swagger/Postman screenshots
* User guide screenshots for Admin Dashboard tasks (Appendix H)
