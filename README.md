# DNSC e-Clearance Hub — Frontend & Team Documentation (`IT312`)

This `docs/` directory is organized per team member so each of the **4 group members** has a dedicated workspace for their role documentation, screenshots (Appendix H), test evidence (Appendix G), and design notes.

## Folder Structure

| Folder | Role | Frontend Scope | Main Requirements |
| :--- | :--- | :--- | :--- |
| [member1_lead_qr_verify/](member1_lead_qr_verify/README.md) | Member 1 — Project Lead & Core/Verify | Shared `api.js`, `auth.js`, `router`, `LoginView`, `VerifySlipView` (`/verify/:token`) | R3, R4, R8, R17, R18 |
| [member2_api_admin/](member2_api_admin/README.md) | Member 2 — API Developer & Admin Portal | `AdminDashboardView` (Registrar Sync, Drop-Folder Upload, Reject Log, Audit Log, Reports) | R5, R6, R7, R10 |
| [member3_data_staff/](member3_data_staff/README.md) | Member 3 — Data Integration & Staff Portal | `StaffDashboardView` (Office-scoped Student List, Hold Summary, Clear / Place Hold modals) | R1, R2, R9, R10 |
| [member4_security_student/](member4_security_student/README.md) | Member 4 — Security Engineer & Student Portal | `StudentDashboardView` (Deadline Banner, Office Status Checklist, Signed QR Slip) | R11–R17 |

## Git Workflow Reminder
1. Always set your own Git identity before committing:
   ```bash
   git config user.name "Your Full Name"
   git config user.email "your.id@dnsc.edu.ph"
   ```
2. Pull `main`, create your role branch, commit both your Vue code and your `docs/memberN_*/` files, and open a Pull Request into `main`.
