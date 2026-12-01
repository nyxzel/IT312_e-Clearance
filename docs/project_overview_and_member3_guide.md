# IT312 Final Project Overview & Member 3 Action Plan

> **Sources reviewed:**
> - [IT312 Final Project DNSC e-Clearance Hub.pdf](IT312%20Final%20Project%20DNSC%20e-Clearance%20Hub.pdf)
> - [Project README.md](../README.md)
> - [Member 3 Role Guide](member3_data_staff/README.md)
> - Frontend codebase (`src/views/StaffDashboardView.vue`, `src/services/hubApi.js`, `src/stores/auth.js`, `src/router/index.js`)

---

## 1. Overall Project Goal (Track A: DNSC e-Clearance Hub)

The goal of the IT312 final project is to build a **working integration system** that replaces DNSC's end-of-semester paper clearance process with a single digital hub, covering all four IT312 modules (**M1 Scripting**, **M2 Emerging Tech**, **M3 APIs**, **M4 Data Mapping, Formats & Security**) and culminating in a **Week 18 live demo** and compiled documentation.

### Core Integration Problem & Architecture
Each office keeps its own existing system and format; the **e-Clearance Hub** adapts to them:

| Office / Source | Data Covered | Integration Mechanism | Format |
| :--- | :--- | :--- | :--- |
| **Registrar** | Official student masterlist (ID, name, program, year, email) | Read-only REST API (mock server with API-key auth & paging) | **JSON** |
| **Library** | Borrowers, unreturned books, unpaid fines | Nightly export dropped in a shared folder (`drop_folder/`) + HMAC manifest | **XML** |
| **Accounting / Cashier** | Tuition and fee balances | Daily spreadsheet dropped in a shared folder (`drop_folder/`) + HMAC manifest | **CSV** |
| **Student Affairs** *(groups only)* | Org memberships, unreturned equipment | Manual entry by staff inside the Hub web UI | **Hub web form** |
| **Nager.Date Public API** | Philippine public holidays (`2026/PH`) | External REST API for clearance deadline calculation | **JSON** |

### End-to-End Flow
1. **Pull Masterlist (M3):** Fetch official student records from the Registrar REST API (handling paging, timeouts, 4xx/5xx errors, and bad JSON).
2. **Automate & Validate Imports (M1 + M4):** An automation script processes `drop_folder/`, verifies HMAC-signed manifests (rejecting tampered/replayed files), parses Library XML and Accounting CSV into one common clearance schema, logs invalid records with reasons, writes timestamped run logs, and moves processed files to `archive/`.
3. **Compute Status & Deadlines (M3 + M4):** Compute each student's per-office status (`CLEARED` or `HOLD` with reason/amount) and overall clearance status, alongside a working-day deadline using Nager.Date PH holidays.
4. **Secure Hub REST API & Role-Based Clients (M2 + M3 + M4):** Expose an 8+ endpoint REST API protected by hashed passwords, tokens/sessions, allow-list validation, parameterized queries, audit logs, masked IDs in public reports, and signed QR clearance slip tokens.
5. **Clients (M2 + M3):**
   - **Student Portal (`/student`):** View deadline, office status checklist, and verifiable QR clearance slip.
   - **Office Staff Portal (`/staff`):** View office-scoped student clearance list, daily HOLD summary, and sign off (`CLEARED`) or place `HOLD`s.
   - **Admin / Registrar Portal (`/admin`):** Trigger Registrar sync, upload drop-folder files, inspect reject/audit logs, and export clearance reports (CSV, JSON, XML).
   - **Public Verification (`/verify/:token?`):** Verify signed QR clearance slips without logging in.

### Team Structure & Grading Highlights
- **4-Member Frontend Team Split (`README.md`):**
  - **Member 1 (Project Lead & Core/Verify):** Solution design, emerging tech, `api.js`, `auth.js`, `router`, `LoginView`, `VerifySlipView`, testing & rater coordination (R3, R4, R8, R17, R18).
  - **Member 2 (API Developer & Admin Portal):** Hub/external APIs & `AdminDashboardView` (R5, R6, R7, R10).
  - **Member 3 (Data Integration Engineer & Staff Portal):** Automation script, scheduled HOLD summary, mapping specs & adapters, report formats, & `StaffDashboardView` (R1, R2, R9, R10).
  - **Member 4 (Security Engineer & Student Portal):** Auth/RBAC, HMAC manifests, QR slip tokens, audit logs, security tests, & `StudentDashboardView` (R11–R17).
