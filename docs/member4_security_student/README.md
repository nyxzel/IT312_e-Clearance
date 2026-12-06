# Member 4: Security Engineer & Student Clearance Portal

**Assigned Requirements:** R11 (Allow-list Validation), R12 (Auth & RBAC), R13 (Parameterized Queries & Secrets), R14 (Signed Manifests), R15 (Signed QR Slip), R16 (ID Masking & Audit Log), R17 (Security Tests)

## Owned Frontend Module
* `src/views/StudentDashboardView.vue` (`/student`)

## `hubApi` Methods & Packages to Wire
* `hubApi.getDeadline()` — Clearance deadline countdown banner (skipping weekends & PH holidays)
* `hubApi.getStudentClearance(auth.studentId)` — Per-office status checklist (`CLEARED` vs `HOLD` with remarks & amount due) and overall clearance status
* `hubApi.getStudentSlip(auth.studentId)` — Fetch `signed_token` and build verification URL `${window.location.origin}/verify/${signed_token}`
* `qrcode` npm package (`QRCode.toDataURL(...)`) — Render scannable QR code on the Student Clearance Slip + copyable token fallback

## What Belongs in This Folder
* Security test evidence (RBAC 401/403, tampered manifest 400, replay attack 400, unsigned slip 400, SQLi test results) (Appendix G)
* Security architecture notes (HMAC manifests, signed slip verification, ID masking)
* User guide screenshots for Student Dashboard & QR Slip (Appendix H)
