# Member 3 Quality Assurance (QA) & Function Verification Checklist

Use this checklist to verify every function in [`src/views/staff/StaffDashboardView.vue`](../../src/views/staff/StaffDashboardView.vue) and confirm your **Member 3** requirements (**R1, R2, R9, R10**) work end-to-end. You can also reuse these cases directly for **Appendix G (Testing & QA)** in the final documentation.

> **Before starting:** Run `npm run dev`, open `http://localhost:5173/login`, and open Browser DevTools (`F12` → **Network** & **Console** tabs) so you can confirm zero uncaught JS errors and inspect live API responses.

---

## 1. Authentication, Role Guard & Office Scoping

| ID | Check / Function | Steps to Test | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| **QA-01** | Unauthenticated redirect (`router.beforeEach`) | Open `http://localhost:5173/staff` while logged out. | Redirects to `/login?redirect=/staff`. | [ ] |
| **QA-02** | Non-staff role guard (`roles: ['staff']`) | Log in as a `student` or `admin` account, then visit `/staff` manually. | Redirects back to that role's home route (`/student` or `/admin`). | [ ] |
| **QA-03** | Staff login & profile load (`auth.login`, `hubApi.getHubMe`) | Log in as `staff_library`. | Lands on `/staff`; sidebar, topbar badge, and header show `Library`. | [ ] |
| **QA-04** | Multi-office / single-office selector (`officeFilter`) | Check top-right controls when logged in with 1 office vs >1 assigned offices. | Office filter dropdown appears only if `assigned_offices.length > 1`. | [ ] |
| **QA-05** | Logout (`handleLogout`) | Click the sign-out icon button in the sidebar footer. | Clears tokens (`logout/`), redirects to `/login`, and blocks `/staff`. | [ ] |

---

## 2. Queue Loading, KPIs, Filtering, Search & Pagination

| ID | Check / Function | Steps to Test | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| **QA-06** | Initial data load (`refreshData` → `getStudents` + `getHoldSummary`) | Load `/staff` and check Network tab. | `GET hub/students/` and `GET hub/reports/hold-summary/` return `200 OK`; table and KPI cards populate. | [ ] |
| **QA-07** | Manual refresh (`refreshData`) | Click **Refresh** in the topbar. | Spinner animates briefly and updates student rows, KPI values, and HOLD count. | [ ] |
| **QA-08** | KPI cards & progress widget (`kpiCards`, `officeCompletionPercent`) | Compare KPI numbers (`Assigned Queue`, `Cleared by Office`, `Pending Sign-Off`, `Students on HOLD`) with table rows. | Counts match row statuses; clicking a KPI card jumps to that filtered tab/section. | [ ] |
| **QA-09** | Office status tabs (`All`, `Pending`, `On Hold`, `Cleared`) | Click each tab above the table. | Table shows only students matching your office's status for that tab; badge counts match. | [ ] |
| **QA-10** | Overall status dropdown (`overallStatusFilter`) | Change `Overall: All` to `Completed`, `In progress`, and `Pending`. | Filters rows by the student's overall clearance status across all 4 offices. | [ ] |
| **QA-11** | Sorting (`toggleSort`) | Click **Student** column header, **Status** header, or the **Sort** button. | Toggles ascending (`↑`) and descending (`↓`) order cleanly. | [ ] |
| **QA-12** | Debounced search (`searchQuery` → `applyBackendFilterCheck`) | Type a student ID, name, program, or hold remark into the search box. | Triggers `GET hub/students/...search=...` after ~350ms and narrows table rows accurately. | [ ] |
| **QA-13** | Pagination (`AdminPagination`) | Change `Rows per page` (`10`, `20`, `40`) and click Next/Previous/page numbers. | Slices rows cleanly and resets to page 1 when filters/search change. | [ ] |

---

## 3. Daily HOLD Summary (`hubApi.getHoldSummary` — R2)

| ID | Check / Function | Steps to Test | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| **QA-14** | Switch to Daily HOLD Summary (`activeSection = 'holds'`) | Click **Daily HOLD Summary** in the sidebar or **HOLD Summary (...)** pill in the header. | Displays the "Students Currently on HOLD" panel for your office. | [ ] |
| **QA-15** | Hold table details (`holdRows`) | Inspect students listed in the HOLD table. | Shows Student Name/ID, Program, Office, Hold Remarks, and formatted `Php` Amount Due. | [ ] |
| **QA-16** | Empty HOLD state | Test an office with 0 active holds. | Shows `"No students are currently on HOLD in <Office>."` without errors. | [ ] |
| **QA-17** | Quick actions from HOLD Summary | Click **Clear** or **Edit Hold** on a HOLD row. | Opens the slide-over drawer on the matching student and selected action mode. | [ ] |

---

## 4. Sign-Off (`clearItem`) & Place Hold (`placeHold`) Actions

