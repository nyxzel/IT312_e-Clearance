# Member 3: Data Integration Engineer & Office Staff Dashboard

**Assigned Requirements:** R1 (Drop-Folder Automation), R2 (Daily HOLD Summary), R9 (Data Mapping & Reject Log), R10 (Report Formats)

## Owned Frontend Module
* `src/views/StaffDashboardView.vue` (`/staff`)

## `hubApi` Methods to Wire
* `hubApi.getStudents({ status, office, office_status, search })` — Student table filtered by staff member's `auth.assignedOffices`
* `hubApi.getHoldSummary()` — Daily "Students on HOLD" summary card/list
* `hubApi.placeHold(itemId, remarks, amountDue)` — Modal requiring remarks & optional amount due
* `hubApi.clearItem(itemId, remarks)` — Sign off student requirement as `CLEARED`

## What Belongs in This Folder
* Data Mapping Specification Tables (`Registrar JSON`, `Library XML`, `Accounting CSV`, `Student Affairs`) (Appendix F)
* Dirty-data rejection notes & automation script run logs (R1, R2)
* User guide screenshots for Office Staff Dashboard (`staff_library`, `staff_accounting`, `staff_sa`, `staff_registrar`) (Appendix H)
