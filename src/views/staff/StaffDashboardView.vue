<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  ClipboardList,
  Eye,
  Loader2,
  LogOut,
  Menu,
  Moon,
  PanelLeft,
  QrCode,
  RefreshCw,
  Search,
  ShieldAlert,
  Sun,
  X,
} from 'lucide-vue-next'
import AdminPagination from '@/components/admin/AdminPagination.vue'
import ClearanceStatusPill from '@/components/admin/ClearanceStatusPill.vue'
import ClearanceMark from '@/components/ClearanceMark.vue'
import Sheet from '@/components/ui/Sheet.vue'
import Tooltip from '@/components/ui/Tooltip.vue'
import { extractApiError } from '@/services/api'
import { hubApi } from '@/services/hubApi'
import { useAuthStore } from '@/stores/auth'

const THEME_KEY = 'dnsc_admin_theme'

const auth = useAuthStore()
const router = useRouter()

// Shell & navigation state
const sidebarCollapsed = ref(false)
const mobileMenuOpen = ref(false)
const isDark = ref(false)
const activeSection = ref('queue') // 'queue' | 'holds'

// Data & filter state
const students = ref([])
const holdSummary = ref(null)
const loading = ref(false)
const loadError = ref('')
const statusTab = ref('all') // 'all' | 'cleared' | 'has_issue' | 'pending'
const overallStatusFilter = ref('') // '' | 'completed' | 'in_progress' | 'pending'
const officeFilter = ref('')
const searchQuery = ref('')
const sortKey = ref('name')
const sortAsc = ref(true)
const page = ref(1)
const pageSize = ref(10)
const tabCounts = ref({ all: 0, cleared: 0, has_issue: 0, pending: 0 })

// Slide-over inspection & action drawer state
const sheetOpen = ref(false)
const selectedStudent = ref(null)
const actionMode = ref('clear') // 'clear' | 'hold'
const clearRemarks = ref('')
const holdRemarks = ref('')
const holdAmount = ref('0.00')
const submitting = ref(false)
const actionFeedback = ref(null) // { type: 'ok' | 'err', text: string }

let searchDebounceTimer = null

const normalizedAssignedOffices = computed(() => {
  const raw = auth.assignedOffices
  if (!Array.isArray(raw)) return []
  return raw
    .map((entry) => (typeof entry === 'string' ? entry : entry?.name || entry?.office_name || ''))
    .map((s) => s.trim())
    .filter(Boolean)
})

const activeOfficeLabel = computed(() => {
  if (officeFilter.value) return officeFilter.value
  if (normalizedAssignedOffices.value.length === 1) return normalizedAssignedOffices.value[0]
  if (normalizedAssignedOffices.value.length > 1) return normalizedAssignedOffices.value.join(', ')
  return 'Assigned Office'
})

const userInitials = computed(() => {
  const parts = (auth.fullName || auth.user?.username || 'ST').trim().split(/\s+/)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return (parts[0]?.slice(0, 2) || 'ST').toUpperCase()
})

function normalizeOfficeName(name) {
  return String(name || '').trim().toLowerCase()
}

function getScopedItem(student) {
  const items = student?.items || []
  if (!items.length) return null

  if (officeFilter.value) {
    const target = normalizeOfficeName(officeFilter.value)
    const exact = items.find((i) => normalizeOfficeName(i.office_name) === target)
    if (exact) return exact
  }

  if (normalizedAssignedOffices.value.length) {
    const allowed = new Set(normalizedAssignedOffices.value.map(normalizeOfficeName))
    const match = items.find((i) => allowed.has(normalizeOfficeName(i.office_name)))
    if (match) return match
  }

  return items[0]
}

function sortedItemsOf(student) {
  return [...(student?.items || [])].sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0))
}

function itemDotTone(status) {
  const s = String(status || '').toLowerCase()
  if (s === 'cleared') return 'cleared'
  if (s === 'has_issue') return 'hold'
  return 'pending'
}

function itemTooltipText(item) {
  const s = String(item?.status || '').toLowerCase()
  const label = s === 'cleared' ? 'Cleared' : s === 'has_issue' ? 'On hold' : 'Pending'
  return `${item.office_name}: ${label}`
}

function initialsOf(name) {
  const clean = String(name || '').replace(/,/g, ' ').trim()
  const parts = clean.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return (parts[0]?.slice(0, 2) || 'ST').toUpperCase()
}

function formatPhp(amount) {
  const num = Number(amount || 0)
  return `Php ${Number.isFinite(num) ? num.toFixed(2) : '0.00'}`
}

function formatDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? String(iso) : d.toLocaleDateString('en-PH', { dateStyle: 'medium' })
}

function extractArrayPayload(payload) {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.results)) return payload.results
  if (Array.isArray(payload?.students)) return payload.students
  if (Array.isArray(payload?.data)) return payload.data
  return []
}

function computeOfficeCounts(list) {
  let cleared = 0
  let hasIssue = 0
  let pending = 0

  for (const s of list) {
    const st = String(getScopedItem(s)?.status || '').toLowerCase()
    if (st === 'cleared') cleared += 1
    else if (st === 'has_issue') hasIssue += 1
    else pending += 1
  }

  return { all: list.length, cleared, has_issue: hasIssue, pending }
}

const displayedStudents = computed(() => {
  const term = searchQuery.value.trim().toLowerCase()
  const filtered = students.value.filter((s) => {
    const item = getScopedItem(s)
    const itemStatus = String(item?.status || '').toLowerCase()
    if (statusTab.value !== 'all' && itemStatus !== statusTab.value) return false
    if (overallStatusFilter.value && String(s.status || '').toLowerCase() !== overallStatusFilter.value) {
      return false
    }
    if (term) {
      const hay = `${s.student_name || ''} ${s.student_id || ''} ${s.program || ''} ${item?.remarks || ''}`.toLowerCase()
      if (!hay.includes(term)) return false
    }
    return true
  })

  return [...filtered].sort((a, b) => {
    const dir = sortAsc.value ? 1 : -1
    if (sortKey.value === 'id') {
      return String(a.student_id || '').localeCompare(String(b.student_id || '')) * dir
    }
    if (sortKey.value === 'status') {
      const sa = String(getScopedItem(a)?.status || '')
      const sb = String(getScopedItem(b)?.status || '')
      return sa.localeCompare(sb) * dir
    }
    return String(a.student_name || '').localeCompare(String(b.student_name || '')) * dir
  })
})

