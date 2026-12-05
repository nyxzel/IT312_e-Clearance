<script setup>
import { computed, onMounted, ref } from 'vue'
import {
  CheckCircle2,
  FileCode2,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from 'lucide-vue-next'
import ClearanceStatusPill from '@/components/admin/ClearanceStatusPill.vue'
import FileDropzone from '@/components/ui/FileDropzone.vue'
import { useAdminSummary } from '@/composables/useAdminSummary'
import { extractApiError } from '@/services/api'
import { hubApi } from '@/services/hubApi'

const { totalStudents, rejectLogs, refreshSummary } = useAdminSummary()

const syncing = ref(false)
const syncResult = ref(null)
const syncError = ref('')

const dataFile = ref(null)
const manifestFile = ref(null)
const uploading = ref(false)
const uploadResult = ref(null)
const uploadError = ref('')

const recentRejects = computed(() => rejectLogs.value.slice(0, 4))

async function handleSyncRegistrar() {
  syncing.value = true
  syncError.value = ''
  syncResult.value = null
  try {
    syncResult.value = await hubApi.syncRegistrar()
    await refreshSummary()
  } catch (err) {
    syncError.value = extractApiError(err, 'Unable to reach Mock Registrar API.')
  } finally {
    syncing.value = false
  }
}

async function handleUpload() {
  if (!dataFile.value || !manifestFile.value) return
  uploading.value = true
  uploadError.value = ''
  uploadResult.value = null
  try {
    uploadResult.value = await hubApi.uploadDropFolder(dataFile.value, manifestFile.value)
    dataFile.value = null
    manifestFile.value = null
    await refreshSummary()
  } catch (err) {
    uploadError.value = extractApiError(err, 'Drop-folder upload rejected (HMAC, SHA-256, or nonce check failed).')
  } finally {
    uploading.value = false
  }
}

function formatDateTime(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })
}

onMounted(() => {
  refreshSummary()
})
</script>

