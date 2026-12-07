"""
R17 security tests — run against a running backend.
  pip install pytest requests
  API_BASE=http://localhost:8000/api/v1 \
  ADMIN_USER=.. ADMIN_PASS=.. STAFF_USER=.. STAFF_PASS=.. STUDENT_USER=.. STUDENT_PASS=.. \
  STUDENT_ID=2023-59928 OTHER_STUDENT_ID=2023-00001 MANIFEST_SECRET=.. \
  pytest -v test_security.py --junitxml=report.xml | tee security-test-output.txt
ASSUMPTION: endpoint paths follow hubApi.js; adjust if the backend differs.
"""
import hashlib, hmac, json, os, time, uuid
import pytest, requests

API = os.environ.get("API_BASE", "http://localhost:8000/api/v1").rstrip("/") + "/"
def url(p): return API + p

def login(role):
    r = requests.post(url("login/"), json={"username": os.environ[f"{role}_USER"], "password": os.environ[f"{role}_PASS"]}, timeout=75)
    assert r.status_code == 200, r.text
    body = r.json(); data = body.get("data", body)
    return {"Authorization": f"Bearer {data['access']}"}

@pytest.fixture(scope="session")
def admin(): return login("ADMIN")
@pytest.fixture(scope="session")
def staff(): return login("STAFF")
@pytest.fixture(scope="session")
def student(): return login("STUDENT")

SID = os.environ.get("STUDENT_ID", "2023-59928")
OTHER = os.environ.get("OTHER_STUDENT_ID", "2023-00001")

# ---- R12: RBAC ----
@pytest.mark.parametrize("method,path", [
    ("get", "hub/me/"), ("get", "hub/students/"), ("get", "hub/audit-logs/"),
    ("get", "hub/reports/reject-log/"), ("post", "hub/sync/registrar/"),
    ("get", f"hub/students/{SID}/clearance/"), ("get", f"hub/students/{SID}/slip/"),
])
def test_no_token_returns_401(method, path):
    assert getattr(requests, method)(url(path), timeout=75).status_code == 401

def test_student_cannot_list_students(student):
    assert requests.get(url("hub/students/"), headers=student, timeout=75).status_code == 403
def test_student_cannot_read_audit_logs(student):
    assert requests.get(url("hub/audit-logs/"), headers=student, timeout=75).status_code == 403
def test_student_cannot_run_registrar_sync(student):
    assert requests.post(url("hub/sync/registrar/"), headers=student, timeout=75).status_code == 403
def test_staff_cannot_read_audit_logs(staff):
    assert requests.get(url("hub/audit-logs/"), headers=staff, timeout=75).status_code == 403
def test_student_cannot_read_other_students_clearance(student):
    assert requests.get(url(f"hub/students/{OTHER}/clearance/"), headers=student, timeout=75).status_code == 403
def test_student_cannot_read_other_students_slip(student):
    assert requests.get(url(f"hub/students/{OTHER}/slip/"), headers=student, timeout=75).status_code == 403
def test_student_cannot_clear_items(student):
    assert requests.patch(url("hub/clearance/1/clear/"), headers=student, json={"remarks": "x"}, timeout=75).status_code == 403
def test_garbage_token_returns_401():
    assert requests.get(url("hub/me/"), headers={"Authorization": "Bearer not.a.jwt"}, timeout=75).status_code == 401

# ---- R14: manifests ----
def make_upload(data: bytes, secret: str, nonce=None, tamper_sig=False):
    manifest = {"filename": "data.csv", "sha256": hashlib.sha256(data).hexdigest(),
                "row_count": data.count(b"\n"), "issued_at": int(time.time()), "nonce": nonce or uuid.uuid4().hex}
    sig = hmac.new(secret.encode(), json.dumps(manifest, sort_keys=True, separators=(",", ":")).encode(), "sha256").hexdigest()
    manifest["signature"] = ("0" * 64) if tamper_sig else sig
    return {"data_file": ("data.csv", data), "manifest_file": ("manifest.json", json.dumps(manifest))}