const paginatedStudents = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return displayedStudents.value.slice(start, start + pageSize.value)
})

const derivedOfficeHolds = computed(() => {
  return students.value
    .map((s) => ({ student: s, item: getScopedItem(s) }))
    .filter(({ item }) => String(item?.status || '').toLowerCase() === 'has_issue')
})

const holdRows = computed(() => {
  if (derivedOfficeHolds.value.length) return derivedOfficeHolds.value

  // Fallback if holdSummary carries raw hold entries before students finish loading
  const rawList =
    holdSummary.value?.holds ||
    holdSummary.value?.students ||
    holdSummary.value?.items ||
    holdSummary.value?.results ||
    []
  if (!Array.isArray(rawList)) return []
  return rawList.map((entry) => ({
    student: {
      id: entry.student_pk || entry.id || entry.student_id,
      student_id: entry.student_id || '—',
      student_name: entry.student_name || entry.name || 'Student',
      program: entry.program || '',
      year_level: entry.year_level || '',
      items: [],
    },
    item: {
      id: entry.item_id || entry.clearance_item_id || entry.id,
      office_name: entry.office_name || entry.office || activeOfficeLabel.value,
      status: 'has_issue',
      remarks: entry.remarks || entry.reason || 'Hold placed',
      amount_due: entry.amount_due || '0.00',
    },
  }))
})

const activeHoldCount = computed(() => {
  if (derivedOfficeHolds.value.length) return derivedOfficeHolds.value.length
  return holdSummary.value?.total_holds ?? 0
})

const officeCompletionPercent = computed(() => {
  const total = tabCounts.value.all
  if (!total) return 0
  return Math.round((tabCounts.value.cleared / total) * 100)
})

const totalHoldBalance = computed(() => {
  return derivedOfficeHolds.value.reduce((sum, { item }) => sum + Number(item?.amount_due || 0), 0)
})

const kpiCards = computed(() => [
  {
    label: 'Assigned Queue',
    value: tabCounts.value.all,
    badge: activeOfficeLabel.value,
    warn: false,
    footTitle: 'Students in office scope',
    footSub: 'Synced from Registrar masterlist',
    tab: 'all',
  },
  {
    label: 'Cleared by Office',
    value: tabCounts.value.cleared,
    badge: `${officeCompletionPercent.value}%`,
    warn: false,
    footTitle: 'Signed off requirements',
    footSub: 'Marked CLEARED by staff',
    tab: 'cleared',
  },
  {
    label: 'Pending Sign-Off',
    value: tabCounts.value.pending,
    badge: tabCounts.value.pending > 0 ? 'Awaiting' : 'Done',
    warn: false,
    footTitle: 'Awaiting review',
    footSub: 'Ready to clear or flag hold',
    tab: 'pending',
  },
  {
    label: 'Students on HOLD',
    value: activeHoldCount.value,
    badge: activeHoldCount.value > 0 ? 'Attention' : 'Clear',
    warn: activeHoldCount.value > 0,
    footTitle: activeHoldCount.value > 0 ? `${formatPhp(totalHoldBalance.value)} total due` : 'Zero active holds',
    footSub: 'Daily HOLD summary (R2)',
    tab: 'has_issue',
  },
])

const tabs = computed(() => [
  { key: 'all', label: 'All', count: tabCounts.value.all },
  { key: 'pending', label: 'Pending', count: tabCounts.value.pending },
  { key: 'has_issue', label: 'On Hold', count: tabCounts.value.has_issue },
  { key: 'cleared', label: 'Cleared', count: tabCounts.value.cleared },
])

const selectedScopedItem = computed(() => getScopedItem(selectedStudent.value))

const selectedOverallRatio = computed(() => {
  const items = selectedStudent.value?.items || []
  if (!items.length) return { cleared: 0, total: 0, percent: 0 }
  const cleared = items.filter((i) => String(i.status || '').toLowerCase() === 'cleared').length
  return { cleared, total: items.length, percent: Math.round((cleared / items.length) * 100) }
})

const navItems = computed(() => [
  { key: 'queue', label: 'Sign-Off Queue', icon: ClipboardList, badge: tabCounts.value.pending || null },
  {
    key: 'holds',
    label: 'Daily HOLD Summary',
    icon: AlertTriangle,
    badge: activeHoldCount.value || null,
    warn: activeHoldCount.value > 0,
  },
])

watch([statusTab, overallStatusFilter, officeFilter, searchQuery, pageSize], () => {
  page.value = 1
})

function toggleSort(key) {
  if (sortKey.value === key) {
    sortAsc.value = !sortAsc.value
  } else {
    sortKey.value = key
    sortAsc.value = true
  }
}

function selectKpiCard(tabKey) {
  activeSection.value = tabKey === 'has_issue' ? 'holds' : 'queue'
  statusTab.value = tabKey
}

function buildStudentQuery() {
  const params = {}
  if (overallStatusFilter.value) params.status = overallStatusFilter.value
  if (officeFilter.value) params.office = officeFilter.value
  else if (normalizedAssignedOffices.value.length === 1) params.office = normalizedAssignedOffices.value[0]
  if (statusTab.value !== 'all') params.office_status = statusTab.value
  if (searchQuery.value.trim()) params.search = searchQuery.value.trim()
  return params
}

async function refreshData() {
  loading.value = true
  loadError.value = ''

  try {
    // Always fetch office-scoped baseline so KPI & tab counts stay accurate alongside active filters
    const baseQuery = {}
    if (officeFilter.value) baseQuery.office = officeFilter.value
    else if (normalizedAssignedOffices.value.length === 1) baseQuery.office = normalizedAssignedOffices.value[0]

    const [studentsRes, holdsRes] = await Promise.allSettled([
      hubApi.getStudents(baseQuery),
      hubApi.getHoldSummary(),
    ])

    if (studentsRes.status === 'fulfilled') {
      const list = extractArrayPayload(studentsRes.value)
      students.value = list
      tabCounts.value = computeOfficeCounts(list)
    } else {
      loadError.value = extractApiError(studentsRes.reason, 'Failed to load assigned student clearances.')
    }

    if (holdsRes.status === 'fulfilled') {
      holdSummary.value = holdsRes.value
    }
  } finally {
    loading.value = false
  }
}

