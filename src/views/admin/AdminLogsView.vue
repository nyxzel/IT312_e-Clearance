<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { Search } from 'lucide-vue-next'
import AdminPagination from '@/components/admin/AdminPagination.vue'
import ClearanceStatusPill from '@/components/admin/ClearanceStatusPill.vue'
import { useAdminSummary } from '@/composables/useAdminSummary'
import { hubApi } from '@/services/hubApi'

const { rejectLogs, auditLogs, refreshSummary } = useAdminSummary()

const activeTab = ref('rejects')
const sourceFilter = ref('')
const actionFilter = ref('')
const searchQuery = ref('')
const page = ref(1)
const pageSize = ref(10)

const filteredRejects = computed(() => {
  const term = searchQuery.value.trim().toLowerCase()
  return rejectLogs.value.filter((r) => {
    if (sourceFilter.value && r.source?.toLowerCase() !== sourceFilter.value) return false
    if (!term) return true
    const hay = `${r.source} ${r.batch_file} ${r.record_identifier} ${r.reject_reason}`.toLowerCase()
    return hay.includes(term)
  })
})

const filteredAudits = computed(() => {
  const term = searchQuery.value.trim().toLowerCase()
  return auditLogs.value.filter((a) => {
    if (actionFilter.value && a.action?.toLowerCase() !== actionFilter.value) return false
    if (!term) return true
    const hay = `${a.action} ${a.entity_type} ${a.entity_id} ${a.actor_id}`.toLowerCase()
    return hay.includes(term)
  })
})

const activeRows = computed(() => (activeTab.value === 'rejects' ? filteredRejects.value : filteredAudits.value))

const paginatedRows = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return activeRows.value.slice(start, start + pageSize.value)
})

watch([activeTab, sourceFilter, actionFilter, searchQuery, pageSize], () => {
  page.value = 1
})

function formatDateTime(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })
}

function summarizeValues(values) {
  if (!values || typeof values !== 'object') return '—'
  const entries = Object.entries(values).slice(0, 2)
  if (!entries.length) return '—'
  return entries.map(([k, v]) => `${k}: ${v}`).join(' · ')
}

onMounted(() => {
  refreshSummary()
})
</script>

<template>
  <div class="logs-page">
    <div class="page-head admin-stagger" style="--stagger: 0">
      <div>
        <h1>Logs &amp; Rejects</h1>
        <p>Inspect quarantined import rows and immutable clearance audit events.</p>
      </div>
    </div>

    <div class="controls-row admin-stagger" style="--stagger: 1">
      <div class="tabs" role="tablist">
        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'rejects'"
          @click="activeTab = 'rejects'"
          class="tab-btn"
          :class="{ active: activeTab === 'rejects' }"
        >
          <span>Import Reject Logs</span>
          <span class="tab-count">{{ rejectLogs.length }}</span>
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'audits'"
          @click="activeTab = 'audits'"
          class="tab-btn"
          :class="{ active: activeTab === 'audits' }"
        >
          <span>Audit Trail</span>
          <span class="tab-count">{{ auditLogs.length }}</span>
        </button>
      </div>

      <select
        v-if="activeTab === 'rejects'"
        v-model="sourceFilter"
        aria-label="Filter reject source"
        class="filter-select"
      >
        <option value="">All sources</option>
        <option value="library">Library XML</option>
        <option value="accounting">Accounting CSV</option>
      </select>

      <select
        v-else
        v-model="actionFilter"
        aria-label="Filter audit action"
        class="filter-select"
      >
        <option value="">All actions</option>
        <option value="approve">Approve</option>
        <option value="reject">Reject</option>
        <option value="create">Create</option>
        <option value="update">Update</option>
      </select>
    </div>

    <div class="search-wrap admin-stagger" style="--stagger: 2">
      <Search :size="15" class="search-icon" aria-hidden="true" />
      <input
        v-model="searchQuery"
        type="search"
        :placeholder="activeTab === 'rejects' ? 'Search batch file, record ID, or reason...' : 'Search actor, entity ID, or action...'"
        class="search-input"
      />
    </div>

    <!-- Table -->
    <div class="table-card admin-stagger" style="--stagger: 3">
      <div class="table-scroll">
        <table v-if="activeTab === 'rejects'" class="data-table">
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
            <tr v-if="!paginatedRows.length">
              <td colspan="5" class="empty-cell">No rejected import rows recorded.</td>
            </tr>
            <tr v-for="row in paginatedRows" :key="row.id">
              <td><ClearanceStatusPill :status="row.source" /></td>
              <td class="mono">{{ row.batch_file }}</td>
              <td class="mono">{{ row.record_identifier || '—' }}</td>
              <td class="reason-cell">{{ row.reject_reason }}</td>
              <td class="mono muted-cell">{{ formatDateTime(row.created_at) }}</td>
            </tr>
          </tbody>
        </table>

        <table v-else class="data-table">
          <thead>
            <tr>
              <th>Action</th>
              <th>Entity</th>
              <th>Actor</th>
              <th>Changes</th>
              <th>Timestamp</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!paginatedRows.length">
              <td colspan="5" class="empty-cell">No audit trail entries match the filter.</td>
            </tr>
            <tr v-for="row in paginatedRows" :key="row.id">
              <td><ClearanceStatusPill :status="row.action" /></td>
              <td class="mono">{{ row.entity_type }} #{{ row.entity_id }}</td>
              <td>{{ row.actor_id || row.actor_type || 'system' }}</td>
              <td class="reason-cell">{{ summarizeValues(row.new_values) }}</td>
              <td class="mono muted-cell">{{ formatDateTime(row.created_at) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <AdminPagination
      :total="activeRows.length"
      v-model:page="page"
      v-model:pageSize="pageSize"
    />
  </div>
</template>

<style scoped>
.logs-page {
  display: grid;
  gap: 18px;
  min-width: 0;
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

.controls-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.tabs {
  display: inline-flex;
  gap: 6px;
  padding: 4px;
  border: 1px solid var(--adm-border);
  border-radius: 10px;
  background: var(--adm-surface-muted);
}

.tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 30px;
  padding: 0 11px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--adm-muted);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.tab-btn.active {
  background: var(--adm-surface);
  color: var(--adm-ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.tab-count {
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--adm-border-subtle);
  color: var(--adm-muted);
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
}

.tab-btn.active .tab-count {
  background: var(--accent-primary);
  color: #fff;
}

.filter-select {
  height: 34px;
  padding: 0 11px;
  border: 1px solid var(--adm-border);
  border-radius: 8px;
  background: var(--adm-surface);
  color: var(--adm-ink);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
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

.reason-cell {
  max-width: 360px;
  color: var(--adm-ink);
  font-size: 12.5px;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.muted-cell {
  color: var(--adm-muted);
}

.empty-cell {
  padding: 36px 16px !important;
  text-align: center;
  color: var(--adm-muted);
}
</style>