SECRET = os.environ.get("MANIFEST_SECRET", "")
CSV = b"student_id,office,status\n2023-59928,Library,cleared\n"

@pytest.mark.skipif(not SECRET, reason="MANIFEST_SECRET not set")
class TestManifest:
    def test_valid_manifest_accepted(self, admin):
        r = requests.post(url("hub/drop-folder/upload/"), headers=admin, files=make_upload(CSV, SECRET), timeout=75)
        assert r.status_code in (200, 201), r.text
    def test_tampered_data_rejected(self, admin):
        files = make_upload(CSV, SECRET); files["data_file"] = ("data.csv", CSV + b"2023-11111,Library,cleared\n")
        assert requests.post(url("hub/drop-folder/upload/"), headers=admin, files=files, timeout=75).status_code == 400
    def test_bad_signature_rejected(self, admin):
        r = requests.post(url("hub/drop-folder/upload/"), headers=admin, files=make_upload(CSV, SECRET, tamper_sig=True), timeout=75)
        assert r.status_code == 400
    def test_replay_rejected(self, admin):
        nonce = uuid.uuid4().hex
        first = requests.post(url("hub/drop-folder/upload/"), headers=admin, files=make_upload(CSV, SECRET, nonce), timeout=75)
        assert first.status_code in (200, 201)
        second = requests.post(url("hub/drop-folder/upload/"), headers=admin, files=make_upload(CSV, SECRET, nonce), timeout=75)
        assert second.status_code == 400
    def test_disallowed_extension_rejected(self, admin):
        files = make_upload(CSV, SECRET); files["data_file"] = ("evil.exe", CSV)
        assert requests.post(url("hub/drop-folder/upload/"), headers=admin, files=files, timeout=75).status_code == 400

# ---- R15: slips ----
@pytest.mark.parametrize("token", ["forged", "a.b.c", "A" * 200, "' OR 1=1 --"])
def test_unsigned_or_forged_slip_rejected(token):
    assert requests.get(url(f"hub/verify-slip/{requests.utils.quote(token, safe='')}/"), timeout=75).status_code in (400, 404)

def test_tampered_real_slip_rejected(student):
    r = requests.get(url(f"hub/students/{SID}/slip/"), headers=student, timeout=75)
    if r.status_code != 200: pytest.skip("student not fully cleared; no slip issued")
    token = r.json().get("data", r.json())["signed_token"]
    bad = token[:-2] + ("AA" if not token.endswith("AA") else "BB")
    assert requests.get(url(f"hub/verify-slip/{bad}/"), timeout=75).status_code == 400

# ---- R13: SQL injection ----
PAYLOADS = ["' OR '1'='1", "'; DROP TABLE students;--", "1 UNION SELECT NULL--", "\" OR \"\"=\""]
@pytest.mark.parametrize("p", PAYLOADS)
def test_sqli_in_search_does_not_leak_or_crash(admin, p):
    r = requests.get(url("hub/students/"), headers=admin, params={"search": p}, timeout=75)
    assert r.status_code in (200, 400)           # never 500
    assert "syntax error" not in r.text.lower() and "traceback" not in r.text.lower()
    if r.status_code == 200:
        body = r.json().get("data", r.json())
        rows = body if isinstance(body, list) else body.get("results", [])
        assert len(rows) == 0                     # payload must match nothing, not everything
@pytest.mark.parametrize("p", PAYLOADS)
def test_sqli_in_login_rejected(p):
    r = requests.post(url("login/"), json={"username": p, "password": p}, timeout=75)
    assert r.status_code in (400, 401)

# ---- R16: masking ----
def test_report_masks_ids_by_default(admin):
    r = requests.get(url("hub/reports/clearance/"), headers=admin, params={"format": "json", "mask_id": "true"}, timeout=75)
    assert r.status_code == 200
    assert SID not in r.text, "full student ID leaked in masked report"