async function applyBackendFilterCheck() {
  // Exercises hubApi.getStudents({ status, office, office_status, search }) when explicit search/filters change
  if (!searchQuery.value.trim() && !overallStatusFilter.value && statusTab.value === 'all') {
    await refreshData()
    return
  }
  loading.value = true
  loadError.value = ''
  try {
    const res = await hubApi.getStudents(buildStudentQuery())
    const list = extractArrayPayload(res)
    if (statusTab.value === 'all' && !searchQuery.value.trim() && !overallStatusFilter.value) {
      students.value = list
      tabCounts.value = computeOfficeCounts(list)
    } else if (list.length) {
      // Merge updated records into local snapshot so counts remain intact
      const byId = new Map(students.value.map((s) => [s.student_id || s.id, s]))
      for (const row of list) byId.set(row.student_id || row.id, row)
      students.value = Array.from(byId.values())
    }
  } catch (err) {
    loadError.value = extractApiError(err, 'Unable to filter students.')
  } finally {
    loading.value = false
  }
}

watch(searchQuery, () => {
  clearTimeout(searchDebounceTimer)
  searchDebounceTimer = setTimeout(() => {
    if (searchQuery.value.trim()) applyBackendFilterCheck()
  }, 350)
})

function openActionDrawer(student, preferredMode = null) {
  selectedStudent.value = student
  const item = getScopedItem(student)
  const itemStatus = String(item?.status || '').toLowerCase()

  actionMode.value = preferredMode || (itemStatus === 'has_issue' ? 'clear' : 'clear')
  clearRemarks.value = itemStatus === 'cleared' ? item?.remarks || '' : 'Signed off by office staff.'
  holdRemarks.value = itemStatus === 'has_issue' ? item?.remarks || '' : ''
  holdAmount.value = Number(item?.amount_due || 0).toFixed(2)
  actionFeedback.value = null
  sheetOpen.value = true
}

function syncSelectedStudentSnapshot() {
  if (!selectedStudent.value) return
  const targetKey = selectedStudent.value.student_id || selectedStudent.value.id
  const updated = students.value.find((s) => (s.student_id || s.id) === targetKey)
  if (updated) selectedStudent.value = updated
}

async function submitClear() {
  const item = selectedScopedItem.value
  const itemId = item?.id ?? item?.item_id
  if (!itemId) {
    actionFeedback.value = { type: 'err', text: 'No assignable clearance item ID found for your office.' }
    return
  }

  submitting.value = true
  actionFeedback.value = null
  try {
    const remarks = clearRemarks.value.trim() || 'Signed off by office staff.'
    await hubApi.clearItem(itemId, remarks)
    await refreshData()
    syncSelectedStudentSnapshot()
    actionFeedback.value = {
      type: 'ok',
      text: `${selectedStudent.value?.student_name || 'Student'} marked CLEARED for ${item.office_name || activeOfficeLabel.value}.`,
    }
  } catch (err) {
    actionFeedback.value = { type: 'err', text: extractApiError(err, 'Failed to clear student item.') }
  } finally {
    submitting.value = false
  }
}

async function submitHold() {
  const item = selectedScopedItem.value
  const itemId = item?.id ?? item?.item_id
  if (!itemId) {
    actionFeedback.value = { type: 'err', text: 'No assignable clearance item ID found for your office.' }
    return
  }

  const remarks = holdRemarks.value.trim()
  if (!remarks) {
    actionFeedback.value = { type: 'err', text: 'Remarks are required when placing a HOLD.' }
    return
  }

  const parsedAmount = Number(holdAmount.value === '' ? 0 : holdAmount.value)
  if (!Number.isFinite(parsedAmount) || parsedAmount < 0) {
    actionFeedback.value = { type: 'err', text: 'Amount due must be 0.00 or a positive number.' }
    return
  }

  submitting.value = true
  actionFeedback.value = null
  try {
    await hubApi.placeHold(itemId, remarks, parsedAmount.toFixed(2))
    await refreshData()
    syncSelectedStudentSnapshot()
    actionFeedback.value = {
      type: 'ok',
      text: `HOLD placed for ${selectedStudent.value?.student_name || 'Student'} (${formatPhp(parsedAmount)}).`,
    }
  } catch (err) {
    actionFeedback.value = { type: 'err', text: extractApiError(err, 'Failed to place hold on student item.') }
  } finally {
    submitting.value = false
  }
}

function applyThemeClass(dark) {
  isDark.value = dark
  document.documentElement.classList.toggle('dark', dark)
}

function toggleTheme() {
  const next = !isDark.value
  applyThemeClass(next)
  try {
    localStorage.setItem(THEME_KEY, next ? 'dark' : 'light')
  } catch {
    // Ignore storage quota errors
  }
}

async function handleLogout() {
  await auth.logout()
  router.push({ name: 'login' })
}

function handleKeydown(event) {
  if (event.key === 'Escape') mobileMenuOpen.value = false
}

onMounted(() => {
  try {
    if (localStorage.getItem(THEME_KEY) === 'dark') applyThemeClass(true)
  } catch {
    // Default to light mode
  }
  refreshData()
  document.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  clearTimeout(searchDebounceTimer)
  document.removeEventListener('keydown', handleKeydown)
  document.documentElement.classList.remove('dark')
})
</script>