- **Rubric (100 pts):** Security (20), Hub API & Client (15), Data Mapping & Reject Log (15), Design & Emerging Tech (12), External APIs (10), Testing & Documentation (10), Presentation & Demo (10), Scripting & Automation (8).
- **Individual Grade:** 80% group score + 20% individual score (10 pts peer evaluation + 10 pts Q&A on your own role). **Having no Git commits in your role results in 0 for the individual score.**
- **Critical Deductions:** Missing Week 15/16 checkpoints (-5 pts each), real secrets/keys/tokens in Git history (-10 pts), missing raters out of 30 (-1 pt each up to -10), fabricated rater sheets/photos (0 for the whole project).

---

## 2. Current Workspace Findings

From reviewing this repository (`IT312_e-Clearance`):
- This repo is the **Vue 3 + Vite + Tailwind CSS + Pinia** frontend (`dnsc-clearance-hub-web`), configured to call a separate **Django REST Framework (DRF)** backend at `VITE_API_BASE_URL` (default: `https://dnsc-clearance-hub-api.onrender.com/api/v1/` or local `http://127.0.0.1:8000/api/v1/`).
- Core plumbing (`api.js`, `hubApi.js`, `auth.js`, `router/index.js`, `AppShell.vue`, `LoginView.vue`, `VerifySlipView.vue`) is already initialized.
- `src/views/StaffDashboardView.vue` is currently a **starter shell** waiting for Member 3 to implement the Office Staff Dashboard UI and wire the four `hubApi` methods.
- `node_modules/` is not installed yet (`npm install` will be needed before running/building).
- The team's Django REST Framework backend is already built separately.
- You are currently on Git branch `Itan` (with `docs/member1_lead_qr_verify/README.md`, `docs/member2_api_admin/README.md`, and `docs/member4_security_student/README.md` currently showing as unstaged deletions in `git status`).

---

## 3. Your Scope as Member 3 (`member3_data_staff`)

Your assigned responsibilities span **two main areas**:

### A. Frontend Implementation (`src/views/StaffDashboardView.vue`)
Build the Office Staff Sign-Off Dashboard (`/staff`) using only `hubApi` (no direct DB access):
1. **Student Clearance Table (`hubApi.getStudents({ status, office, office_status, search })`):**
   - Scoped to the logged-in staff member's `auth.assignedOffices` (e.g., Library, Accounting, Student Affairs, Registrar).
   - Support searching by student name/ID and filtering by overall status, office (when staff has multiple assigned offices), and office item status (`CLEARED`, `HOLD`, `PENDING`).
2. **Daily "Students on HOLD" Summary (`hubApi.getHoldSummary()`):**
   - Display summary cards/lists of students currently on HOLD per office (supporting R2 visibility in the staff UI).
3. **Clear / Sign-Off Action (`hubApi.clearItem(itemId, remarks)`):**
   - Modal or confirmation dialog allowing staff to sign off a student's office requirement as `CLEARED` with remarks.
4. **Place Hold Action (`hubApi.placeHold(itemId, remarks, amountDue)`):**
   - Modal requiring `remarks` (reason for the hold, e.g., unreturned book, unpaid balance, unreturned SA equipment) and optional `amount_due` (e.g., fines or tuition balance).
   - Also supports manual Student Affairs staff entries/holds directly through the Hub web form.

### B. Data Integration, Automation, & Documentation (`docs/member3_data_staff/`)
Depending on how your team splits backend vs. frontend repositories:
1. **R1 — Drop-Folder Automation Script:** Processes `drop_folder/`, verifies HMAC manifests, executes XML & CSV importers, writes timestamped run logs, and moves processed files to `archive/`.
2. **R2 — Scheduled Execution & Daily HOLD Summary:** Runs on a schedule (cron / Windows Task Scheduler) and generates a daily "students on HOLD" summary per office.
3. **R9 — Data Mapping Specification & Reject Log (Appendix F):** Document field-by-field mapping tables (`source field -> target common schema -> transformation/validation rule -> reject condition`) for:
   - `Registrar JSON`
   - `Library XML`
   - `Accounting CSV`
   - `Student Affairs` (manual Hub form)
   Plus dirty-data rejection notes and sample automation run logs (using starter kit test cases like bad names/IDs, unknown program, impossible dates, negative fines, duplicates, thousands separators, empty dates, unknown students, corrupted rows).
