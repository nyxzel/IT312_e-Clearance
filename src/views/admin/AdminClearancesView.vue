<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowUpDown, Check, Eye, Search, X } from 'lucide-vue-next'
import AdminPagination from '@/components/admin/AdminPagination.vue'
import ClearanceStatusPill from '@/components/admin/ClearanceStatusPill.vue'
import Sheet from '@/components/ui/Sheet.vue'
import Tooltip from '@/components/ui/Tooltip.vue'
import { useAdminSummary } from '@/composables/useAdminSummary'
import { hubApi } from '@/services/hubApi'

const route = useRoute()
const router = useRouter()
const { students, refreshSummary } = useAdminSummary()

const statusTab = ref(typeof route.query.status === 'string' ? route.query.status : 'all')
const officeFilter = ref(typeof route.query.office === 'string' ? route.query.office : '')
const holdOnly = ref(route.query.hold === '1')
const searchQuery = ref('')
const sortKey = ref('name')
const sortAsc = ref(true)
const page = ref(1)
const pageSize = ref(10)
const selectedStudent = ref(null)
const sheetOpen = ref(false)
const loading = ref(false)

watch(
  () => route.query,
  (q) => {
    statusTab.value = typeof q.status === 'string' ? q.status : 'all'
    officeFilter.value = typeof q.office === 'string' ? q.office : ''
    holdOnly.value = q.hold === '1'
  },
)

const statusCounts = computed(() => {
  const all = students.value.length
  let completed = 0
  let inProgress = 0
  let pending = 0
  let rejected = 0

  for (const s of students.value) {
    const st = s.status?.toLowerCase()
    if (st === 'completed') completed += 1
    else if (st === 'in_progress') inProgress += 1
    else if (st === 'rejected') rejected += 1
    else pending += 1
  }

  return { all, completed, inProgress, pending, rejected }
})

const tabs = computed(() => [
  { key: 'all', label: 'All', count: statusCounts.value.all },
  { key: 'completed', label: 'Completed', count: statusCounts.value.completed },
  { key: 'in_progress', label: 'In progress', count: statusCounts.value.inProgress },
  { key: 'pending', label: 'Pending', count: statusCounts.value.pending },
  { key: 'rejected', label: 'Rejected', count: statusCounts.value.rejected },
])

const filteredStudents = computed(() => {
  const term = searchQuery.value.trim().toLowerCase()
  const list = students.value.filter((s) => {
    if (statusTab.value !== 'all' && s.status?.toLowerCase() !== statusTab.value) return false
    if (holdOnly.value) {
      const hasAnyHold = (s.items || []).some((item) => item.status?.toLowerCase() === 'has_issue')
      if (!hasAnyHold) return false
    }
    if (officeFilter.value) {
      const hasOfficePending = (s.items || []).some(
        (item) =>
          item.office_name?.toLowerCase() === officeFilter.value.toLowerCase() &&
          item.status?.toLowerCase() !== 'cleared',
      )
      if (!hasOfficePending) return false
    }
    if (term) {
      const hay = `${s.student_name || ''} ${s.student_id || ''} ${s.program || ''}`.toLowerCase()
      if (!hay.includes(term)) return false
    }
    return true
  })

  return [...list].sort((a, b) => {
    const dir = sortAsc.value ? 1 : -1
    if (sortKey.value === 'id') {
      return String(a.student_id || '').localeCompare(String(b.student_id || '')) * dir
    }
    if (sortKey.value === 'status') {
      return String(a.status || '').localeCompare(String(b.status || '')) * dir
    }
    return String(a.student_name || '').localeCompare(String(b.student_name || '')) * dir
  })
})

const paginatedStudents = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filteredStudents.value.slice(start, start + pageSize.value)
})

const activeFilters = computed(() => {
  const chips = []
  if (statusTab.value !== 'all') {
    chips.push({ key: 'status', label: `Status: ${statusTab.value.replace('_', ' ')}` })
  }
  if (holdOnly.value) {
    chips.push({ key: 'hold', label: 'Has active hold' })
  }
  if (officeFilter.value) {
    chips.push({ key: 'office', label: `Pending in: ${officeFilter.value}` })
  }
  if (searchQuery.value.trim()) {
    chips.push({ key: 'search', label: `Query: "${searchQuery.value.trim()}"` })
  }
  return chips
})