| ID | Check / Function | Steps to Test | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| **QA-18** | Open inspection drawer (`openActionDrawer`) | Click any student row or the **Eye** button. | Right-hand `Sheet` opens showing overall completion %, **Your Office Action**, and **All Office Breakdown**. | [ ] |
| **QA-19** | Clear with default remarks (`submitClear` → `hubApi.clearItem`) | Select a `pending` or `has_issue` student → **Sign Off (Clear)** → clear the textarea or leave default → click **Confirm Sign-Off (CLEARED)**. | Sends `PATCH hub/clearance/{itemId}/clear/`, shows green confirmation banner, updates student status to `Cleared`, and decrements HOLD count if it was on hold. | [ ] |
| **QA-20** | Clear button guard on already-cleared row | Look at the row **Clear** button for a student already marked `Cleared`. | Row **Clear** button is disabled (`opacity: 0.45`). | [ ] |
| **QA-21** | Place Hold validation — empty remarks (`submitHold`) | Switch to **Place Hold**, leave remarks blank, and submit. | Blocks submission and shows inline error (no failed API call). | [ ] |
| **QA-22** | Place Hold validation — negative amount (`submitHold`) | Enter valid remarks and `-50` in Amount due, then submit. | Blocks submission and shows `"Amount due must be 0.00 or a positive number."`. | [ ] |
| **QA-23** | Place Hold with remarks + amount (`submitHold` → `hubApi.placeHold`) | Enter remarks (e.g., `"Unreturned reference book"`) and `150` → click **Place Hold (HOLD)**. | Sends `PATCH hub/clearance/{itemId}/hold/` with `amount_due: "150.00"`; updates status pill to `On hold`, displays `Due: Php 150.00`, and adds student to Daily HOLD Summary. | [ ] |
| **QA-24** | Manual Student Affairs entry (`staff_sa`) | Log in as `staff_sa` and place/clear a hold for org equipment or SA requirement. | Works end-to-end via Hub UI (`Student Affairs` item only) and updates student's overall clearance progress. | [ ] |
| **QA-25** | Double-submit protection (`submitting`) | Click **Confirm Sign-Off** or **Place Hold** while request is in flight. | Submit button disables and shows loading spinner until request finishes. | [ ] |

---

## 5. Cross-Account Scoping Verification (All 4 Staff Roles)

Test each account provided by your backend developer to confirm proper isolation:

| Account | Assigned Office | Table Scoped Correctly? | Can Clear / Hold Own Office? | Screenshot Captured (Appendix H)? |
| :--- | :--- | :--- | :--- | :--- |
| `staff_library` | Library | [ ] | [ ] | [ ] |
| `staff_accounting` | Accounting | [ ] | [ ] | [ ] |
| `staff_sa` | Student Affairs | [ ] | [ ] | [ ] |
| `staff_registrar` | Registrar | [ ] | [ ] | [ ] |

---

## 6. UI, Responsiveness, Theme & Error Handling

| ID | Check / Function | Steps to Test | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| **QA-26** | Light & Dark theme toggle (`toggleTheme`) | Click the Moon/Sun button in the topbar, then reload the page. | Switches cleanly between Light and Dark tokens (`template_light` / `template_dark`) and persists across reload. | [ ] |
| **QA-27** | Desktop sidebar collapse (`sidebarCollapsed`) | Click the `PanelLeft` button next to the brand on desktop (`>=1024px`). | Sidebar collapses to icon rail (`68px`) and expands smoothly. | [ ] |
| **QA-28** | Mobile drawer & table scroll (`360px–430px` viewport) | Open DevTools responsive mode (`390x844`), open/close menu, press `Esc`, scroll table. | Mobile sidebar drawer opens/closes (`Esc` or backdrop); page has no horizontal overflow outside `.table-scroll`. | [ ] |
| **QA-29** | `Verify QR Slip` link | Click **Verify QR Slip** in the sidebar. | Navigates to `/verify` cleanly. | [ ] |
| **QA-30** | API error display (`extractApiError`) | Test with invalid backend URL or offline network in DevTools. | Displays a clear red error banner instead of a blank screen or uncaught crash. | [ ] |
| **QA-31** | Production build (`npm run build`) | Run `npm run build` in terminal after any edit. | Completes with exit code `0` and zero build errors. | [ ] |

---

## 7. Member 3 Backend / Data Deliverables Verification (R1, R2, R9, R10)

Confirm these items with your backend teammate and store evidence in `docs/member3_data_staff/`:

* [ ] **R1 (Drop-Folder Automation):** Verified sample run log showing HMAC manifest check, XML/CSV import, and processed files moved to `archive/`.
* [ ] **R2 (Scheduled HOLD Summary):** Verified cron / Windows Task Scheduler configuration or daily HOLD summary output per office.
* [ ] **R9 (Data Mapping & Reject Log — Appendix F):** Mapping tables documented for `Registrar JSON`, `Library XML`, `Accounting CSV`, and `Student Affairs` + sample dirty-data reject logs.
* [ ] **R10 (Report Formats):** Confirmed Registrar clearance report export works in `CSV`, `JSON`, and `XML` (via `/admin/reports` or API).