4. **R10 — Report Formats:** Ensure Registrar clearance report exports cover CSV, JSON, and XML formats.
5. **Appendix H — User Guide Screenshots:** Capture clean screenshots of the completed Office Staff Dashboard across the 4 office roles (`staff_library`, `staff_accounting`, `staff_sa`, `staff_registrar`).

---

## 4. Step-by-Step Plan for Member 3

### Step 1: Clarify Backend & Starter Kit Access
- Confirm whether the backend repo (DRF API, importers, automation script, and starter kit files) is maintained in a separate repository or already deployed at `https://dnsc-clearance-hub-api.onrender.com/api/v1/`, and whether you need to write/update the Python automation scripts (`R1`, `R2`, `R9`) or only document/verify them alongside building `StaffDashboardView.vue`.
- Obtain valid test credentials for the 4 staff accounts (`staff_library`, `staff_accounting`, `staff_sa`, `staff_registrar`) and verify the exact JSON response shapes returned by:
  - `GET /api/v1/hub/students/`
  - `GET /api/v1/hub/reports/hold-summary/`
  - `PATCH /api/v1/hub/clearance/{itemId}/hold/`
  - `PATCH /api/v1/hub/clearance/{itemId}/clear/`

### Step 2: Verify Git Setup & Branch Hygiene
- Configure your personal Git identity so commits count toward your individual grade:
  ```bash
  git config user.name "Your Full Name"
  git config user.email "your.id@dnsc.edu.ph"
  ```
- Keep your branch (`Itan`) synced with `main`, and ensure you don't accidentally commit unintended deletions of teammates' `docs/member*` folders.

### Step 3: Build `src/views/StaffDashboardView.vue`
- Design and implement:
  - **Header & Office Context:** Show the staff member's assigned office(s) (`auth.assignedOffices`) and quick refresh button.
  - **Daily HOLD Summary Section:** Fetch `hubApi.getHoldSummary()` and display counts + expandable/list view of students currently on HOLD for the staff member's office(s).
  - **Filter & Search Toolbar:** Search input + dropdowns for `status`, `office_status`, and `office` (if multiple), wired to `hubApi.getStudents(...)`.
  - **Clearance Table / Mobile Cards:** Display student ID, name, program/year, office item status badge (`CLEARED` / `HOLD` / `PENDING`), remarks, amount due, and action buttons (`Clear` / `Place Hold`).
  - **Place Hold & Clear Modals:** Validate required remarks on hold, numeric/decimal handling for `amount_due`, loading states, and clean error alerts using `extractApiError`. Refresh both the student table and HOLD summary after any mutation.
  - **Responsive Design:** Ensure it works smoothly on mobile screens too (since raters and demos test usability).