<template>
  <div class="staff-shell" :class="{ 'is-collapsed': sidebarCollapsed }">
    <div v-if="mobileMenuOpen" class="mobile-backdrop" @click="mobileMenuOpen = false"></div>

    <!-- Left Sidebar (Dashboard-01 Pattern) -->
    <aside class="sidebar" :class="{ 'is-open': mobileMenuOpen }" aria-label="Staff navigation">
      <div class="sidebar-top">
        <RouterLink to="/" class="workspace-brand" @click="mobileMenuOpen = false">
          <span class="brand-badge">
            <ClearanceMark class="brand-mark" core-fill="var(--adm-btn-bg)" />
          </span>
          <span v-if="!sidebarCollapsed" class="brand-copy">
            <strong>DNSC e-Clearance</strong>
            <small>{{ activeOfficeLabel }}</small>
          </span>
        </RouterLink>

        <button
          type="button"
          @click="sidebarCollapsed = !sidebarCollapsed"
          :aria-label="sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
          class="collapse-btn desktop-only"
        >
          <PanelLeft :size="15" />
        </button>

        <button
          type="button"
          @click="mobileMenuOpen = false"
          aria-label="Close navigation"
          class="collapse-btn mobile-only"
        >
          <X :size="16" />
        </button>
      </div>

      <nav class="sidebar-nav">
        <div class="nav-group">
          <p v-if="!sidebarCollapsed" class="group-label">OFFICE PORTAL</p>
          <button
            v-for="item in navItems"
            :key="item.key"
            type="button"
            class="nav-item"
            :class="{ active: activeSection === item.key }"
            :title="sidebarCollapsed ? item.label : undefined"
            @click="activeSection = item.key; mobileMenuOpen = false"
          >
            <component :is="item.icon" :size="16" class="nav-icon" />
            <span v-if="!sidebarCollapsed" class="nav-label">{{ item.label }}</span>
            <span
              v-if="!sidebarCollapsed && item.badge"
              class="nav-badge"
              :class="{ warn: item.warn }"
            >
              {{ item.badge }}
            </span>
          </button>
        </div>

        <div class="nav-group">
          <p v-if="!sidebarCollapsed" class="group-label">TOOLS</p>
          <RouterLink
            to="/verify"
            class="nav-item"
            :title="sidebarCollapsed ? 'Verify QR Slip' : undefined"
            @click="mobileMenuOpen = false"
          >
            <QrCode :size="16" class="nav-icon" />
            <span v-if="!sidebarCollapsed" class="nav-label">Verify QR Slip</span>
          </RouterLink>
        </div>
      </nav>

      <div class="sidebar-footer">
        <div v-if="!sidebarCollapsed" class="progress-widget">
          <div class="widget-head">
            <span>Office sign-off</span>
            <strong>{{ officeCompletionPercent }}%</strong>
          </div>
          <div class="widget-track">
            <span :style="{ width: `${officeCompletionPercent}%` }"></span>
          </div>
          <p class="widget-sub">
            {{ tabCounts.cleared }} of {{ tabCounts.all }} cleared
            <template v-if="activeHoldCount > 0"> &middot; {{ activeHoldCount }} on hold</template>
          </p>
        </div>

        <div class="user-strip">
          <span class="user-avatar" :title="auth.fullName">{{ userInitials }}</span>
          <div v-if="!sidebarCollapsed" class="user-meta">
            <strong>{{ auth.fullName }}</strong>
            <small>{{ activeOfficeLabel }}</small>
          </div>
          <button
            type="button"
            @click="handleLogout"
            aria-label="Sign out"
            title="Sign out"
            class="logout-btn"
          >
            <LogOut :size="14" />
          </button>
        </div>
      </div>
    </aside>

    <!-- Main Dashboard-01 Inset Surface -->
    <div class="inset-wrapper">
      <div class="workspace-inset">
        <header class="topbar">
          <div class="topbar-left">
            <button
              type="button"
              @click="mobileMenuOpen = true"
              aria-label="Open menu"
              class="mobile-menu-btn mobile-only"
            >
              <Menu :size="18" />
            </button>

            <nav class="breadcrumb" aria-label="Breadcrumb">
              <span class="crumb-prefix">Staff Portal</span>
              <span class="crumb-sep crumb-prefix">/</span>
              <strong>{{ activeSection === 'holds' ? 'Daily HOLD Summary' : 'Sign-Off Queue' }}</strong>
            </nav>
          </div>

          <div class="topbar-actions">
            <span v-if="normalizedAssignedOffices.length" class="office-chip">
              <Building2 :size="13" />
              <span>{{ activeOfficeLabel }}</span>
            </span>

            <button
              type="button"
              @click="refreshData"
              :disabled="loading"
              class="btn-outline"
              title="Refresh clearances"
            >
              <RefreshCw :size="14" :class="{ 'animate-spin': loading }" />
              <span class="btn-label">Refresh</span>
            </button>

            <button
              type="button"
              @click="toggleTheme"
              :aria-label="isDark ? 'Switch to light theme' : 'Switch to dark theme'"
              :title="isDark ? 'Light mode' : 'Dark mode'"
              class="icon-btn"
            >
              <Sun v-if="isDark" :size="15" />
              <Moon v-else :size="15" />
            </button>
          </div>
        </header>

        <main class="page-content">
          <div class="content-container">
            <div class="staff-page">
              <!-- Page Header -->
              <div class="page-head admin-stagger" style="--stagger: 0">
                <div>
                  <h1>
                    {{ activeSection === 'holds' ? 'Daily HOLD Summary' : 'Office Sign-Off Dashboard' }}
                  </h1>
                  <p>
                    Signed in as <strong class="mono">{{ auth.user?.username || 'staff' }}</strong>
                    &middot; Scoped to <strong>{{ activeOfficeLabel }}</strong>
                  </p>
                </div>

                <div class="head-switch">
                  <button
                    type="button"
                    class="switch-pill"
                    :class="{ active: activeSection === 'queue' }"
                    @click="activeSection = 'queue'"
                  >
                    Queue
                  </button>
                  <button
                    type="button"
                    class="switch-pill"
                    :class="{ active: activeSection === 'holds' }"
                    @click="activeSection = 'holds'"
                  >
                    HOLD Summary ({{ activeHoldCount }})
                  </button>
                </div>
              </div>

              <p v-if="loadError" class="status-banner err" role="alert">
                {{ loadError }}
              </p>

              <!-- KPI Cards -->
              <section class="kpi-grid" aria-label="Office clearance metrics">
                <button
                  v-for="(card, idx) in kpiCards"
                  :key="card.label"
                  type="button"
                  class="kpi-card admin-stagger"
                  :style="`--stagger: ${idx + 1}`"
                  @click="selectKpiCard(card.tab)"
                >
                  <div class="kpi-top">
                    <span class="kpi-label">{{ card.label }}</span>
                    <span class="kpi-badge" :class="{ warn: card.warn }">
                      <span>{{ card.badge }}</span>
                    </span>
                  </div>
                  <strong class="kpi-value">{{ card.value }}</strong>
                  <div class="kpi-foot">
                    <span class="foot-title">{{ card.footTitle }}</span>
                    <small class="foot-sub">{{ card.footSub }}</small>
                  </div>
                </button>
              </section>

              <!-- SECTION 1: Daily HOLD Summary (R2) -->
              <section v-if="activeSection === 'holds'" class="panel-card admin-stagger" style="--stagger: 5">
                <div class="panel-head">
                  <div>
                    <h2>Students Currently on HOLD</h2>
                    <p>
                      Daily office obligation report for <strong>{{ activeOfficeLabel }}</strong>
                      <template v-if="holdSummary?.generated_at">
                        &middot; Updated {{ formatDate(holdSummary.generated_at) }}
                      </template>
                    </p>
                  </div>
                  <button type="button" class="btn-outline" @click="activeSection = 'queue'; statusTab = 'all'">
                    View Full Queue &rarr;
                  </button>
                </div>

                <div v-if="loading && !holdRows.length" class="empty-block">
                  Loading daily HOLD summary...
                </div>

                <div v-else-if="!holdRows.length" class="empty-block">
                  <CheckCircle2 :size="20" class="empty-ok-icon" />
                  <span>No students are currently on HOLD in {{ activeOfficeLabel }}.</span>
                </div>

                <div v-else class="table-scroll">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Program</th>
                        <th>Office</th>
                        <th>Hold Remarks</th>
                        <th>Amount Due</th>
                        <th class="col-action">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr
                        v-for="row in holdRows"
                        :key="row.student.student_id || row.item.id"
                        class="data-row"
                        @click="openActionDrawer(row.student, 'clear')"
                      >
                        <td>
                          <div class="student-cell">
                            <span class="student-avatar hold">{{ initialsOf(row.student.student_name) }}</span>
                            <div>
                              <strong class="cell-primary">{{ row.student.student_name }}</strong>
                              <small class="cell-sub mono">{{ row.student.student_id }}</small>
                            </div>
                          </div>
                        </td>
                        <td>
                          {{ row.student.program || '—' }}
                          <span v-if="row.student.year_level">&middot; Yr {{ row.student.year_level }}</span>
                        </td>
                        <td>{{ row.item.office_name || activeOfficeLabel }}</td>
                        <td class="remarks-cell">{{ row.item.remarks || '—' }}</td>
                        <td class="mono amount-tag">{{ formatPhp(row.item.amount_due) }}</td>
                        <td class="col-action">
                          <div class="row-actions">
                            <button
                              type="button"
                              class="row-btn clear"
                              @click.stop="openActionDrawer(row.student, 'clear')"
                            >
                              Clear
                            </button>
                            <button
                              type="button"
                              class="row-btn hold"
                              @click.stop="openActionDrawer(row.student, 'hold')"
                            >
                              Edit Hold
                            </button>
                          </div>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <!-- SECTION 2: Student Sign-Off Queue -->
              <template v-else>
                <div class="controls-row admin-stagger" style="--stagger: 5">
                  <div class="status-tabs" role="tablist" aria-label="Office item status filter">
                    <button
                      v-for="tab in tabs"
                      :key="tab.key"
                      type="button"
                      role="tab"
                      :aria-selected="statusTab === tab.key"
                      @click="statusTab = tab.key"
                      class="tab-btn"
                      :class="{ active: statusTab === tab.key }"
                    >
                      <span>{{ tab.label }}</span>
                      <span class="tab-count">{{ tab.count }}</span>
                    </button>
                  </div>

                  <div class="right-controls">
                    <select
                      v-if="normalizedAssignedOffices.length > 1"
                      v-model="officeFilter"
                      @change="refreshData"
                      aria-label="Filter by assigned office"
                      class="office-select"
                    >
                      <option value="">All assigned offices</option>
                      <option v-for="off in normalizedAssignedOffices" :key="off" :value="off">
                        {{ off }}
                      </option>
                    </select>

                    <select
                      v-model="overallStatusFilter"
                      aria-label="Filter by overall clearance status"
                      class="office-select"
                    >
                      <option value="">Overall: All</option>
                      <option value="completed">Overall: Completed</option>
                      <option value="in_progress">Overall: In progress</option>
                      <option value="pending">Overall: Pending</option>
                    </select>

                    <button type="button" @click="toggleSort(sortKey)" class="sort-btn">
                      <span>Sort: {{ sortKey }} {{ sortAsc ? '↑' : '↓' }}</span>
                    </button>
                  </div>
                </div>

                <!-- Search Bar -->
                <div class="search-wrap admin-stagger" style="--stagger: 6">
                  <Search :size="15" class="search-icon" aria-hidden="true" />
                  <input
                    v-model="searchQuery"
                    type="search"
                    placeholder="Search student name, ID, program, or remarks..."
                    class="search-input"
                  />
                </div>

                <!-- Student Queue Table -->
                <div class="table-card admin-stagger" style="--stagger: 7">
                  <div class="table-scroll">
                    <table class="data-table">
                      <thead>
                        <tr>
                          <th>
                            <button type="button" @click="toggleSort('name')" class="th-sort">Student</button>
                          </th>
                          <th>Program</th>
                          <th>
                            <button type="button" @click="toggleSort('status')" class="th-sort">
                              {{ activeOfficeLabel }} Status
                            </button>
                          </th>
                          <th>Remarks &amp; Balance</th>
                          <th>All Offices</th>
                          <th class="col-action">Sign-Off / Hold</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-if="loading && !students.length">
                          <td colspan="6" class="empty-cell">Loading student clearances...</td>
                        </tr>
                        <tr v-else-if="!paginatedStudents.length">
                          <td colspan="6" class="empty-cell">No students match the current filters.</td>
                        </tr>
                        <tr
                          v-for="student in paginatedStudents"
                          :key="student.id || student.student_id"
                          class="data-row"
                          @click="openActionDrawer(student)"
                        >
                          <td>
                            <div class="student-cell">
                              <span
                                class="student-avatar"
                                :class="itemDotTone(getScopedItem(student)?.status)"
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
                          <td>
                            <ClearanceStatusPill :status="getScopedItem(student)?.status || 'pending'" />
                          </td>
                          <td>
                            <div class="remarks-stack">
                              <span class="remarks-cell">
                                {{ getScopedItem(student)?.remarks || 'No remarks yet' }}
                              </span>
                              <small
                                v-if="Number(getScopedItem(student)?.amount_due || 0) > 0"
                                class="mono amount-tag"
                              >
                                Due: {{ formatPhp(getScopedItem(student)?.amount_due) }}
                              </small>
                            </div>
                          </td>
                          <td>
                            <div class="office-dots">
                              <Tooltip
                                v-for="item in sortedItemsOf(student)"
                                :key="item.id || item.office_name"
                                :text="itemTooltipText(item)"
                              >
                                <span class="mini-dot" :class="itemDotTone(item.status)"></span>
                              </Tooltip>
                            </div>
                          </td>
                          <td class="col-action">
                            <div class="row-actions">
                              <button
                                type="button"
                                class="row-btn clear"
                                :disabled="String(getScopedItem(student)?.status || '').toLowerCase() === 'cleared'"
                                @click.stop="openActionDrawer(student, 'clear')"
                              >
                                Clear
                              </button>
                              <button
                                type="button"
                                class="row-btn hold"
                                @click.stop="openActionDrawer(student, 'hold')"
                              >
                                Hold
                              </button>
                              <button
                                type="button"
                                class="inspect-btn"
                                aria-label="Inspect student clearance"
                                @click.stop="openActionDrawer(student)"
                              >
                                <Eye :size="14" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <AdminPagination
                  :total="displayedStudents.length"
                  v-model:page="page"
                  v-model:pageSize="pageSize"
                />
              </template>
            </div>
          </div>
        </main>
      </div>
    </div>

    <!-- Slide-Over Sheet Drawer for Clear / Place Hold -->
    <Sheet
      v-model:open="sheetOpen"
      :title="selectedStudent?.student_name || 'Student Sign-Off'"
      :description="
        selectedStudent
          ? `${selectedStudent.student_id} · ${selectedStudent.program || '—'} Year ${selectedStudent.year_level || '—'}`
          : ''
      "
    >
      <div v-if="selectedStudent" class="sheet-stack">
        <!-- Student Overall Progress -->
        <div class="sheet-summary">
          <div class="sheet-meta-row">
            <span>Overall Clearance</span>
            <ClearanceStatusPill :status="selectedStudent.status" />
          </div>
          <div class="sheet-progress-head">
            <span>All-office progress</span>
            <strong class="mono">
              {{ selectedOverallRatio.cleared }} of {{ selectedOverallRatio.total }} ({{ selectedOverallRatio.percent }}%)
            </strong>
          </div>
          <div class="sheet-track">
            <span :style="{ width: `${selectedOverallRatio.percent}%` }"></span>
          </div>
        </div>

        <!-- Scoped Office Action Card -->
        <div v-if="selectedScopedItem" class="action-card">
          <div class="action-card-head">
            <div>
              <p class="sheet-section-label">Your Office Action</p>
              <strong class="office-title">{{ selectedScopedItem.office_name }}</strong>
            </div>
            <ClearanceStatusPill :status="selectedScopedItem.status" />
          </div>

          <div class="mode-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              :aria-selected="actionMode === 'clear'"
              class="mode-tab"
              :class="{ active: actionMode === 'clear' }"
              @click="actionMode = 'clear'; actionFeedback = null"
            >
              <CheckCircle2 :size="14" />
              <span>Sign Off (Clear)</span>
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="actionMode === 'hold'"
              class="mode-tab warn"
              :class="{ active: actionMode === 'hold' }"
              @click="actionMode = 'hold'; actionFeedback = null"
            >
              <ShieldAlert :size="14" />
              <span>Place Hold</span>
            </button>
          </div>

          <p
            v-if="actionFeedback"
            class="feedback-banner"
            :class="actionFeedback.type"
            role="status"
          >
            {{ actionFeedback.text }}
          </p>

          <!-- Clear Form -->
          <form v-if="actionMode === 'clear'" class="action-form" @submit.prevent="submitClear">
            <label class="field">
              <span>Sign-off remarks</span>
              <textarea
                v-model="clearRemarks"
                rows="3"
                placeholder="Signed off by office staff."
                class="field-input"
              ></textarea>
            </label>

            <button type="submit" :disabled="submitting" class="submit-btn clear">
              <Loader2 v-if="submitting" :size="14" class="animate-spin" />
              <Check v-else :size="14" />
              <span>{{ submitting ? 'Submitting...' : 'Confirm Sign-Off (CLEARED)' }}</span>
            </button>
          </form>

          <!-- Place Hold Form -->
          <form v-else class="action-form" @submit.prevent="submitHold">
            <label class="field">
              <span>Hold reason / remarks <em class="req">*</em></span>
              <textarea
                v-model="holdRemarks"
                rows="3"
                required
                placeholder="e.g., Unreturned book / Unpaid tuition balance / Unreturned SA equipment"
                class="field-input"
              ></textarea>
            </label>

            <label class="field">
              <span>Amount due (PHP, optional)</span>
              <input
                v-model="holdAmount"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                class="field-input mono"
              />
            </label>

            <button type="submit" :disabled="submitting" class="submit-btn hold">
              <Loader2 v-if="submitting" :size="14" class="animate-spin" />
              <ShieldAlert v-else :size="14" />
              <span>{{ submitting ? 'Submitting...' : 'Place Hold (HOLD)' }}</span>
            </button>
          </form>
        </div>

        <!-- Read-only All Office Breakdown -->
        <div>
          <p class="sheet-section-label">All Office Breakdown</p>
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
                  Balance: {{ formatPhp(item.amount_due) }}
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
.staff-shell {
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  background: var(--adm-shell);
  color: var(--adm-ink);
  font-family: var(--landing-font);
  transition: background 0.2s ease, color 0.2s ease;
}

