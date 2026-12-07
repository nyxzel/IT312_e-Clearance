# Security Architecture Notes — Member 4 (R11–R16)

> Backend file names/functions below are **reference implementations** (Django REST Framework + SimpleJWT, matching your `/api/v1/` envelope). Adapt names to your repo, and cite the real file paths in Appendix G.

## Overview

| Req | Control | Where enforced |
| --- | --- | --- |
| R11 | Allow-list validation | DRF serializers + import parser |
| R12 | JWT auth + RBAC (`admin` / `staff` / `student`) | DRF permission classes + Vue router guard |
| R13 | Parameterized queries, secrets in env | Django ORM / `%s` params, `.env` |
| R14 | HMAC-signed drop-folder manifests + replay protection | `hub/drop-folder/upload/` |
| R15 | Signed QR slip token | `students/<id>/slip/`, `verify-slip/<token>/` |
| R16 | Student ID masking + audit log | Report exporter, `hub/audit-logs/` |

## R11 — Allow-list validation
Validate by what is permitted, never by what is forbidden.
- Student ID: `^\d{4}-\d{5}$`. Office names: fixed enum. `status`, `format`, `source`, `action` query params: `ChoiceField`.
- Upload: allow only extensions `.csv`/`.json`, MIME check, max size (e.g. 5 MB), required columns exact-match; unknown columns rejected, bad rows go to the reject log (`hub/reports/reject-log/`).
- Everything else returns `400` with the error envelope.

```python
STUDENT_ID_RE = re.compile(r"^\d{4}-\d{5}$")
ALLOWED_EXT = {".csv", ".json"}
class StudentFilterSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=["pending", "in_progress", "completed", "has_issue"], required=False)
    office = serializers.ChoiceField(choices=OFFICE_NAMES, required=False)
    search = serializers.CharField(max_length=64, required=False)
```

## R12 — Authentication & RBAC
- Login issues short-lived access JWT + refresh (rotation + blacklist on logout; the frontend already calls `logout/` with the refresh token).
- **No token → 401. Wrong role → 403. Student reading another student's record → 403** (object-level check: `request.user.student_id == kwargs["student_id"]`).
- Frontend (`router/index.js`) redirects by `hub_role`, but this is **UX only**; the API is the real gate.

```python
class IsRole(BasePermission):
    allowed = ()
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.hub_role in self.allowed)
class IsOwnStudentOrStaff(BasePermission):
    def has_permission(self, request, view):
        u = request.user
        if u.hub_role in ("admin", "staff"): return True
        return u.hub_role == "student" and u.student_id == view.kwargs.get("student_id")
```

Known frontend caveat: tokens live in `localStorage` (`api.js`), so an XSS bug would expose them. Mitigations: no `v-html` with user data (the student view uses text interpolation only), strict CSP header, short access-token lifetime. Document this as an accepted risk or move the refresh token to an `HttpOnly` cookie.

## R13 — Parameterized queries & secrets
- Use the ORM; for raw SQL always pass params: `cursor.execute("SELECT ... WHERE student_id = %s", [sid])`. Never f-string SQL.
- `SECRET_KEY`, DB credentials, `MANIFEST_HMAC_SECRET`, `SLIP_SIGNING_KEY` come from environment variables; `.env` is in `.gitignore`; run `gitleaks detect` before submission and rotate anything that ever hit git.
- Frontend only ever sees `VITE_API_BASE_URL` (public by design). No secrets in `VITE_*` variables.

## R14 — Signed manifests
The drop-folder upload takes `data_file` + `manifest_file`. The manifest contains `{filename, sha256, row_count, issued_at, nonce, signature}`.
1. Recompute SHA-256 of `data_file`; must equal `sha256` → else `400` (tampered data).
2. Recompute `HMAC-SHA256(secret, canonical_json(manifest minus signature))`; compare with `hmac.compare_digest` → else `400`.
3. Reject if `issued_at` older than N minutes (e.g. 15).
4. **Replay protection:** store each `nonce` (unique constraint); a second upload with the same nonce → `400`.

```python
def verify_manifest(manifest: dict, data: bytes):
    sig = manifest.pop("signature", "")
    expected = hmac.new(SECRET, json.dumps(manifest, sort_keys=True, separators=(",", ":")).encode(), "sha256").hexdigest()
    if not hmac.compare_digest(sig, expected): raise ValidationError("Invalid manifest signature.")
    if hashlib.sha256(data).hexdigest() != manifest["sha256"]: raise ValidationError("Data does not match manifest.")
    if UsedNonce.objects.filter(nonce=manifest["nonce"]).exists(): raise ValidationError("Manifest already used (replay).")
    UsedNonce.objects.create(nonce=manifest["nonce"])
```

## R15 — Signed QR slip
- Slip is issued only when every office is `cleared`. The token is `django.core.signing.TimestampSigner` / JWT (HS256) over `{student_id, issued_at, slip_id}`; **no personal data beyond the ID is embedded**.
- The QR encodes `https://<host>/verify/<signed_token>`; the student dashboard builds it with the `qrcode` package (client side, token never sent to third parties).
- `GET verify-slip/<token>/` is public, verifies signature + expiry + that the student is *still* fully cleared, and returns a **masked** ID. Bad/unsigned/forged token → `400`.

## R16 — ID masking & audit log
- Exports (`hub/reports/clearance/?mask_id=true`, the default in `hubApi`) show `2023-***28`; the public verify page always masks.
- Audit log rows: `{timestamp, actor, role, action, target, ip, result}` for login success/failure, hold/clear, imports, report exports, slip views/verifications. Append-only (no update/delete endpoints), viewable by admin at `hub/audit-logs/`. Never log passwords, tokens or full IDs.