<template>
  <div class="integrations-page">
    <div class="page-head admin-stagger" style="--stagger: 0">
      <h1>Sync &amp; Imports</h1>
      <p>Synchronize Registrar student records or ingest HMAC-verified Library XML and Accounting CSV batches.</p>
    </div>

    <div class="cards-grid">
      <!-- Registrar REST API Sync -->
      <article class="panel-card admin-stagger" style="--stagger: 1">
        <div class="card-top">
          <div class="card-icon">
            <RefreshCw :size="17" />
          </div>
          <span class="status-tag">
            JSON REST Source
          </span>
        </div>

        <div>
          <h2>Registrar Masterlist Sync</h2>
          <p class="card-desc">
            Pulls active enrolled and LOA student profiles from the external Registrar JSON REST API and initializes clearance records.
          </p>
        </div>

        <dl class="spec-grid">
          <div class="spec-item">
            <dt>Current Masterlist</dt>
            <dd class="mono">{{ totalStudents }} students</dd>
          </div>
          <div class="spec-item">
            <dt>Sync Scope</dt>
            <dd>Profiles &amp; 4 Offices</dd>
          </div>
          <div class="spec-item">
            <dt>Transport</dt>
            <dd>JSON REST Pull</dd>
          </div>
        </dl>

        <div class="card-action-foot">
          <button
            type="button"
            @click="handleSyncRegistrar"
            :disabled="syncing"
            class="primary-btn"
          >
            <Loader2 v-if="syncing" :size="15" class="animate-spin" />
            <RefreshCw v-else :size="15" />
            <span>{{ syncing ? 'Synchronizing...' : 'Sync Registrar Now' }}</span>
          </button>

          <div v-if="syncResult" class="feedback ok" role="status">
            <CheckCircle2 :size="15" />
            <div>
              <strong>{{ syncResult.message || 'Registrar sync complete' }}</strong>
              <small v-if="syncResult.data">
                Synced {{ syncResult.data.synced_count }} records
              </small>
            </div>
          </div>

          <div v-if="syncError" class="feedback err" role="alert">
            <ShieldAlert :size="15" />
            <span>{{ syncError }}</span>
          </div>
        </div>
      </article>

      <!-- Drop-Folder Upload -->
      <article class="panel-card admin-stagger" style="--stagger: 2">
        <div class="card-top">
          <div class="card-icon">
            <FileCode2 :size="17" />
          </div>
          <span class="status-tag">
            <ShieldCheck :size="12" />
            Signed Batch Ingest
          </span>
        </div>

        <div>
          <h2>Signed Drop-Folder Upload</h2>
          <p class="card-desc">
            Upload a Library XML or Accounting CSV export alongside its signed <code>.manifest.json</code> before importing rows.
          </p>
        </div>

        <div class="security-strip" aria-label="Verification checks">
          <span class="sec-pill">SHA-256 Digest</span>
          <span class="sec-pill">HMAC-SHA256</span>
          <span class="sec-pill">Nonce Replay Guard</span>
        </div>

        <form @submit.prevent="handleUpload" class="upload-form">
          <FileDropzone
            v-model="dataFile"
            label="Data Export (.csv or .xml)"
            accept=".csv,.xml"
            hint="Library XML or Accounting CSV export"
          />

          <FileDropzone
            v-model="manifestFile"
            label="Signed Manifest (.json)"
            accept=".json"
            hint="HMAC-SHA256 & nonce manifest file"
          />

          <button
            type="submit"
            :disabled="uploading || !dataFile || !manifestFile"
            class="primary-btn"
          >
            <Loader2 v-if="uploading" :size="15" class="animate-spin" />
            <Upload v-else :size="15" />
            <span>{{ uploading ? 'Verifying & Importing...' : 'Verify & Upload Batch' }}</span>
          </button>
        </form>

        <div v-if="uploadResult" class="feedback ok" role="status">
          <CheckCircle2 :size="15" />
          <div>
            <strong>Batch processed successfully</strong>
            <small>
              Imported: {{ uploadResult.result?.imported ?? 0 }} &middot;
              Rejected: {{ uploadResult.result?.rejected ?? 0 }}
            </small>
          </div>
        </div>

        <div v-if="uploadError" class="feedback err" role="alert">
          <ShieldAlert :size="15" />
          <span>{{ uploadError }}</span>
        </div>
      </article>
    </div>

    <!-- Recent Import Rejections Strip -->
    <section class="rejects-card admin-stagger" style="--stagger: 3">
      <div class="rejects-head">
        <div>
          <h2>Recent Import Rejections</h2>
          <p>Latest quarantined rows from XML/CSV drop-folder uploads</p>
        </div>
        <RouterLink to="/admin/logs" class="view-logs-link">
          View all in Logs &amp; Rejects &rarr;
        </RouterLink>
      </div>

      <div v-if="recentRejects.length" class="rejects-scroll">
        <table class="rejects-table">
          <thead>
            <tr>
              <th>Source</th>
              <th>Batch File</th>
              <th>Record ID</th>
              <th>Reject Reason</th>
              <th>Logged At</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in recentRejects" :key="row.id">
              <td><ClearanceStatusPill :status="row.source" /></td>
              <td class="mono">{{ row.batch_file }}</td>
              <td class="mono">{{ row.record_identifier || '—' }}</td>
              <td class="reason-cell">{{ row.reject_reason }}</td>
              <td class="mono muted-cell">{{ formatDateTime(row.created_at) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="empty-muted">No rejected import rows recorded.</p>
    </section>
  </div>
</template>

<style scoped>
.integrations-page {
  display: grid;
  gap: 20px;
  min-width: 0;
}

.page-head h1 {
  margin: 0;
  font-size: 26px;
  font-weight: 600;
  letter-spacing: -0.04em;
}

.page-head p {
  margin: 6px 0 0;
  color: var(--adm-muted);
  font-size: 13px;
}

.cards-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 18px;
}

.panel-card {
  padding: 22px 24px;
  border: 1px solid var(--adm-border);
  border-radius: 12px;
  background: var(--adm-surface);
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.card-icon {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border-radius: 9px;
  background: var(--accent-tint);
  border: 1px solid var(--accent-border);
  color: var(--accent-ink);
}

.status-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border: 1px solid var(--accent-border);
  border-radius: 999px;
  background: var(--accent-tint);
  color: var(--accent-ink);
  font-size: 11px;
  font-weight: 600;
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent-primary);
}

