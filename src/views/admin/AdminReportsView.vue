<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { Download, Loader2, Search } from 'lucide-vue-next'
import AdminPagination from '@/components/admin/AdminPagination.vue'
import ClearanceStatusPill from '@/components/admin/ClearanceStatusPill.vue'
import { extractApiError } from '@/services/api'
import { hubApi } from '@/services/hubApi'

const maskIds = ref(true)
const reportRows = ref([])
const reportTerm = ref('1S 2026-2027')
const loading = ref(false)
const downloading = ref('')
const errorMsg = ref('')
const searchQuery = ref('')
const page = ref(1)
const pageSize = ref(10)

const filteredRows = computed(() => {
  const term = searchQuery.value.trim().toLowerCase()
  if (!term) return reportRows.value
  return reportRows.value.filter((r) => {
    const hay = `${r.student_id} ${r.name} ${r.program} ${r.overall_status}`.toLowerCase()
    return hay.includes(term)
  })
})

const paginatedRows = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filteredRows.value.slice(start, start + pageSize.value)
})

watch([searchQuery, pageSize], () => {
  page.value = 1
})

async function loadPreview() {
  loading.value = true
  errorMsg.value = ''
  try {
    const res = await hubApi.getReportJson(maskIds.value)
    reportTerm.value = res?.term || '1S 2026-2027'
    reportRows.value = Array.isArray(res?.data) ? res.data : []
  } catch (err) {
    errorMsg.value = extractApiError(err, 'Failed to load clearance report preview.')
  } finally {
    loading.value = false
  }
}

async function downloadFormat(format) {
  downloading.value = format
  errorMsg.value = ''
  try {
    const blob = await hubApi.downloadReportFile(format, maskIds.value)
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `registrar_clearance_report.${format}`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  } catch (err) {
    if (err?.response?.data instanceof Blob) {
      try {
        const text = await err.response.data.text()
        const parsed = JSON.parse(text)
        errorMsg.value = parsed.message || parsed.error || `Failed to export ${format.toUpperCase()} report.`
        return
      } catch {
        // Fall through to default error extractor
      }
    }
    errorMsg.value = extractApiError(err, `Failed to export ${format.toUpperCase()} report.`)
  } finally {
    downloading.value = ''
  }
}

watch(maskIds, () => {
  loadPreview()
})

onMounted(() => {
  loadPreview()
})
</script>

<template>
  <div class="reports-page">
    <div class="page-head admin-stagger" style="--stagger: 0">
      <div>
        <h1>Reports</h1>
        <p>{{ reportRows.length }} rows &middot; {{ reportTerm }} &middot; Registrar export preview</p>
      </div>

      <div class="export-actions">
        <label class="mask-toggle">
          <input v-model="maskIds" type="checkbox" />
          <span>Mask Student IDs</span>
        </label>

        <button
          v-for="fmt in ['csv', 'json', 'xml']"
          :key="fmt"
          type="button"
          :disabled="Boolean(downloading)"
          @click="downloadFormat(fmt)"
          class="export-btn"
          :class="{ primary: fmt === 'csv' }"
        >
          <Loader2 v-if="downloading === fmt" :size="13" class="animate-spin" />
          <Download v-else :size="13" />
          <span>{{ fmt.toUpperCase() }}</span>
        </button>
      </div>
    </div>

    <p v-if="errorMsg" role="alert" class="err-banner">{{ errorMsg }}</p>

    <div class="search-wrap admin-stagger" style="--stagger: 1">
      <Search :size="15" class="search-icon" aria-hidden="true" />
      <input
        v-model="searchQuery"
        type="search"
        placeholder="Filter preview rows by name, ID, program, or status..."
        class="search-input"
      />
    </div>

    <div class="table-card admin-stagger" style="--stagger: 2">
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Program</th>
              <th>Library</th>
              <th>Accounting</th>
              <th>Student Affairs</th>
              <th>Overall</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading && !reportRows.length">
              <td colspan="6" class="empty-cell">Loading report preview...</td>
            </tr>
            <tr v-else-if="!paginatedRows.length">
              <td colspan="6" class="empty-cell">No report rows match your filter.</td>
            </tr>
            <tr v-for="row in paginatedRows" :key="`${row.student_id}-${row.name}`">
              <td>
                <strong class="cell-primary">{{ row.name }}</strong>
                <small class="cell-sub mono">{{ row.student_id }}</small>
              </td>
              <td>{{ row.program }} &middot; Yr {{ row.year_level }}</td>
              <td><ClearanceStatusPill :status="row.library_status" /></td>
              <td><ClearanceStatusPill :status="row.accounting_status" /></td>
              <td><ClearanceStatusPill :status="row.student_affairs_status" /></td>
              <td><ClearanceStatusPill :status="row.overall_status" /></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <AdminPagination
      :total="filteredRows.length"
      v-model:page="page"
      v-model:pageSize="pageSize"
    />
  </div>
</template>

<style scoped>
.reports-page {
  display: grid;
  gap: 18px;
  min-width: 0;
}

.page-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px;
}

.page-head h1 {
  margin: 0;
  font-size: 26px;
  font-weight: 600;
  letter-spacing: -0.04em;
}

.page-head p {
  margin: 5px 0 0;
  color: var(--adm-muted);
  font-size: 13px;
}

.export-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.mask-toggle {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 34px;
  padding: 0 11px;
  border: 1px solid var(--adm-border);
  border-radius: 8px;
  background: var(--adm-surface-muted);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.export-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 12px;
  border: 1px solid var(--adm-border);
  border-radius: 8px;
  background: var(--adm-surface);
  color: var(--adm-ink);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.export-btn.primary {
  border-color: var(--adm-btn-bg);
  background: var(--adm-btn-bg);
  color: var(--adm-btn-ink);
}

.export-btn.primary:hover:not(:disabled) {
  background: var(--adm-btn-hover);
}

.export-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.err-banner {
  margin: 0;
  padding: 10px 14px;
  border: 1px solid #fecaca;
  border-radius: 8px;
  background: #fef2f2;
  color: #991b1b;
  font-size: 12.5px;
}

.search-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  left: 13px;
  color: #a3a3a3;
  pointer-events: none;
}

.search-input {
  width: 100%;
  height: 40px;
  padding: 0 14px 0 38px;
  border: 1px solid var(--adm-border);
  border-radius: 9px;
  background: var(--adm-surface);
  color: var(--adm-ink);
  font-family: inherit;
  font-size: 13px;
}

.search-input:focus {
  outline: none;
  border-color: var(--accent-primary);
  box-shadow: 0 0 0 2px rgba(119, 147, 124, 0.22);
}

.table-card {
  border: 1px solid var(--adm-border);
  border-radius: 11px;
  background: var(--adm-surface);
  overflow: hidden;
  min-width: 0;
}

.table-scroll {
  overflow-x: auto;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 13px;
}

.data-table th {
  padding: 12px 16px;
  border-bottom: 1px solid var(--adm-border);
  color: var(--adm-muted);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;
}

.data-table td {
  padding: 13px 16px;
  border-bottom: 1px solid var(--adm-border-subtle);
  vertical-align: middle;
}

.data-table tr:last-child td {
  border-bottom: 0;
}

.cell-primary {
  display: block;
  font-weight: 600;
}

.cell-sub {
  display: block;
  margin-top: 2px;
  color: var(--adm-muted);
  font-size: 11.5px;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-variant-numeric: tabular-nums;
}

.empty-cell {
  padding: 36px 16px !important;
  text-align: center;
  color: var(--adm-muted);
}
</style>
