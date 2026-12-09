<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import QRCode from 'qrcode'
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  Hourglass,
  Info,
  LayoutGrid,
  LogOut,
  Menu,
  Moon,
  PanelLeft,
  Printer,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sun,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { hubApi } from '@/services/hubApi'
import { extractApiError } from '@/services/api'
import ClearanceMark from '@/components/ClearanceMark.vue'
import ClearanceStatusPill from '@/components/admin/ClearanceStatusPill.vue'
import Tooltip from '@/components/ui/Tooltip.vue'

const THEME_KEY = 'dnsc_admin_theme' // shared with AdminLayout so the choice persists

const auth = useAuthStore()
const router = useRouter()

const loading = ref(true)
const error = ref('')
const clearance = ref(null)
const deadline = ref(null)
const slip = ref(null)
const qrDataUrl = ref('')
const qrError = ref('')
const copied = ref(false)
const isDark = ref(false)
const sidebarCollapsed = ref(false)
const mobileMenuOpen = ref(false)
const activeSection = ref('overview')
const itemTab = ref('all')
const now = ref(Date.now())
let ticker = null
let copyTimer = null
let sectionObserver = null

const navGroups = [
  {
    label: 'CLEARANCE',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutGrid },
      { id: 'checklist', label: 'Office Checklist', icon: ClipboardCheck },
    ],
  },
  {
    label: 'VERIFICATION',
    items: [{ id: 'slip', label: 'Clearance Slip', icon: QrCode }],
  },
]

/* ---------- Derived clearance data ---------- */
const items = computed(() =>
  [...(clearance.value?.items || [])].sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0)),
)
const statusOf = (i) => String(i.status || '').toLowerCase()
const clearedItems = computed(() => items.value.filter((i) => statusOf(i) === 'cleared'))
const holds = computed(() => items.value.filter((i) => statusOf(i) === 'has_issue'))
const pendingItems = computed(() =>
  items.value.filter((i) => !['cleared', 'has_issue'].includes(statusOf(i))),
)
const clearedCount = computed(() => clearedItems.value.length)
const totalDue = computed(() =>
  holds.value.reduce((sum, i) => sum + (Number(i.amount_due) || 0), 0),
)
const progressPct = computed(() =>
  items.value.length ? Math.round((clearedCount.value / items.value.length) * 100) : 0,
)
const overallStatus = computed(() => {
  const raw = clearance.value?.overall_status || clearance.value?.status
  if (raw) return raw
  if (!items.value.length) return 'pending'
  if (holds.value.length) return 'has_issue'
  if (clearedCount.value === items.value.length) return 'completed'
  return 'in_progress'
})
const isFullyCleared = computed(() =>
  ['completed', 'cleared'].includes(String(overallStatus.value).toLowerCase()),
)
const tabs = computed(() => [
  { key: 'all', label: 'All', count: items.value.length },
  { key: 'cleared', label: 'Cleared', count: clearedItems.value.length },
  { key: 'hold', label: 'On hold', count: holds.value.length },
  { key: 'pending', label: 'Pending', count: pendingItems.value.length },
])
const visibleItems = computed(() => {
  if (itemTab.value === 'cleared') return clearedItems.value
  if (itemTab.value === 'hold') return holds.value
  if (itemTab.value === 'pending') return pendingItems.value
  return items.value
})

/* ---------- Deadline (local calendar dates, excluding weekends + PH holidays) ---------- */
function parseLocalDate(raw) {
  if (!raw) return null
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(raw).trim())
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  const d = new Date(raw)
  return Number.isNaN(d.getTime()) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate())
}
function toIsoDate(d) {
  if (!d) return ''
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
function isWeekend(d) {
  const day = d.getDay()
  return day === 0 || day === 6
}
function countWorkingDaysBetween(startDate, endDate, holidaySet) {
  const start = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate())
  const end = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate())
  if (start.getTime() === end.getTime()) return 0
  const forward = end > start
  const cursor = new Date(start)
  let count = 0
  while (forward ? cursor < end : cursor > end) {
    cursor.setDate(cursor.getDate() + (forward ? 1 : -1))
    if (!isWeekend(cursor) && !holidaySet.has(toIsoDate(cursor))) {
      count += 1
    }
  }
  return forward ? count : -count
}

const todayLocal = computed(() => {
  const d = new Date(now.value)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
})
const deadlineDate = computed(() => {
  const d = deadline.value
  return parseLocalDate(d?.deadline_date || d?.deadline || d?.end_date || d?.due_date)
})
const observedHolidays = computed(() => {
  const list = deadline.value?.observed_holidays
  if (!Array.isArray(list)) return []
  return list
    .map((h) => {
      const dateStr = typeof h === 'string' ? h : h?.date
      const parsed = parseLocalDate(dateStr)
      return {
        date: dateStr || '',
        formattedDate: parsed
          ? parsed.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })
          : dateStr || '',
        holiday: typeof h === 'object' && h?.holiday ? h.holiday : 'Public Holiday',
      }
    })
    .filter((h) => h.date)
})
const holidaySet = computed(() => new Set(observedHolidays.value.map((h) => h.date)))
const calendarDaysLeft = computed(() => {
  if (!deadlineDate.value) return null
  return Math.round((deadlineDate.value.getTime() - todayLocal.value.getTime()) / 86400000)
})
const workingDaysLeft = computed(() => {
  if (!deadlineDate.value) return null
  return countWorkingDaysBetween(todayLocal.value, deadlineDate.value, holidaySet.value)
})
const deadlineTone = computed(() => {
  if (workingDaysLeft.value === null) return 'neutral'
  if (workingDaysLeft.value <= 2) return 'urgent'
  if (workingDaysLeft.value <= 5) return 'soon'
  return 'ok'
})
const deadlineIso = computed(() => toIsoDate(deadlineDate.value))
const studentStatus = computed(() => String(clearance.value?.student_status || '').toLowerCase())
const isLoa = computed(() => studentStatus.value === 'loa')