### Step 4: Test & Verify Against Live/Local Backend
- Run `npm run dev` and test login + all workflows for `staff_library`, `staff_accounting`, `staff_sa`, and `staff_registrar`.
- Verify role scoping (staff should only manage their assigned office) and error handling (empty remarks, invalid amount, network/401/403 responses).
- Run `npm run build` to confirm zero build errors.
- Record test cases for **Appendix G** (at least your share of the team's 20+ test cases).

### Step 5: Complete Member 3 Backend/Data Deliverables (R1, R2, R9, R10)
- If you are also responsible for the backend scripts/importers:
  - Implement/verify the drop-folder automation script (`R1`) with HMAC manifest verification, timestamped logging, and `archive/` move.
  - Configure cron / Windows Task Scheduler (`R2`) and verify the daily "students on HOLD" summary output.
  - Run against the Starter Kit's dirty-data XML/CSV files and tamper tests, saving the reject logs and run logs.
- Prepare **Appendix F** Data Mapping Specification tables (`Registrar JSON`, `Library XML`, `Accounting CSV`, `Student Affairs`) inside `docs/member3_data_staff/`.

### Step 6: Capture Screenshots, Commit, and Open PR
- Capture and save User Guide screenshots (`staff_library`, `staff_accounting`, `staff_sa`, `staff_registrar`) inside `docs/member3_data_staff/` for **Appendix H**.
- Commit your Vue code (`src/views/StaffDashboardView.vue`) and `docs/member3_data_staff/` documentation with your own Git author info, then open a PR to `main`.
- Participate in Week 16/17 demos, help collect your share of the **30 outside raters (R18)** with signed sheets and photos, and prepare to explain your role during the Week 18 Q&A.

---

## 5. Readiness Checklist (What You Need Before Building & Submitting)

### A. What to Request from Your Backend Developer Right Away
Since the Django REST backend is ready, ask your backend teammate for:
1. **Test Staff Credentials:** Username and password for all four staff accounts (`staff_library`, `staff_accounting`, `staff_sa`, `staff_registrar`).
2. **Sample JSON Responses (or API docs / Postman collection)** for the four endpoints wired in `src/services/hubApi.js`:
   - `GET /api/v1/hub/students/` (`status`, `office`, `office_status`, `search`) — confirm pagination (if any) and how each student's per-office clearance `itemId` is structured for `placeHold` and `clearItem`.
   - `GET /api/v1/hub/reports/hold-summary/` — exact shape of the daily HOLD summary counts and student list.
   - `PATCH /api/v1/hub/clearance/{itemId}/hold/` — expected validation/types for `remarks` and `amount_due`.
   - `PATCH /api/v1/hub/clearance/{itemId}/clear/` — expected `remarks` payload and response shape.
3. **Member 3 Backend Artifacts (R1, R2, R9, R10):** Confirm whether the backend already implements the Python automation script (`R1`), scheduled daily HOLD job (`R2`), XML/CSV mappers (`R9`), and CSV/JSON/XML export (`R10`), and request:
   - Exact **field mapping & reject rules** used in the XML/CSV/Registrar adapters (so your **Appendix F** tables match the live implementation).
   - Sample **automation run logs** and **reject logs** from running the Starter Kit dirty files (`library_export_2026-11-20.xml`, `accounting_balances_2026-11-20.csv`, and `tamper_tests/`).
   - Confirmation on how **R2** (cron or Windows Task Scheduler) is configured/demonstrated.

### B. Local Setup & Git Readiness
- **Install dependencies:** Run `npm install` before starting Vite (`npm run dev` / `npm run build`).
- **Create `.env` locally (never commit it):** Copy `.env.example` to `.env`.
  - Use `https://dnsc-clearance-hub-api.onrender.com/api/v1/` for the live backend (`src/services/api.js` already uses a 45s timeout for Render free-tier cold starts), or `http://127.0.0.1:8000/api/v1/` if running Django locally.
  - Never commit real passwords, API keys, or tokens anywhere in Git history (-10 pts deduction).
- **Set your Git author identity:** Run `git config user.name` and `git config user.email` before committing on `Itan` (a member with no commits in their role gets 0/20 for the individual score).
- **Restore deleted teammate docs before opening a PR:** Restore `docs/member1_lead_qr_verify/README.md`, `docs/member2_api_admin/README.md`, and `docs/member4_security_student/README.md` (`git restore`) before merging `Itan` into `main` so teammates' folders are not deleted.

### C. Member 3 Deliverables Checklist
- **Code (`src/views/StaffDashboardView.vue`):**
  - Office-scoped student table (`hubApi.getStudents`) with search & status/office filters.
  - Daily "Students on HOLD" summary card/list (`hubApi.getHoldSummary`).
  - "Clear" modal/action (`hubApi.clearItem`) and "Place Hold" modal requiring remarks + optional amount due (`hubApi.placeHold`) — also covering manual Student Affairs entries.
- **Documentation (`docs/member3_data_staff/`):**
  - **Appendix F:** Data Mapping Specification tables (`source field -> target field -> rule -> reject condition`) for `Registrar JSON`, `Library XML`, `Accounting CSV`, and `Student Affairs`.
  - **R1 & R2 Evidence:** Automation script run logs, `archive/` flow notes, and dirty-data reject log examples.
  - **Appendix H:** 4 screenshots of the working Office Staff Dashboard (`staff_library`, `staff_accounting`, `staff_sa`, `staff_registrar`).
  - **Appendix G & I:** Your test cases (contributing to the 20+ team test cases) and your commit summary.

### D. Team-Wide Crunch Reminders (High-Impact Rubric Items)
- **30 Outside Raters (R18):** 15 students from the other 3 IT312 sets (5 per set), 3 DNSC instructors, and 12 students from other year levels/institutes — each needs a signed printed rating sheet, a photo with consent (with a team member and the system on screen), and a masterlist entry (-1 pt per missing rater up to -10; fabricated sheets/photos = 0 for the whole project).
- **Backup Demo Video:** Record a walkthrough video of the working system in case Render or campus Wi-Fi fails on demo day.
- **Role Q&A Prep (10 pts of your individual grade):** Be ready to explain how Library XML, Accounting CSV, and Registrar JSON map to the common clearance schema, how tampered manifests and dirty rows are rejected, how the automation script and scheduled HOLD summary work, and how `StaffDashboardView.vue` communicates strictly through the Hub REST API.