.panel-card h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 650;
  letter-spacing: -0.02em;
}

.card-desc {
  margin: 6px 0 0;
  color: var(--adm-muted);
  font-size: 13px;
  line-height: 1.6;
}

.spec-grid {
  margin: 0;
  padding: 14px;
  border: 1px solid var(--adm-border);
  border-radius: 10px;
  background: var(--adm-surface-muted);
  display: grid;
  gap: 12px;
}

.spec-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--adm-border-subtle);
}

.spec-item:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.spec-item dt {
  color: var(--adm-muted);
  font-size: 12px;
}

.spec-item dd {
  margin: 0;
  color: var(--adm-ink);
  font-size: 12.5px;
  font-weight: 600;
}

.card-action-foot {
  margin-top: auto;
  display: grid;
  gap: 12px;
}

.security-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.sec-pill {
  padding: 4px 9px;
  border: 1px solid var(--adm-border);
  border-radius: 999px;
  background: var(--adm-surface-muted);
  color: var(--adm-muted);
  font-size: 11px;
  font-weight: 600;
}

.upload-form {
  display: grid;
  gap: 14px;
}

.primary-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 40px;
  padding: 0 16px;
  border: 0;
  border-radius: 8px;
  background: var(--adm-btn-bg);
  color: var(--adm-btn-ink);
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease, transform 0.1s ease;
}

.primary-btn:hover:not(:disabled) {
  background: var(--adm-btn-hover);
}

.primary-btn:active:not(:disabled) {
  transform: scale(0.99);
}

.primary-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.feedback {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 11px 13px;
  border-radius: 8px;
  font-size: 12.5px;
}

.feedback strong,
.feedback small {
  display: block;
}

.feedback.ok {
  border: 1px solid var(--accent-border);
  background: var(--accent-tint);
  color: var(--accent-ink);
}

.feedback.err {
  border: 1px solid var(--adm-pill-warn-ink);
  background: var(--adm-pill-warn-bg);
  color: var(--adm-pill-warn-ink);
}

/* Recent Rejections Card */
.rejects-card {
  padding: 20px 22px;
  border: 1px solid var(--adm-border);
  border-radius: 12px;
  background: var(--adm-surface);
  display: grid;
  gap: 14px;
  min-width: 0;
}

.rejects-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--adm-border-subtle);
}

.rejects-head h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 650;
  letter-spacing: -0.02em;
}

.rejects-head p {
  margin: 3px 0 0;
  color: var(--adm-muted);
  font-size: 12px;
}

.view-logs-link {
  color: var(--accent-ink);
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
}

.view-logs-link:hover {
  text-decoration: underline;
}

.rejects-scroll {
  overflow-x: auto;
}

.rejects-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 12.5px;
}

.rejects-table th {
  padding: 10px 12px;
  border-bottom: 1px solid var(--adm-border);
  color: var(--adm-muted);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;
}

.rejects-table td {
  padding: 11px 12px;
  border-bottom: 1px solid var(--adm-border-subtle);
  vertical-align: middle;
}

.rejects-table tr:last-child td {
  border-bottom: 0;
}

.reason-cell {
  max-width: 340px;
  color: var(--adm-ink);
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.muted-cell {
  color: var(--adm-muted);
  white-space: nowrap;
}

.empty-muted {
  margin: 4px 0 0;
  color: var(--adm-muted);
  font-size: 12.5px;
}

@media (min-width: 900px) {
  .cards-grid {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