/* ---------- KPI cards (same shape as AdminOverviewView kpiCards) ---------- */
const overallLabel = computed(() => {
  const st = String(overallStatus.value).toLowerCase()
  if (['completed', 'cleared'].includes(st)) return 'Cleared'
  if (st === 'has_issue') return 'On hold'
  if (st === 'in_progress') return 'In progress'
  return 'Pending'
})
const kpiCards = computed(() => [
  {
    label: 'Overall Status',
    value: overallLabel.value,
    badge: isFullyCleared.value ? 'Complete' : holds.value.length ? 'Attention' : 'In review',
    trendUp: !holds.value.length,
    footTitle: isFullyCleared.value ? 'All offices signed off' : 'Clearance in progress',
    footSub: isFullyCleared.value ? 'Your QR slip is ready' : 'Slip unlocks when all offices clear',
  },
  {
    label: 'Offices Cleared',
    value: `${clearedCount.value}/${items.value.length || 0}`,
    badge: `${progressPct.value}%`,
    trendUp: true,
    footTitle: 'Sign-offs completed',
    footSub: `${pendingItems.value.length} awaiting office approval`,
  },
  {
    label: 'Active Holds',
    value: String(holds.value.length),
    badge: holds.value.length ? 'Attention' : 'Clear',
    trendUp: holds.value.length === 0,
    footTitle: holds.value.length ? `${formatPhp(totalDue.value)} outstanding` : 'No holds on your account',
    footSub: holds.value.length ? 'Settle with the office, then refresh' : 'Nothing blocking your clearance',
  },
  {
    label: workingDaysLeft.value !== null && workingDaysLeft.value < 0 ? 'Working Days Overdue' : 'Working Days Left',
    value:
      workingDaysLeft.value === null
        ? '—'
        : workingDaysLeft.value < 0
          ? String(Math.abs(workingDaysLeft.value))
          : String(workingDaysLeft.value),
    badge:
      calendarDaysLeft.value === null
        ? 'Deadline'
        : calendarDaysLeft.value === 0
          ? 'Due today'
          : calendarDaysLeft.value < 0
            ? `${Math.abs(calendarDaysLeft.value)} cal. day${Math.abs(calendarDaysLeft.value) === 1 ? '' : 's'} late`
            : `${calendarDaysLeft.value} calendar day${calendarDaysLeft.value === 1 ? '' : 's'}`,
    trendUp: deadlineTone.value !== 'urgent',
    footTitle: deadlineDate.value ? `Due ${formatDate(deadlineDate.value)}` : 'Deadline not set',
    footSub: observedHolidays.value.length
      ? `Excludes weekends & ${observedHolidays.value.length} PH holiday${observedHolidays.value.length > 1 ? 's' : ''}`
      : 'Excludes weekends & PH holidays',
  },
])

/* ---------- User ---------- */
const userInitials = computed(() => {
  const parts = (auth.fullName || auth.user?.username || 'ST').trim().split(/\s+/)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return (parts[0]?.slice(0, 2) || 'ST').toUpperCase()
})

/* ---------- Slip + QR ---------- */
const signedToken = computed(() => slip.value?.signed_token || '')
const verifyUrl = computed(() =>
  signedToken.value ? `${window.location.origin}/verify/${signedToken.value}` : '',
)

async function buildQr() {
  qrDataUrl.value = ''
  qrError.value = ''
  if (!verifyUrl.value) return
  try {
    qrDataUrl.value = await QRCode.toDataURL(verifyUrl.value, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 320,
      color: { dark: '#1a1a1a', light: '#ffffff' },
    })
  } catch {
    qrError.value = 'Could not render the QR code. Use the verification link instead.'
  }
}

async function copyToken() {
  if (!verifyUrl.value) return
  try {
    await navigator.clipboard.writeText(verifyUrl.value)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = verifyUrl.value
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
  }
  copied.value = true
  clearTimeout(copyTimer)
  copyTimer = setTimeout(() => (copied.value = false), 1800)
}

function downloadQr() {
  if (!qrDataUrl.value) return
  const a = document.createElement('a')
  a.href = qrDataUrl.value
  a.download = `clearance-slip-${auth.studentId || 'student'}.png`
  a.click()
}

function printSlip() {
  window.print()
}

/* ---------- Data loading ---------- */
async function load() {
  loading.value = true
  error.value = ''
  const sid = auth.studentId
  if (!sid) {
    error.value = 'Your account is not linked to a student ID. Please contact the registrar.'
    loading.value = false
    return
  }
  // allSettled: a failed deadline call must not blank the whole dashboard
  const [c, d] = await Promise.allSettled([
    hubApi.getStudentClearance(sid),
    hubApi.getDeadline(),
  ])
  if (c.status === 'fulfilled') clearance.value = c.value
  else error.value = extractApiError(c.reason, 'Unable to load your clearance status.')
  if (d.status === 'fulfilled') deadline.value = d.value

  if (isFullyCleared.value) {
    try {
      slip.value = await hubApi.getStudentSlip(sid)
      await buildQr()
    } catch {
      slip.value = null
      qrDataUrl.value = ''
    }
  } else {
    slip.value = null
    qrDataUrl.value = ''
  }
  loading.value = false
}