const selectedRatio = computed(() => {
  const items = selectedStudent.value?.items || []
  if (!items.length) return { cleared: 0, total: 0, percent: 0 }
  const cleared = items.filter((i) => i.status?.toLowerCase() === 'cleared').length
  return { cleared, total: items.length, percent: Math.round((cleared / items.length) * 100) }
})

watch([statusTab, officeFilter, holdOnly, searchQuery, pageSize], () => {
  page.value = 1
})

function syncQueryParams() {
  const query = {}
  if (statusTab.value !== 'all') query.status = statusTab.value
  if (officeFilter.value) query.office = officeFilter.value
  if (holdOnly.value) query.hold = '1'
  router.replace({ query })
}

function selectStatusTab(key) {
  statusTab.value = key
  syncQueryParams()
}

function clearFilter(key) {
  if (key === 'status') statusTab.value = 'all'
  if (key === 'office') officeFilter.value = ''
  if (key === 'hold') holdOnly.value = false
  if (key === 'search') searchQuery.value = ''
  syncQueryParams()
}

function clearAllFilters() {
  statusTab.value = 'all'
  officeFilter.value = ''
  holdOnly.value = false
  searchQuery.value = ''
  syncQueryParams()
}

function initialsOf(name) {
  const clean = String(name || '').replace(/,/g, ' ').trim()
  const parts = clean.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return (parts[0]?.slice(0, 2) || 'ST').toUpperCase()
}

function sortedItemsOf(student) {
  return [...(student?.items || [])].sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0))
}

function itemDotTone(status) {
  const s = status?.toLowerCase()
  if (s === 'cleared') return 'cleared'
  if (s === 'has_issue') return 'hold'
  return 'pending'
}

function itemTooltipText(item) {
  const label =
    item.status?.toLowerCase() === 'cleared'
      ? 'Cleared'
      : item.status?.toLowerCase() === 'has_issue'
        ? 'On hold'
        : 'Pending'
  return `${item.office_name}: ${label}`
}

function clearedCount(student) {
  const items = student.items || []
  return items.filter((i) => i.status?.toLowerCase() === 'cleared').length
}

function toggleSort(key) {
  if (sortKey.value === key) {
    sortAsc.value = !sortAsc.value
  } else {
    sortKey.value = key
    sortAsc.value = true
  }
}

function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-PH', { dateStyle: 'medium' })
}

async function openInspection(student) {
  selectedStudent.value = student
  sheetOpen.value = true
  try {
    const fresh = await hubApi.getStudentClearance(student.student_id)
    if (fresh && fresh.student_id) selectedStudent.value = fresh
  } catch {
    // Keep table snapshot if detail call fails
  }
}

onMounted(async () => {
  loading.value = true
  await refreshSummary()
  loading.value = false
})
</script>

