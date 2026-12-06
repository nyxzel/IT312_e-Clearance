# Appendix G — Security Test Evidence  &  Appendix H — Student User Guide

## Appendix G: Security Test Evidence
Run `test_security.py` (header has the command). Paste real output below — do not submit this table until every cell is filled from an actual run.

| ID | Requirement | Test | Expected | Actual | Evidence (screenshot / file) | Pass |
| --- | --- | --- | --- | --- | --- | --- |
| G1 | R12 | Call `GET hub/students/` with no token | 401 | | `security-test-output.txt` | ☐ |
| G2 | R12 | Student token → `GET hub/students/` | 403 | | | ☐ |
| G3 | R12 | Student token → `GET hub/audit-logs/` | 403 | | | ☐ |
| G4 | R12 | Student A → Student B clearance / slip | 403 | | | ☐ |
| G5 | R12 | Student → `PATCH hub/clearance/{id}/clear/` | 403 | | | ☐ |
| G6 | R14 | Upload with modified data file | 400 | | | ☐ |
| G7 | R14 | Upload with bad HMAC signature | 400 | | | ☐ |
| G8 | R14 | Re-upload same manifest (replay) | 400 | | | ☐ |
| G9 | R15 | `verify-slip/forged-token/` | 400 | | | ☐ |
| G10 | R15 | Valid token with last chars altered | 400 | | | ☐ |
| G11 | R13 | SQLi payloads in `search` and login | 200 empty / 400 / 401, never 500 | | | ☐ |
| G12 | R16 | Masked report contains no full ID | no full ID | | | ☐ |
| G13 | R16 | Audit log has entries for the above attempts | rows present | | | ☐ |
| G14 | R13 | `gitleaks detect` finds no secrets | 0 leaks | | | ☐ |

Tip: with the Postman/Thunder Client screenshot for each row, include the status code and the request URL in frame. For G13, open `/admin/logs` after the run.

## Appendix H: Student Dashboard User Guide
Take these screenshots from the running app (desktop + one 360 px mobile view), log in as a student:

| Fig. | Screen | What to show |
| --- | --- | --- |
| H1 | `/login` | Student sign-in |
| H2 | `/student` — in progress | Deadline banner, progress bar, mixed Cleared / Pending checklist |
| H3 | `/student` — on hold | Red hold notice, remarks, amount due (Php) |
| H4 | `/student` — fully cleared | QR code, copy-link field, Download QR |
| H5 | `/verify/<token>` | Result after scanning the QR |
| H6 | `/student` — dark mode & mobile | Theme toggle, 360 px layout |

Steps for students (caption text):
1. **Sign in** with your university username and password.
2. **Check the deadline banner** — it counts working days only (weekends and PH holidays excluded).
3. **Review each office.** *Cleared* = done. *On hold* = read the remarks and amount due, settle it with that office. *Pending* = the office has not acted yet.
4. Press **Refresh** after an office updates your status.
5. When all offices are cleared, your **signed QR slip** appears. Show the QR to the Registrar, or use **Copy link** / **Download QR**.
6. **Sign out** when you finish, especially on shared computers.