/* ---------- Helpers ---------- */
function formatPhp(n) {
  return `Php ${Number(n || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}
function formatDate(d) {
  const parsed = d instanceof Date ? d : parseLocalDate(d) || new Date(d)
  if (!parsed || Number.isNaN(parsed.getTime())) return ''
  return parsed.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' })
}
function tone(i) {
  const s = statusOf(i)
  return s === 'cleared' ? 'cleared' : s === 'has_issue' ? 'hold' : 'pending'
}
function goTo(id) {
  activeSection.value = id
  mobileMenuOpen.value = false
  const target = id === 'overview' ? 'sec-overview' : `sec-${id}`
  document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
function applyTheme(dark) {
  isDark.value = dark
  document.documentElement.classList.toggle('dark', dark)
}
function toggleTheme() {
  applyTheme(!isDark.value)
  try {
    localStorage.setItem(THEME_KEY, isDark.value ? 'dark' : 'light')
  } catch {
    /* ignore */
  }
}
async function handleLogout() {
  await auth.logout()
  router.push({ name: 'login' })
}
function onKey(e) {
  if (e.key === 'Escape') mobileMenuOpen.value = false
}

onMounted(() => {
  try {
    if (localStorage.getItem(THEME_KEY) === 'dark') applyTheme(true)
  } catch {
    /* default light */
  }
  ticker = setInterval(() => (now.value = Date.now()), 60000)
  document.addEventListener('keydown', onKey)
  if (typeof IntersectionObserver !== 'undefined') {
    sectionObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (visible?.target?.id) {
          activeSection.value = visible.target.id.replace(/^sec-/, '')
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.4] },
    )
    for (const id of ['sec-overview', 'sec-checklist', 'sec-slip']) {
      const el = document.getElementById(id)
      if (el) sectionObserver.observe(el)
    }
  }
  load()
})
onBeforeUnmount(() => {
  clearInterval(ticker)
  clearTimeout(copyTimer)
  sectionObserver?.disconnect()
  document.removeEventListener('keydown', onKey)
  document.documentElement.classList.remove('dark')
})
</script>

<template>
  <div class="student-shell" :class="{ 'is-collapsed': sidebarCollapsed }">
    <div v-if="mobileMenuOpen" class="mobile-backdrop" @click="mobileMenuOpen = false"></div>

    <!-- Sidebar -->
    <aside class="sidebar" :class="{ 'is-open': mobileMenuOpen }" aria-label="Student navigation">
      <div class="sidebar-top">
        <RouterLink to="/" class="workspace-brand" @click="mobileMenuOpen = false">
          <span class="brand-badge">
            <ClearanceMark class="brand-mark" core-fill="var(--adm-btn-bg)" />
          </span>
          <span v-if="!sidebarCollapsed" class="brand-copy">
            <strong>DNSC e-Clearance</strong>
            <small>Student workspace</small>
          </span>
        </RouterLink>
        <button
          type="button"
          class="collapse-btn desktop-only"
          :aria-label="sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
          @click="sidebarCollapsed = !sidebarCollapsed"
        >
          <PanelLeft :size="15" />
        </button>
        <button
          type="button"
          class="collapse-btn mobile-only"
          aria-label="Close navigation"
          @click="mobileMenuOpen = false"
        >
          <X :size="16" />
        </button>
      </div>

      <nav class="sidebar-nav">
        <div v-for="group in navGroups" :key="group.label" class="nav-group">
          <p v-if="!sidebarCollapsed" class="group-label">{{ group.label }}</p>
          <button
            v-for="item in group.items"
            :key="item.id"
            type="button"
            class="nav-item"
            :class="{ active: activeSection === item.id }"
            :title="sidebarCollapsed ? item.label : undefined"
            @click="goTo(item.id)"
          >
            <component :is="item.icon" :size="16" class="nav-icon" />
            <span v-if="!sidebarCollapsed" class="nav-label">{{ item.label }}</span>
            <span
              v-if="!sidebarCollapsed && item.id === 'checklist' && holds.length"
              class="nav-badge warn"
            >
              {{ holds.length }}
            </span>
          </button>
        </div>
      </nav>

      <div class="sidebar-footer">
        <div v-if="!sidebarCollapsed" class="progress-widget">
          <div class="widget-head">
            <span>Clearance progress</span>
            <strong>{{ progressPct }}%</strong>
          </div>
          <div class="widget-track"><span :style="{ width: `${progressPct}%` }"></span></div>
          <p class="widget-sub">
            {{ clearedCount }} of {{ items.length }} cleared
            <template v-if="deadlineIso">&middot; Due {{ deadlineIso }}</template>
          </p>
        </div>
        <div class="user-strip">
          <span class="user-avatar" :title="auth.fullName">{{ userInitials }}</span>
          <div v-if="!sidebarCollapsed" class="user-meta">
            <strong>{{ auth.fullName || 'Student' }}</strong>
            <small class="mono">{{ auth.studentId || 'Student' }}</small>
          </div>
          <button type="button" class="logout-btn" aria-label="Sign out" title="Sign out" @click="handleLogout">
            <LogOut :size="14" />
          </button>
        </div>
      </div>
    </aside>

    <!-- Inset -->
    <div class="inset-wrapper">
      <div class="workspace-inset">
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="mobile-menu-btn mobile-only" aria-label="Open menu" @click="mobileMenuOpen = true">
              <Menu :size="18" />
            </button>
            <nav class="breadcrumb" aria-label="Breadcrumb">
              <span class="crumb-prefix">Workspace</span>
              <span class="crumb-sep crumb-prefix">/</span>
              <strong>My Clearance</strong>
            </nav>
          </div>
          <div class="topbar-actions">
            <button type="button" class="btn-outline" :disabled="loading" aria-label="Refresh" @click="load">
              <RefreshCw :size="14" :class="{ spin: loading }" />
              <span class="btn-label">Refresh</span>
            </button>
            <button
              v-if="isFullyCleared && qrDataUrl"
              type="button"
              class="btn-solid"
              aria-label="Download QR slip"
              @click="downloadQr"
            >
              <Download :size="14" />
              <span class="btn-label">Download QR</span>
            </button>
            <button
              type="button"
              class="icon-btn"
              :aria-label="isDark ? 'Switch to light theme' : 'Switch to dark theme'"
              :title="isDark ? 'Light mode' : 'Dark mode'"
              @click="toggleTheme"
            >
              <Sun v-if="isDark" :size="15" />
              <Moon v-else :size="15" />
            </button>
          </div>
        </header>

        <main class="page-content">
          <div class="content-container page">
            <section id="sec-overview" class="page-head admin-stagger" style="--stagger: 0">
              <div class="head-title-row">
                <h1 class="screen-only">My Clearance</h1>
                <h1 class="print-only">DNSC e-Clearance Slip</h1>
                <span v-if="studentStatus" class="status-chip" :class="{ loa: isLoa }">
                  {{ isLoa ? 'LOA' : studentStatus.toUpperCase() }}
                </span>
              </div>
              <p>
                <span class="screen-only">Track your office sign-offs, holds, and holiday-aware deadline. </span>
                <strong v-if="auth.fullName" class="print-only-inline">{{ auth.fullName }} · </strong>
                <span class="mono">{{ auth.studentId }}</span>
                <template v-if="clearance?.program"> · {{ clearance.program }}</template>
                <template v-if="clearance?.year_level"> · Year {{ clearance.year_level }}</template>
              </p>
            </section>

            <div v-if="isLoa" class="info-banner" role="status">
              <Info :size="16" />
              <span>
                Your Registrar record is currently marked <strong>Leave of Absence (LOA)</strong>.
                You can still review pending office holds or contact the Registrar for LOA clearance rules.
              </span>
            </div>

            <div v-if="error" class="alert" role="alert">
              <AlertTriangle :size="16" />
              <span>{{ error }}</span>
            </div>

            <!-- Stat cards -->
            <section class="kpi-grid" aria-label="Clearance summary metrics">
              <article
                v-for="(card, idx) in kpiCards"
                :key="card.label"
                class="kpi-card admin-stagger"
                :style="`--stagger: ${idx + 1}`"
              >
                <div class="kpi-top">
                  <span class="kpi-label">{{ card.label }}</span>
                  <span class="kpi-badge" :class="{ warn: !card.trendUp }">
                    <TrendingUp v-if="card.trendUp" :size="11" />
                    <TrendingDown v-else :size="11" />
                    <span>{{ card.badge }}</span>
                  </span>
                </div>
                <strong class="kpi-value">{{ card.value }}</strong>
                <div class="kpi-foot">
                  <span class="foot-title">{{ card.footTitle }}</span>
                  <small class="foot-sub">{{ card.footSub }}</small>
                </div>
              </article>
            </section>

            <!-- Deadline -->
            <section
              v-if="deadline && workingDaysLeft !== null"
              class="panel deadline admin-stagger"
              :class="deadlineTone"
              style="--stagger: 5"
              aria-live="polite"
            >
              <CalendarClock :size="20" class="deadline-icon" />
              <div class="deadline-text">
                <strong>
                  <template v-if="workingDaysLeft < 0">
                    Overdue by {{ Math.abs(workingDaysLeft) }} working day{{ Math.abs(workingDaysLeft) === 1 ? '' : 's' }}
                    <span class="deadline-cal">({{ Math.abs(calendarDaysLeft) }} calendar day{{ Math.abs(calendarDaysLeft) === 1 ? '' : 's' }} past due)</span>
                  </template>
                  <template v-else-if="workingDaysLeft === 0">
                    Deadline is today
                  </template>
                  <template v-else>
                    {{ workingDaysLeft }} working day{{ workingDaysLeft === 1 ? '' : 's' }} left
                    <span class="deadline-cal">· {{ calendarDaysLeft }} calendar day{{ calendarDaysLeft === 1 ? '' : 's' }}</span>
                  </template>
                </strong>
                <span>
                  <template v-if="deadlineDate">Submit your completed clearance by {{ formatDate(deadlineDate) }}. </template>
                  Working days exclude Saturdays, Sundays, and Philippine public holidays.
                </span>
                <div v-if="observedHolidays.length" class="holiday-chips">
                  <span v-for="h in observedHolidays" :key="h.date" class="holiday-chip">
                    {{ h.formattedDate }} · {{ h.holiday }}
                  </span>
                </div>
              </div>
            </section>

            <div class="main-grid">
              <!-- Checklist -->
              <section id="sec-checklist" class="panel admin-stagger" style="--stagger: 6">
                <div class="panel-head">
                  <div>
                    <h2>Office Checklist</h2>
                    <p>Each office signs off independently. Holds show remarks and amounts due.</p>
                  </div>
                  <div class="status-tabs" role="tablist" aria-label="Filter offices">
                    <button
                      v-for="t in tabs"
                      :key="t.key"
                      type="button"
                      role="tab"
                      class="tab-btn"
                      :class="{ active: itemTab === t.key }"
                      :aria-selected="itemTab === t.key"
                      @click="itemTab = t.key"
                    >
                      {{ t.label }}<span class="tab-count">{{ t.count }}</span>
                    </button>
                  </div>
                </div>

                <div class="track" role="progressbar" :aria-valuenow="progressPct" aria-valuemin="0" aria-valuemax="100">
                  <span :style="{ width: progressPct + '%' }"></span>
                </div>

                <div v-if="loading && !items.length" class="skeleton-list" aria-busy="true" aria-label="Loading clearance checklist">
                  <div v-for="n in 4" :key="n" class="skeleton-row">
                    <span class="skeleton-dot"></span>
                    <div class="skeleton-lines">
                      <span class="skeleton-line w-40"></span>
                      <span class="skeleton-line w-70"></span>
                    </div>
                  </div>
                </div>
                <div v-else-if="!visibleItems.length" class="empty">No offices in this view.</div>

                <ul v-else class="office-list">
                  <li v-for="item in visibleItems" :key="item.id || item.office_name" class="office-row">
                    <span class="dot" :class="tone(item)">
                      <Check v-if="tone(item) === 'cleared'" :size="12" />
                      <AlertTriangle v-else-if="tone(item) === 'hold'" :size="12" />
                      <Hourglass v-else :size="12" />
                    </span>
                    <div class="office-body">
                      <div class="office-top">
                        <strong>{{ item.office_name }}</strong>
                        <ClearanceStatusPill :status="item.status" />
                      </div>
                      <p v-if="item.remarks" class="remarks">{{ item.remarks }}</p>
                      <p v-if="tone(item) === 'cleared' && item.cleared_at" class="cleared-meta">
                        Cleared {{ formatDate(item.cleared_at) }}
                      </p>
                      <p v-if="tone(item) === 'hold' && Number(item.amount_due) > 0" class="due">
                        Amount due: <span class="mono">{{ formatPhp(item.amount_due) }}</span>
                      </p>
                    </div>
                  </li>
                </ul>

                <div v-if="holds.length" class="holdbox">
                  <AlertTriangle :size="15" />
                  <span>
                    {{ holds.length }} office{{ holds.length > 1 ? 's have' : ' has' }} placed a hold.
                    <template v-if="totalDue > 0">Total outstanding: <span class="mono">{{ formatPhp(totalDue) }}</span>.</template>
                    Settle it with the office, then refresh.
                  </span>
                </div>
              </section>

              <!-- Slip -->
              <section id="sec-slip" class="panel slip admin-stagger" style="--stagger: 7">
                <div class="panel-head slim">
                  <div>
                    <h2>Clearance Slip</h2>
                    <p>Digitally signed QR for the Registrar.</p>
                  </div>
                  <ShieldCheck :size="16" class="accent" />
                </div>

                <template v-if="isFullyCleared && signedToken">
                  <div class="qr">
                    <img v-if="qrDataUrl" :src="qrDataUrl" alt="QR code for verifying your clearance slip" />
                    <span v-else-if="qrError" class="muted">{{ qrError }}</span>
                    <span v-else class="muted">Generating QR…</span>
                  </div>

                  <label class="token-label" for="slip-token">Verification link (fallback)</label>
                  <div class="token">
                    <input id="slip-token" class="mono" type="text" readonly :value="verifyUrl" @focus="$event.target.select()" />
                    <Tooltip :text="copied ? 'Copied' : 'Copy link'">
                      <button type="button" class="icon-btn" aria-label="Copy verification link" @click="copyToken">
                        <CheckCircle2 v-if="copied" :size="15" />
                        <Copy v-else :size="15" />
                      </button>
                    </Tooltip>
                  </div>

                  <div class="slip-actions">
                    <button type="button" class="btn-solid" :disabled="!qrDataUrl" @click="downloadQr">
                      <Download :size="14" /><span>Download QR</span>
                    </button>
                    <button type="button" class="btn-outline" @click="printSlip">
                      <Printer :size="14" /><span>Print Slip</span>
                    </button>
                  </div>
                  <RouterLink
                    :to="`/verify/${signedToken}`"
                    class="verify-preview-link"
                  >
                    <ExternalLink :size="13" />
                    <span>Open public verification page</span>
                  </RouterLink>
                </template>

                <div v-else class="locked">
                  <Hourglass :size="22" />
                  <strong>Slip not available yet</strong>
                  <p>
                    Your signed QR slip appears once every office has cleared you.
                    <template v-if="items.length">{{ items.length - clearedCount }} office(s) remaining.</template>
                  </p>
                </div>
              </section>
            </div>
          </div>
        </main>
      </div>
    </div>
  </div>
</template>

<style scoped>
.student-shell {
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  background: var(--adm-shell);
  color: var(--adm-ink);
  font-family: var(--landing-font);
  transition: background 0.2s ease, color 0.2s ease;
}
.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-variant-numeric: tabular-nums;
}
.muted { color: var(--adm-muted); font-size: 12px; }
.accent { color: var(--accent-primary); }

/* Sidebar (mirrors AdminLayout) */
.sidebar {
  position: fixed; z-index: 40; inset: 0 auto 0 0; width: 242px;
  display: flex; flex-direction: column; background: var(--adm-shell);
  transform: translateX(-100%);
  transition: transform 0.22s var(--ease-emerge), width 0.22s var(--ease-emerge);
}
.sidebar.is-open { transform: translateX(0); border-right: 1px solid var(--adm-border); }
.mobile-backdrop { position: fixed; z-index: 35; inset: 0; background: rgba(0,0,0,.35); backdrop-filter: blur(2px); }
.sidebar-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; height: 60px; padding: 0 14px; }
.workspace-brand { display: inline-flex; align-items: center; gap: 10px; min-width: 0; color: var(--adm-ink); text-decoration: none; }
.brand-badge { display: grid; flex: none; width: 28px; height: 28px; place-items: center; border-radius: 8px; background: var(--adm-btn-bg); color: var(--adm-btn-ink); }
.brand-mark { width: 20px; height: 20px; }
.brand-copy { display: grid; min-width: 0; line-height: 1.2; }
.brand-copy strong { font-size: 13px; font-weight: 700; letter-spacing: -0.03em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.brand-copy small { color: var(--adm-muted); font-size: 10.5px; }
.collapse-btn, .logout-btn { display: grid; flex: none; width: 28px; height: 28px; place-items: center; border: 0; border-radius: 7px; background: transparent; color: var(--adm-muted); cursor: pointer; }
.collapse-btn:hover, .logout-btn:hover { background: var(--adm-surface-hover); color: var(--adm-ink); }
.sidebar-nav { flex: 1; overflow-y: auto; padding: 10px 10px 16px; display: grid; align-content: start; gap: 18px; }
.nav-group { display: grid; gap: 2px; }
.group-label { margin: 0 0 6px; padding: 0 10px; color: var(--adm-muted); font-size: 10px; font-weight: 700; letter-spacing: 0.08em; }
.nav-item {
  position: relative; display: flex; align-items: center; gap: 10px; width: 100%; height: 36px; padding: 0 10px;
  border: 0; border-radius: 8px; background: transparent; color: var(--adm-muted);
  font: inherit; font-size: 13px; font-weight: 500; text-align: left; cursor: pointer;
  transition: background 0.16s ease, color 0.16s ease;
}
.nav-item:hover { background: var(--adm-surface-hover); color: var(--adm-ink); }
.nav-item.active { background: var(--adm-surface); color: var(--adm-ink); font-weight: 600; box-shadow: 0 1px 3px rgba(0,0,0,.06), 0 0 0 1px var(--adm-border); }
.nav-item.active .nav-icon { color: var(--accent-primary); }
.nav-icon { flex: none; }
.nav-label { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.nav-badge { padding: 2px 7px; border-radius: 999px; background: var(--adm-border-subtle); color: var(--adm-ink); font-size: 10.5px; font-weight: 600; font-variant-numeric: tabular-nums; }
.nav-badge.warn { background: var(--adm-pill-warn-bg); color: var(--adm-pill-warn-ink); }
.sidebar-footer { padding: 12px; display: grid; gap: 12px; }
.progress-widget { padding: 11px 12px; border: 1px solid var(--adm-border); border-radius: 9px; background: var(--adm-surface); }
.widget-head { display: flex; align-items: center; justify-content: space-between; font-size: 11.5px; color: var(--adm-muted); }
.widget-head strong { color: var(--accent-ink); font-weight: 700; }
.widget-track { height: 5px; margin-top: 8px; overflow: hidden; border-radius: 999px; background: var(--adm-border); }
.widget-track span { display: block; height: 100%; border-radius: inherit; background: var(--accent-primary); transition: width 0.55s var(--ease-emerge); }
.widget-sub { margin: 7px 0 0; color: var(--adm-muted); font-size: 10.5px; }
.user-strip { display: flex; align-items: center; gap: 9px; padding: 4px 2px; }
.user-avatar { display: grid; flex: none; width: 30px; height: 30px; place-items: center; border-radius: 50%; background: var(--accent-tint); color: var(--accent-ink); border: 1px solid var(--accent-border); font-size: 11px; font-weight: 700; }
.user-meta { flex: 1; min-width: 0; display: grid; line-height: 1.25; }
.user-meta strong { font-size: 12.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.user-meta small { color: var(--adm-muted); font-size: 10.5px; }

/* Inset */
.inset-wrapper { min-width: 0; display: flex; flex-direction: column; }
.workspace-inset { flex: 1; min-width: 0; display: flex; flex-direction: column; background: var(--adm-surface); }
.topbar { position: sticky; top: 0; z-index: 20; height: 56px; padding: 0 clamp(16px, 3vw, 28px); display: flex; align-items: center; justify-content: space-between; gap: 12px; border-bottom: 1px solid var(--adm-border-subtle); background: var(--adm-surface); }
.topbar-left, .topbar-actions { display: flex; align-items: center; gap: 8px; }
.mobile-menu-btn { display: grid; width: 32px; height: 32px; place-items: center; border: 1px solid var(--adm-border); border-radius: 8px; background: var(--adm-surface); color: var(--adm-ink); cursor: pointer; }
.breadcrumb { display: inline-flex; align-items: center; gap: 8px; font-size: 12.5px; color: var(--adm-muted); }
.breadcrumb strong { color: var(--adm-ink); font-weight: 600; }
.crumb-sep { opacity: 0.45; }
.btn-outline, .btn-solid { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 34px; padding: 0 12px; border-radius: 8px; font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer; transition: background 0.15s ease, transform 0.12s ease; }
.btn-outline { border: 1px solid var(--adm-border); background: var(--adm-surface); color: var(--adm-ink); }
.btn-outline:hover:not(:disabled) { background: var(--adm-surface-muted); }
.btn-solid { border: 1px solid var(--adm-btn-bg); background: var(--adm-btn-bg); color: var(--adm-btn-ink); }
.btn-solid:hover:not(:disabled) { background: var(--adm-btn-hover); }
.btn-solid:active { transform: scale(0.98); }
.btn-solid:disabled, .btn-outline:disabled { opacity: 0.55; cursor: not-allowed; }
.btn-solid.block { width: 100%; margin-top: 12px; }
.icon-btn { position: relative; display: grid; flex: none; width: 34px; height: 34px; place-items: center; border: 1px solid var(--adm-border); border-radius: 8px; background: var(--adm-surface); color: var(--adm-ink); cursor: pointer; transition: background 0.15s ease; }
.icon-btn:hover { background: var(--adm-surface-muted); }
.btn-outline:focus-visible, .btn-solid:focus-visible, .icon-btn:focus-visible, .nav-item:focus-visible, .tab-btn:focus-visible, .token input:focus-visible { outline: 2px solid var(--accent-primary); outline-offset: 2px; }
.spin { animation: st-spin 0.9s linear infinite; }
@keyframes st-spin { to { transform: rotate(360deg); } }

.page-content { flex: 1; min-width: 0; padding: 24px clamp(16px, 3vw, 28px) 48px; }
.content-container { max-width: 1180px; min-width: 0; margin-inline: auto; }
.page { display: grid; gap: 20px; min-width: 0; }
.page-head h1 { margin: 0; font-size: 26px; font-weight: 600; letter-spacing: -0.04em; }
.head-title-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.status-chip { padding: 2px 9px; border-radius: 999px; border: 1px solid var(--adm-border); background: var(--adm-surface-muted); color: var(--adm-muted); font-size: 10.5px; font-weight: 700; letter-spacing: 0.05em; }
.status-chip.loa { background: var(--adm-pill-prog-bg); color: var(--adm-pill-prog-ink); border-color: transparent; }
.page-head p { margin: 6px 0 0; color: var(--adm-muted); font-size: 13px; }
.info-banner { display: flex; gap: 10px; align-items: flex-start; padding: 11px 14px; border-radius: 10px; background: var(--adm-pill-prog-bg); color: var(--adm-pill-prog-ink); font-size: 12.5px; }
.info-banner svg { flex: none; margin-top: 2px; }

.alert { display: flex; gap: 8px; align-items: center; padding: 10px 12px; border-radius: 10px; background: var(--adm-pill-warn-bg); color: var(--adm-pill-warn-ink); font-size: 13px; }

/* Dashboard-01 Gradient SectionCards (copied from AdminOverviewView) */
.kpi-grid { display: grid; grid-template-columns: repeat(1, minmax(0, 1fr)); gap: 14px; }
.kpi-card {
  padding: 18px 20px; border: 1px solid var(--adm-border); border-radius: 12px;
  background: linear-gradient(to top, var(--accent-tint) -45%, var(--adm-surface) 70%);
  color: inherit; display: grid; gap: 12px; min-width: 0;
  transition: border-color 0.18s ease, transform 0.18s var(--ease-emerge);
}
.kpi-card:hover { border-color: var(--accent-border); transform: translateY(-2px); }
.kpi-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.kpi-label { color: var(--adm-muted); font-size: 12.5px; font-weight: 500; }
.kpi-badge { display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; border: 1px solid var(--adm-border); border-radius: 999px; background: var(--adm-surface); color: var(--accent-ink); font-size: 11px; font-weight: 600; white-space: nowrap; }
.kpi-badge.warn { color: var(--adm-pill-warn-ink); }
.kpi-value { font-size: 30px; font-weight: 600; letter-spacing: -0.04em; line-height: 1; font-variant-numeric: tabular-nums; }
.kpi-foot { display: grid; gap: 2px; }
.foot-title { font-size: 12px; font-weight: 600; color: var(--adm-ink); }
.foot-sub { font-size: 11px; color: var(--adm-muted); }
@media (min-width: 640px) { .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (min-width: 1024px) { .kpi-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }

.panel { padding: 20px 22px; border: 1px solid var(--adm-border); border-radius: 12px; background: var(--adm-surface); min-width: 0; }
.panel-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding-bottom: 14px; margin-bottom: 14px; border-bottom: 1px solid var(--adm-border-subtle); }
.panel-head h2 { margin: 0; font-size: 15px; font-weight: 650; letter-spacing: -0.02em; }
.panel-head p { margin: 3px 0 0; color: var(--adm-muted); font-size: 12px; }
.panel-head.slim { flex-wrap: nowrap; }

.deadline { display: flex; align-items: flex-start; gap: 14px; padding: 15px 16px; border-radius: 10px; }
.deadline-icon { flex: none; margin-top: 2px; }
.deadline-text { display: grid; gap: 4px; font-size: 12.5px; }
.deadline-text strong { font-size: 14px; letter-spacing: -0.02em; }
.deadline-cal { font-weight: 500; font-size: 12.5px; opacity: 0.85; }
.holiday-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
.holiday-chip { padding: 2px 8px; border-radius: 999px; border: 1px solid var(--adm-border); background: var(--adm-surface); color: var(--adm-ink); font-size: 11px; font-weight: 500; }
.deadline.ok { background: linear-gradient(to bottom right, var(--accent-tint), var(--adm-surface-muted)); border-color: var(--accent-border); color: var(--adm-ink); }
.deadline.ok .deadline-icon { color: var(--accent-primary); }
.deadline.soon { background: var(--adm-pill-prog-bg); color: var(--adm-pill-prog-ink); border-color: transparent; }
.deadline.urgent { background: var(--adm-pill-warn-bg); color: var(--adm-pill-warn-ink); border-color: transparent; }

.main-grid { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: 14px; align-items: start; }

.status-tabs { display: flex; flex-wrap: nowrap; max-width: 100%; overflow-x: auto; scrollbar-width: none; gap: 6px; padding: 4px; border: 1px solid var(--adm-border); border-radius: 10px; background: var(--adm-surface-muted); }
.status-tabs::-webkit-scrollbar { display: none; }
.tab-btn { display: inline-flex; flex: none; align-items: center; gap: 7px; height: 30px; padding: 0 10px; border: 0; border-radius: 7px; background: transparent; color: var(--adm-muted); font: inherit; font-size: 12px; font-weight: 600; white-space: nowrap; cursor: pointer; transition: color 0.15s ease, background 0.15s ease; }
.tab-btn.active { background: var(--adm-surface); color: var(--adm-ink); box-shadow: 0 1px 2px rgba(0,0,0,.08); }
.tab-count { padding: 1px 6px; border-radius: 999px; background: var(--adm-border-subtle); color: var(--adm-muted); font-size: 10.5px; font-variant-numeric: tabular-nums; }
.tab-btn.active .tab-count { background: var(--accent-primary); color: #fff; }

.track { height: 5px; margin-bottom: 8px; overflow: hidden; border-radius: 999px; background: var(--adm-border); }
.track span { display: block; height: 100%; border-radius: inherit; background: var(--accent-primary); transition: width 0.55s var(--ease-emerge); }

.office-list { list-style: none; margin: 0; padding: 0; }
.office-row { display: flex; gap: 12px; padding: 13px 0; border-top: 1px solid var(--adm-border-subtle); }
.office-row:first-child { border-top: 0; }
.office-body { flex: 1; min-width: 0; }
.office-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.office-top strong { font-size: 13.5px; font-weight: 600; }
.remarks { margin: 4px 0 0; color: var(--adm-muted); font-size: 12.5px; overflow-wrap: anywhere; }
.cleared-meta { margin: 4px 0 0; color: var(--adm-muted); font-size: 11.5px; }
.due { margin: 4px 0 0; color: var(--adm-pill-warn-ink); font-size: 12.5px; font-weight: 600; }
.skeleton-list { display: grid; gap: 12px; padding: 8px 0; }
.skeleton-row { display: flex; gap: 12px; align-items: center; }
.skeleton-dot { width: 22px; height: 22px; border-radius: 50%; background: var(--adm-border-subtle); flex: none; }
.skeleton-lines { flex: 1; display: grid; gap: 6px; }
.skeleton-line { height: 10px; border-radius: 999px; background: var(--adm-border-subtle); }
.skeleton-line.w-40 { width: 40%; }
.skeleton-line.w-70 { width: 70%; }
.dot { flex: none; display: grid; place-items: center; width: 22px; height: 22px; margin-top: 1px; border-radius: 50%; }
.dot.cleared { background: var(--accent-tint); color: var(--accent-ink); }
.dot.hold { background: var(--adm-pill-warn-bg); color: var(--adm-pill-warn-ink); }
.dot.pending { background: var(--adm-pill-pend-bg); color: var(--adm-pill-pend-ink); }
.empty { padding: 28px 0; text-align: center; color: var(--adm-muted); font-size: 13px; }
.holdbox { display: flex; gap: 8px; margin-top: 10px; padding: 10px 12px; border-radius: 10px; background: var(--adm-pill-warn-bg); color: var(--adm-pill-warn-ink); font-size: 12.5px; }
.holdbox svg { flex: none; margin-top: 2px; }

.qr { display: grid; place-items: center; min-height: 200px; padding: 12px; margin-bottom: 4px; background: #fff; border: 1px solid var(--adm-border); border-radius: 12px; }
.qr img { width: min(240px, 100%); height: auto; image-rendering: pixelated; }
.token-label { display: block; margin: 14px 0 6px; font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--adm-muted); }
.token { display: flex; gap: 6px; }
.token input { flex: 1; min-width: 0; height: 34px; padding: 0 10px; font-size: 12px; border: 1px solid var(--adm-border); border-radius: 8px; background: var(--adm-surface-muted); color: var(--adm-ink); }
.slip-actions { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 12px; }
.verify-preview-link { display: inline-flex; align-items: center; justify-content: center; gap: 6px; width: 100%; margin-top: 10px; font-size: 12px; font-weight: 600; color: var(--accent-ink); text-decoration: none; }
.verify-preview-link:hover { text-decoration: underline; }
.locked { display: grid; justify-items: center; gap: 6px; padding: 24px 8px; text-align: center; color: var(--adm-muted); }
.locked strong { color: var(--adm-ink); font-size: 13.5px; }
.locked p { margin: 0; font-size: 12.5px; }

.desktop-only { display: none; }
.print-only, .print-only-inline { display: none; }
.btn-label { display: none; }
@media (min-width: 640px) { .btn-label { display: inline; } }
@media (max-width: 900px) { .main-grid { grid-template-columns: minmax(0, 1fr); } }
@media (min-width: 1024px) {
  .student-shell { grid-template-columns: 242px minmax(0, 1fr); transition: grid-template-columns 0.22s var(--ease-emerge); }
  .student-shell.is-collapsed { grid-template-columns: 68px minmax(0, 1fr); }
  .sidebar { position: sticky; top: 0; height: 100vh; width: auto; transform: none; }
  .inset-wrapper { padding: 8px 8px 8px 0; }
  .workspace-inset { border: 1px solid var(--adm-border); border-radius: 14px; overflow: clip; box-shadow: 0 1px 4px rgba(0,0,0,.04); }
  .desktop-only { display: grid; }
  .mobile-only { display: none; }
  .student-shell.is-collapsed .sidebar-top { justify-content: center; padding: 0 8px; }
  .student-shell.is-collapsed .workspace-brand { display: none; }
  .student-shell.is-collapsed .nav-item { justify-content: center; padding: 0; }
  .student-shell.is-collapsed .user-strip { flex-direction: column; }
}
@media (prefers-reduced-motion: reduce) {
  .spin { animation: none; }
  .track span, .widget-track span, .sidebar, .student-shell { transition: none; }
}
@media print {
  @page { size: letter; margin: 0.6in; }
  .sidebar,
  .topbar,
  .kpi-grid,
  .deadline,
  .info-banner,
  .alert,
  .status-tabs,
  .track,
  .holdbox,
  .slip-actions,
  .verify-preview-link,
  .token,
  .token-label,
  .screen-only {
    display: none !important;
  }
  .print-only { display: block !important; }
  .print-only-inline { display: inline !important; }
  .student-shell { display: block; background: #fff; color: #111; }
  .inset-wrapper { padding: 0; }
  .workspace-inset { border: 0; box-shadow: none; background: #fff; }
  .page-content { padding: 0; }
  .page { gap: 14px; }
  .main-grid { grid-template-columns: 1fr; gap: 14px; }
  .panel { border: 1px solid #d4d4d8; padding: 14px 16px; break-inside: avoid; }
  .qr { min-height: 0; border: 0; padding: 8px 0 0; }
  .qr img { width: 170px; }
}
</style>
