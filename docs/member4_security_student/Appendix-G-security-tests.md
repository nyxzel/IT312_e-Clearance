# Appendix G: Security Test Evidence

## G.1 Module unit tests (run 2026-12-05)
Command: `cd backend && python3 -m unittest -v`. Result: 10 tests run, 10 passed.
These test `security/core.py` on its own. They are **not** evidence about the running Hub API.

| Test | Expected | Observed |
| --- | --- | --- |
| test_unauthenticated_is_401 | Error with status 401 |  |
| test_wrong_role_is_403 | Error with status 403 |  |
| test_other_students_record_is_403 | Error with status 403 |  |
| test_tampered_manifest | Rejected (400) and logged |  |
| test_replayed_manifest | Second use rejected (400) |  |
| test_invalid_unsigned_and_expired_slips | Rejected (400) |  |
| test_sql_injection_input | Rejected by validation; stored as plain text by parameterized insert |  |
| test_allow_list | Invalid values rejected (400) |  |
| test_valid_slip_masks_id | Verifies; ID masked |  |
| test_password_hash_is_salted | Unique hashes; wrong password fails |  |

## G.2 API tests (to be run against your Hub)
Fill in with real requests and responses. Do not copy results from G.1.

| Test | Request | Expected | Observed response | Pass/Fail |
| --- | --- | --- | --- | --- |
| Unauthenticated request |  | 401 |  |  |
| Wrong role |  | 403 |  |  |
| Another student's record |  | Denied |  |  |
| Tampered manifest |  | 400 or documented error |  |  |
| Replayed manifest |  | 400 or documented error |  |  |
| Unsigned or invalid slip |  | 400 or documented error |  |  |
| SQL injection input |  | Safely handled |  |  |
| Invalid allow-list value |  | Rejected |  |  |
| Valid signed slip |  | Verification succeeds |  |  |