<template>
  <div class="clearances-page">
    <div class="page-head admin-stagger" style="--stagger: 0">
      <div>
        <h1>Clearances</h1>
        <p>{{ students.length }} students across 4 DNSC offices &middot; Read-only inspection</p>
      </div>
    </div>

    <!-- Tabs & Utility Controls -->
    <div class="controls-row admin-stagger" style="--stagger: 1">
      <div class="status-tabs" role="tablist" aria-label="Clearance status filter">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          role="tab"
          :aria-selected="statusTab === tab.key"
          @click="selectStatusTab(tab.key)"
          class="tab-btn"
          :class="{ active: statusTab === tab.key }"
        >
          <span>{{ tab.label }}</span>
          <span class="tab-count">{{ tab.count }}</span>
        </button>
      </div>

      <div class="right-controls">
        <select
          v-model="officeFilter"
          @change="syncQueryParams"
          aria-label="Filter by office with pending items"
          class="office-select"
        >
          <option value="">All offices</option>
          <option value="Registrar">Registrar (uncleared)</option>
          <option value="Library">Library (uncleared)</option>
          <option value="Accounting">Accounting (uncleared)</option>
          <option value="Student Affairs">Student Affairs (uncleared)</option>
        </select>

        <button type="button" @click="toggleSort(sortKey)" class="sort-btn">
          <ArrowUpDown :size="13" />
          <span>Sort: {{ sortKey }} {{ sortAsc ? '↑' : '↓' }}</span>
        </button>
      </div>
    </div>

    <!-- Search Bar -->
    <div class="search-wrap admin-stagger" style="--stagger: 2">
      <Search :size="15" class="search-icon" aria-hidden="true" />
      <input
        v-model="searchQuery"
        type="search"
        placeholder="Search by student name, ID, or program..."
        class="search-input"
      />
    </div>

    <!-- Active Filter Chips -->
    <TransitionGroup v-if="activeFilters.length" name="chip" tag="div" class="chips-row">
      <span v-for="chip in activeFilters" :key="chip.key" class="filter-chip">
        <span>{{ chip.label }}</span>
        <button type="button" @click="clearFilter(chip.key)" :aria-label="`Remove ${chip.label}`">
          <X :size="12" />
        </button>
      </span>
      <button key="clear-all" type="button" @click="clearAllFilters" class="clear-all-btn">Clear all</button>
      <span key="count" class="result-count">{{ filteredStudents.length }} of {{ students.length }} students</span>
    </TransitionGroup>

    <!-- Table Card -->
    <div class="table-card admin-stagger" style="--stagger: 3">
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>
                <button type="button" @click="toggleSort('name')" class="th-sort">Student</button>
              </th>
              <th>Program</th>
              <th>Enrollment</th>
              <th>Office Sign-offs</th>
              <th>
                <button type="button" @click="toggleSort('status')" class="th-sort">Status</button>
              </th>
              <th>Completed</th>
              <th class="col-action">Inspect</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading && !students.length">
              <td colspan="7" class="empty-cell">Loading student clearances...</td>
            </tr>
            <tr v-else-if="!paginatedStudents.length">
              <td colspan="7" class="empty-cell">No students match the current filters.</td>
            </tr>
            <tr
              v-for="student in paginatedStudents"
              :key="student.id || student.student_id"
              @click="openInspection(student)"
              class="data-row"
            >
              <td>
                <div class="student-cell">
                  <span
                    class="student-avatar"
                    :class="{ cleared: student.status?.toLowerCase() === 'completed' }"
                  >
                    {{ initialsOf(student.student_name) }}
                  </span>
                  <div>
                    <strong class="cell-primary">{{ student.student_name }}</strong>
                    <small class="cell-sub mono">{{ student.student_id }}</small>
                  </div>
                </div>
              </td>
              <td>{{ student.program || '—' }} &middot; Yr {{ student.year_level || '—' }}</td>
              <td><ClearanceStatusPill :status="student.student_status" /></td>
              <td>
                <div class="dots-cell">
                  <div class="office-dots">
                    <Tooltip
                      v-for="item in sortedItemsOf(student)"
                      :key="item.id || item.office_name"
                      :text="itemTooltipText(item)"
                    >
                      <span class="mini-dot" :class="itemDotTone(item.status)"></span>
                    </Tooltip>
                  </div>
                  <span class="ratio-text mono">{{ clearedCount(student) }}/{{ (student.items || []).length }}</span>
                </div>
              </td>
              <td><ClearanceStatusPill :status="student.status" /></td>
              <td class="mono muted-cell">{{ formatDate(student.date_completed) }}</td>
              <td class="col-action">
                <button
                  type="button"
                  @click.stop="openInspection(student)"
                  aria-label="Inspect clearance details"
                  class="inspect-btn"
                >
                  <Eye :size="14" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <AdminPagination
      :total="filteredStudents.length"
      v-model:page="page"
      v-model:pageSize="pageSize"
    />

    <!-- Slide-Over Shadcn/Reka-UI Sheet Drawer -->
    <Sheet
      v-model:open="sheetOpen"
      :title="selectedStudent?.student_name || 'Student Clearance'"
      :description="
        selectedStudent
          ? `${selectedStudent.student_id} · ${selectedStudent.program || '—'} Year ${selectedStudent.year_level || '—'}`
          : ''
      "
    >
      <div v-if="selectedStudent" class="sheet-stack">
        <div class="sheet-summary">
          <div class="sheet-meta-row">
            <span>Overall Status</span>
            <ClearanceStatusPill :status="selectedStudent.status" />
          </div>
          <div class="sheet-progress-head">
            <span>Sign-off completion</span>
            <strong class="mono">{{ selectedRatio.cleared }} of {{ selectedRatio.total }} ({{ selectedRatio.percent }}%)</strong>
          </div>
          <div class="sheet-track">
            <span :style="{ width: `${selectedRatio.percent}%` }"></span>
          </div>
        </div>

        <div class="sheet-offices">
          <p class="sheet-section-label">Office Breakdown</p>
          <ul class="sheet-items">
            <li v-for="item in sortedItemsOf(selectedStudent)" :key="item.id" class="sheet-item">
              <div class="sheet-item-top">
                <div class="sheet-item-title">
                  <span class="sheet-dot" :class="itemDotTone(item.status)">
                    <Check v-if="itemDotTone(item.status) === 'cleared'" :size="11" />
                  </span>
                  <strong>{{ item.office_name }}</strong>
                </div>
                <ClearanceStatusPill :status="item.status" />
              </div>
              <p class="sheet-remarks">{{ item.remarks || 'No remarks recorded' }}</p>
              <div class="sheet-item-foot">
                <span v-if="Number(item.amount_due || 0) > 0" class="amount-tag mono">
                  Balance: Php {{ Number(item.amount_due).toFixed(2) }}
                </span>
                <span v-else class="foot-muted">No balance due</span>
                <span v-if="item.cleared_at" class="foot-muted mono">{{ formatDate(item.cleared_at) }}</span>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </Sheet>
  </div>