.sidebar {
  position: fixed;
  z-index: 40;
  inset: 0 auto 0 0;
  width: 242px;
  display: flex;
  flex-direction: column;
  background: var(--adm-shell);
  transform: translateX(-100%);
  transition: transform 0.22s var(--ease-emerge), width 0.22s var(--ease-emerge);
}

.sidebar.is-open {
  transform: translateX(0);
  border-right: 1px solid var(--adm-border);
}

.mobile-backdrop {
  position: fixed;
  z-index: 35;
  inset: 0;
  background: rgba(0, 0, 0, 0.35);
  backdrop-filter: blur(2px);
}

.sidebar-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  height: 60px;
  padding: 0 14px;
}

.workspace-brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  color: var(--adm-ink);
  text-decoration: none;
}

.brand-badge {
  display: grid;
  flex: none;
  width: 28px;
  height: 28px;
  place-items: center;
  border-radius: 8px;
  background: var(--adm-btn-bg);
  color: var(--adm-btn-ink);
}

.brand-mark {
  width: 20px;
  height: 20px;
}

.brand-copy {
  display: grid;
  min-width: 0;
  line-height: 1.2;
}

.brand-copy strong {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: -0.03em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.brand-copy small {
  color: var(--adm-muted);
  font-size: 10.5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.collapse-btn {
  display: grid;
  flex: none;
  width: 28px;
  height: 28px;
  place-items: center;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--adm-muted);
  cursor: pointer;
}

.collapse-btn:hover {
  background: var(--adm-surface-hover);
  color: var(--adm-ink);
}

.sidebar-nav {
  flex: 1;
  overflow-y: auto;
  padding: 10px 10px 16px;
  display: grid;
  align-content: start;
  gap: 18px;
}

.nav-group {
  display: grid;
  gap: 2px;
}

.group-label {
  margin: 0 0 6px;
  padding: 0 10px;
  color: var(--adm-muted);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 36px;
  padding: 0 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--adm-muted);
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
  transition: background 0.16s ease, color 0.16s ease;
}

