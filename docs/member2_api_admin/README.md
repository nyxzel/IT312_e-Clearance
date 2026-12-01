# Member 2: API Developer & Admin Control Center

**Assigned Requirements:** R5 (Registrar API Client), R6 (Nager.Date Holiday API), R7 (Hub REST API Spec)

## Owned Frontend Module
* `src/views/AdminDashboardView.vue` (`/admin`)

## `hubApi` Methods to Wire
* `hubApi.syncRegistrar()` — Button to pull 40 students from Mock Registrar API
* `hubApi.uploadDropFolder(dataFile, manifestFile)` — Upload `.csv`/`.xml` + `.manifest.json` (shows import counts or tamper/replay alert)
* `hubApi.getRejectLogs(source)` — Table of rejected dirty rows from XML/CSV imports
* `hubApi.getAuditLogs(action)` — Immutable audit log table (who, what, when)
* `hubApi.getReportJson(maskId)` & `hubApi.downloadReportFile(format, maskId)` — Download `CSV`, `JSON`, `XML` Registrar reports
* `hubApi.getDeadline(days)` — View computed clearance deadline & PH holidays

## What Belongs in This Folder
* Hub REST API Specification Table (Appendix E)
* Request/response payload notes & Swagger/Postman screenshots
* User guide screenshots for Admin Dashboard tasks (Appendix H)