</template>

<style scoped>
.clearances-page {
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
  min-width: 0;
}

.status-tabs {
  display: flex;
  flex-wrap: nowrap;
  max-width: 100%;
  overflow-x: auto;
  scrollbar-width: none;
  gap: 6px;
  padding: 4px;
  border: 1px solid var(--adm-border);
  border-radius: 10px;
  background: var(--adm-surface-muted);
}

.status-tabs::-webkit-scrollbar {
  display: none;
}

.tab-btn {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 7px;
  height: 30px;
  padding: 0 10px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--adm-muted);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: color 0.15s ease, background 0.15s ease;
}

@media (min-width: 640px) {
  .status-tabs {
    flex-wrap: wrap;
  }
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

.right-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.office-select,
.sort-btn {
  height: 34px;
  padding: 0 11px;
  border: 1px solid var(--adm-border);
  border-radius: 8px;
  background: var(--adm-surface);
  color: var(--adm-ink);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.sort-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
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
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.search-input:focus {
  outline: none;
  border-color: var(--accent-primary);
  box-shadow: 0 0 0 2px rgba(119, 147, 124, 0.22);
}

.chips-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.filter-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border: 1px solid var(--accent-border);
  border-radius: 999px;
  background: var(--accent-tint);
  color: var(--accent-ink);
  font-size: 11.5px;
  font-weight: 600;
}

.filter-chip button {
  display: grid;
  place-items: center;
  border: 0;
  padding: 0;
  background: transparent;
  color: var(--accent-ink);
  cursor: pointer;
}

.clear-all-btn {
  border: 0;
  background: transparent;
  color: #b91c1c;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.result-count {
  margin-left: auto;
  color: var(--landing-muted);
  font-size: 12px;
}

.chip-enter-active,
.chip-leave-active {
  transition: opacity 0.16s ease, transform 0.16s var(--ease-emerge);
}

.chip-enter-from,
.chip-leave-to {
  opacity: 0;
  transform: scale(0.94);
}

.table-card {
  border: 1px solid var(--adm-border);
  border-radius: 12px;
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

.th-sort {
  border: 0;
  padding: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
  text-transform: inherit;
  cursor: pointer;
}

.data-table td {
  padding: 13px 16px;
  border-bottom: 1px solid var(--adm-border-subtle);
  vertical-align: middle;
  white-space: nowrap;
}

.data-row {
  cursor: pointer;
  transition: background 0.14s ease;
}

.data-row:hover {
  background: var(--adm-surface-hover);
}

.data-row:last-child td {
  border-bottom: 0;
}

.student-cell {
  display: flex;
  align-items: center;
  gap: 11px;
}

.student-avatar {
  display: grid;
  flex: none;
  width: 30px;
  height: 30px;
  place-items: center;
  border-radius: 50%;
  background: var(--adm-surface-muted);
  color: var(--adm-muted);
  font-size: 10.5px;
  font-weight: 700;
}

.student-avatar.cleared {
  background: var(--accent-tint);
  color: var(--accent-ink);
}

.cell-primary {
  display: block;
  font-weight: 600;
  color: var(--adm-ink);
}

.cell-sub {
  display: block;
  margin-top: 2px;
  color: var(--adm-muted);
  font-size: 11.5px;
}

.dots-cell {
  display: inline-flex;
  align-items: center;
  gap: 9px;
}

.office-dots {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.mini-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #d4d4d4;
  cursor: help;
}

.mini-dot.cleared {
  background: var(--accent-primary);
}

.mini-dot.hold {
  background: #dc2626;
}

.mini-dot.pending {
  background: #d4d4d4;
}

.ratio-text {
  color: var(--landing-muted);
  font-size: 11.5px;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-variant-numeric: tabular-nums;
}

.muted-cell {
  color: #666;
  font-size: 12px;
}

.col-action {
  text-align: right;
}

.inspect-btn {
  display: inline-grid;
  width: 28px;
  height: 28px;
  place-items: center;
  border: 1px solid var(--adm-border);
  border-radius: 7px;
  background: var(--adm-surface);
  color: var(--adm-muted);
  cursor: pointer;
}

.inspect-btn:hover {
  color: var(--accent-primary);
  border-color: var(--accent-border);
}

.empty-cell {
  padding: 36px 16px !important;
  text-align: center;
  color: var(--adm-muted);
}

/* Sheet Contents */
.sheet-stack {
  display: grid;
  gap: 22px;
}

.sheet-summary {
  padding: 14px 16px;
  border: 1px solid var(--adm-border);
  border-radius: 10px;
  background: var(--adm-surface-muted);
  display: grid;
  gap: 10px;
}

.sheet-meta-row,
.sheet-progress-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--adm-muted);
}

.sheet-track {
  height: 6px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--adm-border);
}

.sheet-track span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--accent-primary);
  transition: width 0.4s var(--ease-emerge);
}

.sheet-section-label {
  margin: 0 0 10px;
  color: var(--adm-muted);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.sheet-items {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 10px;
}

.sheet-item {
  padding: 13px 14px;
  border: 1px solid var(--adm-border);
  border-radius: 10px;
  background: var(--adm-surface);
  display: grid;
  gap: 6px;
}

.sheet-item-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.sheet-item-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13.5px;
}

.sheet-dot {
  display: grid;
  width: 18px;
  height: 18px;
  place-items: center;
  border-radius: 50%;
  background: #f0f0f0;
  color: #777;
}

.sheet-dot.cleared {
  background: var(--accent-tint);
  color: var(--accent-primary);
}

.sheet-dot.hold {
  background: #fef2f2;
  border: 1px solid #fecaca;
}

.sheet-remarks {
  margin: 0;
  color: var(--adm-muted);
  font-size: 12px;
  line-height: 1.5;
}

.sheet-item-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 4px;
  font-size: 11px;
}

.amount-tag {
  color: #991b1b;
  font-weight: 600;
}

.foot-muted {
  color: var(--landing-muted);
}
</style>