.nav-item:hover {
  background: var(--adm-surface-hover);
  color: var(--adm-ink);
}

.nav-item.active {
  background: var(--adm-surface);
  color: var(--adm-ink);
  font-weight: 600;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06), 0 0 0 1px var(--adm-border);
}

.nav-item.active .nav-icon {
  color: var(--accent-primary);
}

.nav-icon {
  flex: none;
}

.nav-label {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.nav-badge {
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--adm-border-subtle);
  color: var(--adm-ink);
  font-size: 10.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.nav-badge.warn {
  background: var(--adm-pill-warn-bg);
  color: var(--adm-pill-warn-ink);
}

.sidebar-footer {
  padding: 12px;
  display: grid;
  gap: 12px;
}

.progress-widget {
  padding: 11px 12px;
  border: 1px solid var(--adm-border);
  border-radius: 9px;
  background: var(--adm-surface);
}

.widget-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11.5px;
  color: var(--adm-muted);
}

.widget-head strong {
  color: var(--accent-ink);
  font-weight: 700;
}

.widget-track {
  height: 5px;
  margin-top: 8px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--adm-border);
}

.widget-track span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--accent-primary);
  transition: width 0.55s var(--ease-emerge);
}

.widget-sub {
  margin: 7px 0 0;
  color: var(--adm-muted);
  font-size: 10.5px;
}

.user-strip {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 4px 2px;
}

.user-avatar {
  display: grid;
  flex: none;
  width: 30px;
  height: 30px;
  place-items: center;
  border-radius: 50%;
  background: var(--accent-tint);
  color: var(--accent-ink);
  border: 1px solid var(--accent-border);
  font-size: 11px;
  font-weight: 700;
}

.user-meta {
  flex: 1;
  min-width: 0;
  display: grid;
  line-height: 1.25;
}

.user-meta strong {
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-meta small {
  color: var(--adm-muted);
  font-size: 10.5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.logout-btn {
  display: grid;
  flex: none;
  width: 28px;
  height: 28px;
  place-items: center;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--adm-muted);
  cursor: pointer;
}

.logout-btn:hover {
  background: var(--adm-surface-hover);
  color: var(--adm-ink);
}

/* Inset Surface */
.inset-wrapper {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.workspace-inset {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: var(--adm-surface);
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  height: 56px;
  padding: 0 clamp(16px, 3vw, 28px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-bottom: 1px solid var(--adm-border-subtle);
  background: var(--adm-surface);
}

.topbar-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.mobile-menu-btn {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border: 1px solid var(--adm-border);
  border-radius: 8px;
  background: var(--adm-surface);
  color: var(--adm-ink);
  cursor: pointer;
}

.breadcrumb {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: var(--adm-muted);
}

.breadcrumb strong {
  color: var(--adm-ink);
  font-weight: 600;
}

.crumb-sep {
  opacity: 0.45;
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.office-chip {
  display: none;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 10px;
  border: 1px solid var(--accent-border);
  border-radius: 999px;
  background: var(--accent-tint);
  color: var(--accent-ink);
  font-size: 11.5px;
  font-weight: 600;
}

@media (min-width: 640px) {
  .office-chip {
    display: inline-flex;
  }
}

.btn-outline {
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
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.btn-outline:hover:not(:disabled) {
  background: var(--adm-surface-muted);
}

.btn-outline:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.icon-btn {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border: 1px solid var(--adm-border);
  border-radius: 8px;
  background: var(--adm-surface);
  color: var(--adm-ink);
  cursor: pointer;
}

.icon-btn:hover {
  background: var(--adm-surface-muted);
}

.page-content {
  flex: 1;
  min-width: 0;
  padding: 24px clamp(16px, 3vw, 28px) 48px;
}

.content-container {
  max-width: 1180px;
  min-width: 0;
  margin-inline: auto;
}

/* Staff View Content */
.staff-page {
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

.head-switch {
  display: inline-flex;
  gap: 4px;
  padding: 4px;
  border: 1px solid var(--adm-border);
  border-radius: 10px;
  background: var(--adm-surface-muted);
}

.switch-pill {
  height: 30px;
  padding: 0 12px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--adm-muted);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.switch-pill.active {
  background: var(--adm-surface);
  color: var(--adm-ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.status-banner {
  margin: 0;
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 12.5px;
  font-weight: 500;
}

.status-banner.err {
  border: 1px solid var(--adm-pill-warn-ink);
  background: var(--adm-pill-warn-bg);
  color: var(--adm-pill-warn-ink);
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(1, minmax(0, 1fr));
  gap: 14px;
}

@media (min-width: 640px) {
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1080px) {
  .kpi-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.kpi-card {
  padding: 18px 20px;
  border: 1px solid var(--adm-border);
  border-radius: 12px;
  background: linear-gradient(to top, var(--accent-tint) -45%, var(--adm-surface) 70%);
  color: inherit;
  text-align: left;
  font-family: inherit;
  display: grid;
  gap: 12px;
  cursor: pointer;
  transition: border-color 0.18s ease, transform 0.18s var(--ease-emerge);
}

.kpi-card:hover {
  border-color: var(--accent-border);
  transform: translateY(-2px);
}

.kpi-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.kpi-label {
  color: var(--adm-muted);
  font-size: 12.5px;
  font-weight: 500;
}

.kpi-badge {
  padding: 3px 8px;
  border: 1px solid var(--adm-border);
  border-radius: 999px;
  background: var(--adm-surface);
  color: var(--accent-ink);
  font-size: 11px;
  font-weight: 600;
}

.kpi-badge.warn {
  color: var(--adm-pill-warn-ink);
  background: var(--adm-pill-warn-bg);
  border-color: transparent;
}

.kpi-value {
  font-size: 30px;
  font-weight: 600;
  letter-spacing: -0.04em;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.kpi-foot {
  display: grid;
  gap: 2px;
}

.foot-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--adm-ink);
}

.foot-sub {
  font-size: 11px;
  color: var(--adm-muted);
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

@media (min-width: 640px) {
  .status-tabs {
    flex-wrap: wrap;
  }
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
  flex-wrap: wrap;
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

.search-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  left: 13px;
  color: var(--adm-muted);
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

.panel-card,
.table-card {
  border: 1px solid var(--adm-border);
  border-radius: 12px;
  background: var(--adm-surface);
  overflow: hidden;
  min-width: 0;
}

.panel-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 20px;
  border-bottom: 1px solid var(--adm-border-subtle);
}

.panel-head h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 650;
  letter-spacing: -0.02em;
}

.panel-head p {
  margin: 3px 0 0;
  color: var(--adm-muted);
  font-size: 12px;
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

.student-avatar.hold {
  background: var(--adm-pill-warn-bg);
  color: var(--adm-pill-warn-ink);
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

.remarks-stack {
  display: grid;
  gap: 2px;
}

.remarks-cell {
  max-width: 240px;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--adm-muted);
  font-size: 12px;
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

.col-action {
  text-align: right;
}

.row-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.row-btn {
  height: 28px;
  padding: 0 10px;
  border-radius: 7px;
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
}

.row-btn.clear {
  border: 1px solid var(--accent-border);
  background: var(--accent-tint);
  color: var(--accent-ink);
}

.row-btn.clear:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.row-btn.hold {
  border: 1px solid transparent;
  background: var(--adm-pill-warn-bg);
  color: var(--adm-pill-warn-ink);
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

.empty-cell,
.empty-block {
  padding: 36px 16px !important;
  text-align: center;
  color: var(--adm-muted);
  font-size: 13px;
}

.empty-block {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.empty-ok-icon {
  color: var(--accent-primary);
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-variant-numeric: tabular-nums;
}

.amount-tag {
  color: var(--adm-pill-warn-ink);
  font-weight: 600;
}

/* Sheet Drawer */
.sheet-stack {
  display: grid;
  gap: 20px;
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
}

.action-card {
  padding: 16px;
  border: 1px solid var(--accent-border);
  border-radius: 11px;
  background: var(--adm-surface);
  display: grid;
  gap: 14px;
}

.action-card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.office-title {
  font-size: 15px;
  font-weight: 650;
}

.mode-tabs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
  padding: 4px;
  border: 1px solid var(--adm-border);
  border-radius: 9px;
  background: var(--adm-surface-muted);
}

.mode-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 32px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--adm-muted);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.mode-tab.active {
  background: var(--accent-tint);
  color: var(--accent-ink);
}

.mode-tab.warn.active {
  background: var(--adm-pill-warn-bg);
  color: var(--adm-pill-warn-ink);
}

.feedback-banner {
  margin: 0;
  padding: 9px 12px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 500;
}

.feedback-banner.ok {
  border: 1px solid var(--accent-border);
  background: var(--accent-tint);
  color: var(--accent-ink);
}

.feedback-banner.err {
  border: 1px solid var(--adm-pill-warn-ink);
  background: var(--adm-pill-warn-bg);
  color: var(--adm-pill-warn-ink);
}

.action-form {
  display: grid;
  gap: 12px;
}

.field {
  display: grid;
  gap: 5px;
  font-size: 12px;
  font-weight: 600;
  color: var(--adm-ink);
}

.req {
  color: var(--adm-pill-warn-ink);
  font-style: normal;
}

.field-input {
  width: 100%;
  padding: 9px 11px;
  border: 1px solid var(--adm-border);
  border-radius: 8px;
  background: var(--adm-surface);
  color: var(--adm-ink);
  font-family: inherit;
  font-size: 13px;
  resize: vertical;
}

.field-input:focus {
  outline: none;
  border-color: var(--accent-primary);
}

.submit-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 38px;
  border: 0;
  border-radius: 8px;
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.submit-btn.clear {
  background: var(--adm-btn-bg);
  color: var(--adm-btn-ink);
}

.submit-btn.hold {
  background: #dc2626;
  color: #ffffff;
}

.submit-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.sheet-section-label {
  margin: 0 0 8px;
  color: var(--adm-muted);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.sheet-items {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 9px;
}

.sheet-item {
  padding: 12px 13px;
  border: 1px solid var(--adm-border);
  border-radius: 10px;
  background: var(--adm-surface);
  display: grid;
  gap: 5px;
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
  font-size: 13px;
}

.sheet-dot {
  display: grid;
  width: 18px;
  height: 18px;
  place-items: center;
  border-radius: 50%;
  background: var(--adm-surface-muted);
  color: var(--adm-muted);
}

.sheet-dot.cleared {
  background: var(--accent-tint);
  color: var(--accent-primary);
}

.sheet-dot.hold {
  background: var(--adm-pill-warn-bg);
  color: var(--adm-pill-warn-ink);
}

.sheet-remarks {
  margin: 0;
  color: var(--adm-muted);
  font-size: 12px;
  line-height: 1.45;
}

.sheet-item-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 3px;
  font-size: 11px;
}

.foot-muted {
  color: var(--adm-muted);
}

.desktop-only {
  display: none;
}

@media (min-width: 1024px) {
  .staff-shell {
    grid-template-columns: 242px minmax(0, 1fr);
    transition: grid-template-columns 0.22s var(--ease-emerge);
  }

  .staff-shell.is-collapsed {
    grid-template-columns: 68px minmax(0, 1fr);
  }

  .sidebar {
    position: sticky;
    top: 0;
    height: 100vh;
    width: auto;
    transform: none;
  }

  .inset-wrapper {
    padding: 8px 8px 8px 0;
  }

  .workspace-inset {
    border: 1px solid var(--adm-border);
    border-radius: 14px;
    overflow: clip;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
  }

  .staff-shell.is-collapsed .sidebar-top {
    justify-content: center;
    padding: 0 8px;
  }

  .staff-shell.is-collapsed .workspace-brand {
    display: none;
  }

  .staff-shell.is-collapsed .nav-item {
    justify-content: center;
    padding: 0;
  }

  .staff-shell.is-collapsed .user-strip {
    flex-direction: column;
    gap: 8px;
  }

  .mobile-only,
  .mobile-backdrop {
    display: none !important;
  }

  .desktop-only {
    display: grid;
  }
}

@media (max-width: 520px) {
  .btn-label,
  .crumb-prefix {
    display: none;
  }
}
</style>
