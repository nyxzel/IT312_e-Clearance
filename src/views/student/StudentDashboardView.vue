<script setup>
import AppShell from '@/components/AppShell.vue'
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui'
import QRCode from 'qrcode'
import { ArrowUpDown, CalendarClock, Check, ClipboardList, Copy, Eye, LayoutGrid, LogOut, Menu, Moon, PanelLeft, Printer, QrCode, RefreshCw, Search, Sun, TrendingUp } from 'lucide-vue-next'
import ClearanceMark from '@/components/ClearanceMark.vue'
import ClearanceStatusPill from '@/components/admin/ClearanceStatusPill.vue'
import Sheet from '@/components/ui/Sheet.vue'
import Tooltip from '@/components/ui/Tooltip.vue'
// ASSUMPTION: stores/auth.js exports useAuthStore. Check the export name in your file.
import { useAuthStore } from '@/stores/auth'
import { hubApi } from '@/services/hubApi'

const auth = useAuthStore()

// Individual scope. For the group build, add 'Student Affairs'.
const OFFICES = ['Registrar', 'Library', 'Accounting']
const OVERALL = { completed: 'Completed', in_progress: 'In progress', pending: 'Pending' }

const clearance = ref(null)
const deadline = ref(null)
const token = ref('')
const qrDataUrl = ref('')
const loading = ref(false)
const errors = ref({ clearance: '', deadline: '', slip: '' })
const copyMessage = ref('')
const searchQuery = ref('')
const sortKey = ref('office')
const sortAsc = ref(true)
let latest = 0

const offices = computed(() => {
  const items = clearance.value?.items || []
  const mapped = OFFICES.map((name) => {
    const item = items.find((i) => i.office_name?.toLowerCase() === name.toLowerCase())
    const raw = item?.status?.toLowerCase()
    const state = raw === 'cleared' ? 'cleared' : raw === 'has_issue' || raw === 'hold' ? 'hold' : 'pending'
    return {
      name,
      state,
      status: state === 'hold' ? 'has_issue' : state,
      remarks: item ? item.remarks || 'No remarks recorded' : 'No record received yet',
      amount: Number(item?.amount_due || 0),
      clearedAt: item?.cleared_at || null,
    }
  })

  const dir = sortAsc.value ? 1 : -1
  return [...mapped].sort((a, b) => {
    if (sortKey.value === 'status') return a.status.localeCompare(b.status) * dir
    if (sortKey.value === 'amount') return (a.amount - b.amount) * dir
    return a.name.localeCompare(b.name) * dir
  })
})

const clearedCount = computed(() => offices.value.filter((o) => o.state === 'cleared').length)
const holds = computed(() => offices.value.filter((o) => o.state === 'hold'))
// The Hub decides the overall status; the dashboard only displays it.
const overall = computed(() => clearance.value?.status?.toLowerCase() || '')

const deadlineDate = computed(() => {
  const value = deadline.value
  if (!value) return null
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null
})
const deadlineText = computed(() =>
  deadlineDate.value ? deadlineDate.value.toLocaleDateString('en-PH', { dateStyle: 'long' }) : 'Not available',
)
const countdown = computed(() => {
  if (!deadlineDate.value) return ''
  const now = new Date()
  const days = Math.round(
    (Date.UTC(deadlineDate.value.getFullYear(), deadlineDate.value.getMonth(), deadlineDate.value.getDate()) -
      Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000,
  )
  if (days < 0) return 'Deadline has passed'
  if (days === 0) return 'Due today'
  return `${days} calendar day${days === 1 ? '' : 's'} left`
})

async function load() {
  const run = ++latest
  const studentId = auth.studentId
  // Clear first so one account never sees another's data.
  clearance.value = null
  deadline.value = null
  token.value = ''
  qrDataUrl.value = ''
  copyMessage.value = ''
  errors.value = { clearance: '', deadline: '', slip: '' }
  if (!studentId) {
    loading.value = false
    errors.value.clearance = 'No student account is signed in.'
    return
  }
  loading.value = true

  const [due, record, slip] = await Promise.allSettled([
    hubApi.getDeadline(),
    hubApi.getStudentClearance(studentId),
    hubApi.getStudentSlip(studentId),
  ])
  if (run !== latest) return

  if (due.status === 'fulfilled') {
    const d = due.value
    deadline.value = typeof d === 'string' ? d : d?.deadline || d?.deadline_date || null
  } else errors.value.deadline = 'The deadline could not be loaded.'

  if (record.status === 'fulfilled') clearance.value = record.value
  else errors.value.clearance = 'Your clearance record could not be loaded.'

  if (slip.status === 'fulfilled' && slip.value?.signed_token) {
    const signed = slip.value.signed_token
    try {
      const verificationUrl = `${window.location.origin}/verify/${signed}`
      const image = await QRCode.toDataURL(verificationUrl, { width: 440, margin: 2 })
      if (run !== latest) return
      qrDataUrl.value = image
    } catch {
      if (run !== latest) return
      errors.value.slip = 'The QR code could not be generated. Use the token below.'
    }
    token.value = signed
  } else if (slip.status === 'rejected') {
    errors.value.slip = 'No clearance slip could be retrieved.'
  }
  loading.value = false
}

async function copyToken() {
  try {
    await navigator.clipboard.writeText(token.value)
    copyMessage.value = 'Token copied.'
  } catch {
    copyMessage.value = 'Copy failed. Select the token and copy it manually.'
  }
}

const printSlip = () => window.print()

// Shell controls
const router = useRouter()
const THEME_KEY = 'theme' // ASSUMPTION: use the same key as AdminLayout.vue
const collapsed = ref(false)
const drawerOpen = ref(false)
const sheetOpen = ref(false)
const statusTab = ref('all')
const shellError = ref('')
const dark = ref(document.documentElement.classList.contains('dark'))
const pendingCount = computed(() => offices.value.filter((o) => o.state === 'pending').length)
const tabs = computed(() =>
  [
    { key: 'all', label: 'All' },
    { key: 'cleared', label: 'Cleared' },
    { key: 'hold', label: 'On hold' },
    { key: 'pending', label: 'Pending' },
  ].map((tab) => ({ ...tab, count: offices.value.filter((o) => tab.key === 'all' || o.state === tab.key).length })),
)
const filteredOffices = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return offices.value.filter((o) => {
    if (statusTab.value !== 'all' && o.state !== statusTab.value) return false
    if (q && !`${o.name} ${o.remarks} ${o.status}`.toLowerCase().includes(q)) return false
    return true
  })
})
const percent = computed(() => Math.round((clearedCount.value / offices.value.length) * 100))
const initials = computed(() => {
  const parts = String(clearance.value?.student_name || '').replace(/,/g, ' ').trim().split(/\s+/).filter(Boolean)
  return parts.length ? parts.slice(0, 2).map((p) => p[0]).join('').toUpperCase() : 'ST'
})
const stats = computed(() => {
  const known = Boolean(clearance.value)
  const holdCount = holds.value.length
  return [
    { label: 'Offices cleared', value: known ? `${clearedCount.value}/${offices.value.length}` : '—', chip: known ? `${percent.value}%` : '', headline: 'Office sign-offs', note: 'Required for your clearance' },
    { label: 'Pending sign-off', value: known ? pendingCount.value : '—', chip: known && pendingCount.value ? 'Awaiting' : '', headline: 'Awaiting offices', note: 'No result from the office yet' },
    { label: 'Active holds', value: known ? holdCount : '—', chip: known ? (holdCount ? 'Action' : 'Clear') : '', headline: !known ? 'Not available' : holdCount ? 'Needs your attention' : 'Zero active holds', note: holdCount ? holds.value.map((o) => o.name).join(', ') : 'Offices reporting an issue' },
    { label: 'Clearance slip', value: loading.value ? '—' : token.value ? 'Ready' : 'None', chip: token.value ? 'Signed' : '', headline: token.value ? 'QR slip available' : 'No slip to show', note: 'Verified by the Hub' },
  ]
})

const nav = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'offices', label: 'Office checklist', icon: ClipboardList },
  { id: 'slip', label: 'Clearance slip', icon: QrCode },
]
const active = ref('overview')

function toggleSort(key) {
  if (sortKey.value === key) {
    sortAsc.value = !sortAsc.value
  } else {
    sortKey.value = key
    sortAsc.value = true
  }
}

function goTo(id) {
  active.value = id
  drawerOpen.value = false
  const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.getElementById(id)?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' })
}

function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-PH', { dateStyle: 'medium' })
}

function toggleTheme() {
  dark.value = !dark.value
  document.documentElement.classList.toggle('dark', dark.value)
  try {
    localStorage.setItem(THEME_KEY, dark.value ? 'dark' : 'light')
  } catch {
    // Theme still applies for this visit
  }
}

async function logout() {
  shellError.value = ''
  // ASSUMPTION: the auth store has a logout() action.
  if (typeof auth.logout !== 'function') {
    shellError.value = 'Logout is not connected. Check the action name in stores/auth.js.'
    return
  }
  try {
    await auth.logout()
    router.replace('/login')
  } catch {
    shellError.value = 'Logout failed. Please try again.'
  }
}

onMounted(load)
watch(() => auth.studentId, load)
</script>

<template>  
  <div class="shell" :class="{ collapsed }">
    <aside class="sidebar desktop">
      <div class="brand">
        <span class="badge"><ClearanceMark core-fill="var(--adm-btn-bg)" /></span>
        <span class="brand-text"><strong>DNSC e-Clearance</strong><small>Student workspace</small></span>
        <button type="button" class="icon-btn plain collapse" :aria-label="collapsed ? 'Expand sidebar' : 'Collapse sidebar'" @click="collapsed = !collapsed"><PanelLeft :size="16" /></button>
      </div>
      <p class="nav-label">Clearance</p>
      <nav aria-label="Student">
        <button v-for="item in nav" :key="item.id" type="button" class="nav-item" :class="{ active: active === item.id }" :aria-label="item.label" @click="goTo(item.id)">
          <component :is="item.icon" :size="17" />
          <span class="nav-text">{{ item.label }}</span>
        </button>
      </nav>
      <div class="side-foot">
        <div v-if="clearance" class="rate">
          <div class="row"><span>Clearance rate</span><strong>{{ percent }}%</strong></div>
          <div class="track"><span :style="{ width: `${percent}%` }"></span></div>
          <small>{{ clearedCount }} of {{ offices.length }} cleared<template v-if="deadline"> · Due {{ deadline }}</template></small>
        </div>
        <div class="user">
          <span class="avatar">{{ initials }}</span>
          <span class="user-text"><strong>{{ clearance?.student_name || 'Student' }}</strong><small class="mono">{{ auth.studentId }}</small></span>
          <button type="button" class="icon-btn plain" aria-label="Log out" @click="logout"><LogOut :size="16" /></button>
        </div>
      </div>
    </aside>

    <DialogRoot v-model:open="drawerOpen">
      <DialogPortal>
        <DialogOverlay class="student-overlay" />
        <DialogContent class="student-drawer">
          <DialogTitle class="student-sr">Navigation</DialogTitle>
          <DialogDescription class="student-sr">Student dashboard sections</DialogDescription>
          <div class="sidebar mobile">
            <div class="brand">
              <span class="badge"><ClearanceMark core-fill="var(--adm-btn-bg)" /></span>
              <span class="brand-text"><strong>DNSC e-Clearance</strong><small>Student workspace</small></span>
            </div>
            <p class="nav-label">Clearance</p>
            <nav aria-label="Student">
              <button v-for="item in nav" :key="item.id" type="button" class="nav-item" :class="{ active: active === item.id }" :aria-label="item.label" @click="goTo(item.id)">
                <component :is="item.icon" :size="17" />
                <span class="nav-text">{{ item.label }}</span>
              </button>
            </nav>
            <div class="side-foot">
              <div v-if="clearance" class="rate">
                <div class="row"><span>Clearance rate</span><strong>{{ percent }}%</strong></div>
                <div class="track"><span :style="{ width: `${percent}%` }"></span></div>
                <small>{{ clearedCount }} of {{ offices.length }} cleared<template v-if="deadline"> · Due {{ deadline }}</template></small>
              </div>
              <div class="user">
                <span class="avatar">{{ initials }}</span>
                <span class="user-text"><strong>{{ clearance?.student_name || 'Student' }}</strong><small class="mono">{{ auth.studentId }}</small></span>
                <button type="button" class="icon-btn plain" aria-label="Log out" @click="logout"><LogOut :size="16" /></button>
              </div>
            </div>
          </div>
        </DialogContent>
      </DialogPortal>
    </DialogRoot>

    <main class="inset">
      <header class="topbar">
        <button type="button" class="icon-btn menu" aria-label="Open navigation" @click="drawerOpen = true"><Menu :size="16" /></button>
        <p class="crumbs"><span>Workspace /</span> <strong>My Clearance</strong></p>
        <button type="button" class="btn primary" :disabled="loading" @click="load">
          <RefreshCw :size="14" /> {{ loading ? 'Loading...' : 'Refresh' }}
        </button>
        <Tooltip :text="dark ? 'Light mode' : 'Dark mode'">
          <button type="button" class="icon-btn" aria-label="Toggle theme" @click="toggleTheme"><component :is="dark ? Sun : Moon" :size="16" /></button>
        </Tooltip>
      </header>

      <div class="content">
        <div id="overview" class="page-head admin-stagger" style="--stagger: 0">
          <div>
            <h1>My Clearance</h1>
            <p>Your office sign-offs, deadline, and signed clearance slip.</p>
          </div>
        </div>

        <p v-if="shellError" class="card error" role="alert">{{ shellError }}</p>

        <section class="card banner admin-stagger" style="--stagger: 1">
          <CalendarClock :size="22" aria-hidden="true" />
          <div>
            <span class="label">Clearance deadline</span>
            <strong>{{ deadlineText }}</strong>
            <small>{{ errors.deadline || countdown || 'Excludes weekends and Philippine holidays' }}</small>
          </div>
          <template v-if="clearance">
            <ClearanceStatusPill v-if="OVERALL[overall]" :status="overall" />
            <span v-else class="chip">Status unavailable</span>
          </template>
        </section>

        <div class="stats admin-stagger" style="--stagger: 2">
          <div v-for="stat in stats" :key="stat.label" class="card stat">
            <div class="row"><span class="muted">{{ stat.label }}</span><span v-if="stat.chip" class="chip"><TrendingUp :size="12" aria-hidden="true" />{{ stat.chip }}</span></div>
            <strong>{{ stat.value }}</strong>
            <div class="stat-foot">
              <b>{{ stat.headline }}</b>
              <small class="muted">{{ stat.note }}</small>
            </div>
          </div>
        </div>

        <section id="offices" class="offices-block admin-stagger" style="--stagger: 3">
          <div class="controls-row">
            <div class="status-tabs" role="tablist" aria-label="Office status filter">
              <button
                v-for="tab in tabs"
                :key="tab.key"
                type="button"
                role="tab"
                :aria-selected="statusTab === tab.key"
                class="tab-btn"
                :class="{ active: statusTab === tab.key }"
                @click="statusTab = tab.key"
              >
                <span>{{ tab.label }}</span>
                <span class="tab-count">{{ clearance ? tab.count : 0 }}</span>
              </button>
            </div>

            <div class="right-controls">
              <button type="button" class="sort-btn" @click="toggleSort(sortKey)">
                <ArrowUpDown :size="13" />
                <span>Sort: {{ sortKey }} {{ sortAsc ? '↑' : '↓' }}</span>
              </button>
            </div>
          </div>

          <div class="search-wrap">
            <Search :size="15" class="search-icon" aria-hidden="true" />
            <input
              v-model="searchQuery"
              type="search"
              placeholder="Search office or remarks..."
              class="search-input"
            />
          </div>

          <div class="table-card">
            <div class="table-scroll">
              <table class="data-table">
                <thead>
                  <tr>
                    <th><button type="button" class="th-sort" @click="toggleSort('office')">Office</button></th>
                    <th>Remarks</th>
                    <th><button type="button" class="th-sort" @click="toggleSort('amount')">Amount due</button></th>
                    <th><button type="button" class="th-sort" @click="toggleSort('status')">Status</button></th>
                    <th>Cleared on</th>
                    <th class="col-action">Inspect</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="loading && !clearance">
                    <td colspan="6" class="empty-cell" role="status">Loading your clearance...</td>
                  </tr>
                  <tr v-else-if="errors.clearance">
                    <td colspan="6" class="empty-cell error" role="alert">{{ errors.clearance }}</td>
                  </tr>
                  <tr v-else-if="!filteredOffices.length">
                    <td colspan="6" class="empty-cell">No offices match this filter.</td>
                  </tr>
                  <template v-else>
                    <tr v-for="office in filteredOffices" :key="office.name" class="data-row" @click="sheetOpen = true">
                      <td>
                        <div class="office-cell">
                          <span class="office-dot" :class="office.state"></span>
                          <strong class="cell-primary">{{ office.name }}</strong>
                        </div>
                      </td>
                      <td class="remarks-cell">{{ office.remarks }}</td>
                      <td class="mono" :class="{ 'amount-tag': office.amount > 0 }">{{ office.amount > 0 ? `Php ${office.amount.toFixed(2)}` : '—' }}</td>
                      <td><ClearanceStatusPill :status="office.status" /></td>
                      <td class="mono date-cell">{{ formatDate(office.clearedAt) }}</td>
                      <td class="col-action">
                        <button type="button" class="inspect-btn" :aria-label="`Inspect ${office.name}`" @click.stop="sheetOpen = true"><Eye :size="14" /></button>
                      </td>
                    </tr>
                  </template>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="slip" class="card slip admin-stagger" style="--stagger: 4">
          <div class="row wide">
            <h2>Digital clearance slip</h2>
            <button v-if="token" type="button" class="btn no-print" @click="printSlip"><Printer :size="14" /> Print</button>
          </div>
          <p v-if="loading" class="muted">Loading your slip...</p>
          <template v-else>
            <p v-if="errors.slip" class="error" role="alert">{{ errors.slip }}</p>
            <template v-if="token">
              <p><strong>{{ clearance?.student_name }}</strong><br /><span class="mono">{{ auth.studentId }}</span></p>
              <img v-if="qrDataUrl" class="qr" :src="qrDataUrl" width="220" height="220" alt="QR code linking to slip verification" />
              <p class="muted">Scan to verify with the Hub. The QR image alone is not proof of clearance.</p>
              <label class="label" for="slip-token">Signed token</label>
              <textarea id="slip-token" class="token mono" readonly rows="3" :value="token" @focus="$event.target.select()"></textarea>
              <button type="button" class="btn no-print" @click="copyToken"><Copy :size="14" /> Copy token</button>
              <p role="status">{{ copyMessage }}</p>
            </template>
            <p v-else-if="!errors.slip" class="muted">No signed slip has been issued yet.</p>
          </template>
        </section>
      </div>
    </main>

    <Sheet v-model:open="sheetOpen" :title="clearance?.student_name || 'Student Clearance'" :description="auth.studentId || ''">
      <div v-if="clearance" class="sheet-stack">
        <div class="sheet-summary">
          <div class="sheet-meta-row">
            <span>Overall Status</span>
            <ClearanceStatusPill v-if="OVERALL[overall]" :status="overall" />
            <span v-else>Unavailable</span>
          </div>
          <div class="sheet-meta-row">
            <span>Sign-off completion</span>
            <strong class="mono">{{ clearedCount }} of {{ offices.length }} ({{ percent }}%)</strong>
          </div>
          <div class="sheet-track"><span :style="{ width: `${percent}%` }"></span></div>
        </div>

        <div>
          <p class="sheet-section-label">Office Breakdown</p>
          <ul class="sheet-items">
            <li v-for="office in offices" :key="office.name" class="sheet-item">
              <div class="sheet-meta-row">
                <div class="sheet-item-title">
                  <span class="sheet-dot" :class="office.state"><Check v-if="office.state === 'cleared'" :size="11" /></span>
                  <strong>{{ office.name }}</strong>
                </div>
                <ClearanceStatusPill :status="office.status" />
              </div>
              <p class="sheet-remarks">{{ office.remarks }}</p>
              <div class="sheet-item-foot">
                <span v-if="office.amount > 0" class="amount-tag mono">Balance: Php {{ office.amount.toFixed(2) }}</span>
                <span v-else class="muted">No balance due</span>
                <span v-if="office.clearedAt" class="muted mono">{{ formatDate(office.clearedAt) }}</span>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </Sheet>
  </div>
</template>


<style scoped>
/* ---------- Shell layout ---------- */

.shell {
  display: grid;
  grid-template-columns: 242px minmax(0, 1fr);
  height: 100dvh;
  background: var(--adm-shell);
  color: var(--adm-ink);
  font-family: var(--landing-font, "Manrope", sans-serif);
  transition: grid-template-columns 0.2s ease;
}

.shell.collapsed {
  grid-template-columns: 68px minmax(0, 1fr);
}

p,
h1,
h2 {
  margin: 0;
}

button {
  font-family: inherit;
  cursor: pointer;
}

button:focus-visible {
  outline: 2px solid var(--accent-primary);
  outline-offset: 2px;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-variant-numeric: tabular-nums;
}

.muted {
  color: var(--adm-muted);
}

/* ---------- Sidebar ---------- */

.sidebar {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 0;
  padding: 14px 10px;
  overflow-y: auto;
  overflow-x: hidden;
}

.sidebar.mobile {
  height: 100%;
  box-sizing: border-box;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 4px 18px;
}

.badge {
  display: grid;
  flex: none;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: var(--adm-btn-bg);
  color: var(--adm-btn-ink);
}

.badge :deep(svg) {
  width: 20px;
  height: 20px;
}

.brand-text,
.user-text {
  display: grid;
  flex: 1;
  min-width: 0;
}

.brand-text strong,
.user-text strong {
  overflow: hidden;
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

small {
  font-size: 11.5px;
}

.brand-text small,
.user-text small {
  color: var(--adm-muted);
}

.nav-label {
  padding: 0 8px;
  color: var(--adm-muted);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

nav {
  display: grid;
  gap: 3px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 11px;
  height: 38px;
  padding: 0 12px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--adm-muted);
  font-size: 13.5px;
  font-weight: 600;
  text-align: left;
  white-space: nowrap;
}

.nav-item:hover {
  background: var(--adm-surface-hover);
}

.nav-item.active {
  border-color: var(--adm-border);
  background: var(--adm-surface);
  color: var(--adm-ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.nav-item.active svg {
  color: var(--accent-primary);
}

.side-foot {
  display: grid;
  gap: 12px;
  margin-top: auto;
  padding-top: 14px;
}

.rate {
  display: grid;
  gap: 8px;
  padding: 13px;
  border: 1px solid var(--adm-border);
  border-radius: 11px;
  background: var(--adm-surface);
  font-size: 12px;
}

.rate small {
  color: var(--adm-muted);
}

.track {
  height: 5px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--adm-border);
}

.track span {
  display: block;
  height: 100%;
  background: var(--accent-primary);
}

.user {
  display: flex;
  align-items: center;
  gap: 9px;
}

.avatar {
  display: grid;
  flex: none;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--accent-tint);
  color: var(--accent-ink);
  font-size: 11px;
  font-weight: 700;
}

/* ---------- Collapsed sidebar ---------- */

.collapsed .desktop .brand {
  flex-direction: column;
}

.collapsed .desktop .brand-text,
.collapsed .desktop .nav-text,
.collapsed .desktop .nav-label,
.collapsed .desktop .rate,
.collapsed .desktop .user-text {
  display: none;
}

.collapsed .desktop .nav-item {
  justify-content: center;
  padding: 0;
}

.collapsed .desktop .user {
  flex-direction: column;
}

/* ---------- Main card and top bar ---------- */

.inset {
  min-width: 0;
  margin: 10px 10px 10px 0;
  overflow-y: auto;
  border: 1px solid var(--adm-border);
  border-radius: 14px;
  background: var(--adm-surface);
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 28px;
  border-bottom: 1px solid var(--adm-border);
  background: var(--adm-surface);
  box-sizing: border-box;
  min-height: 57px;
}

.crumbs {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.crumbs span {
  margin-right: 6px;
  color: var(--adm-muted);
}

.btn,
.icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 34px;
  border: 1px solid var(--adm-border);
  border-radius: 8px;
  background: var(--adm-surface);
  color: var(--adm-ink);
  font-size: 12.5px;
  font-weight: 600;
}

.btn {
  padding: 0 13px;
}

.icon-btn {
  flex: none;
  width: 34px;
  padding: 0;
}

.icon-btn.plain {
  border-color: transparent;
  background: transparent;
  color: var(--adm-muted);
}

.btn.primary {
  border-color: var(--adm-btn-bg);
  background: var(--adm-btn-bg);
  color: var(--adm-btn-ink);
}

.btn:disabled {
  opacity: 0.6;
  cursor: default;
}

.menu {
  display: none;
}

/* ---------- Page content ---------- */

.content {
  display: grid;
  gap: 18px;
  max-width: 1180px;
  margin: 0 auto;
  padding: 28px 28px 40px;
}

#overview,
#offices,
#slip {
  scroll-margin-top: 76px;
}

h1 {
  font-size: 26px;
  font-weight: 600;
  letter-spacing: -0.04em;
}

h2 {
  font-size: 16px;
  font-weight: 650;
  letter-spacing: -0.02em;
}

.page-head p {
  margin-top: 5px;
  color: var(--adm-muted);
  font-size: 13px;
}

/* ---------- Cards, deadline banner and stats ---------- */

.card {
  display: grid;
  gap: 12px;
  min-width: 0;
  padding: 20px;
  border: 1px solid var(--adm-border);
  border-radius: 12px;
  background: var(--adm-surface);
  font-size: 13px;
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.label {
  color: var(--adm-muted);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.banner {
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  border-color: var(--accent-border);
  background: var(--accent-tint);
}

.banner > svg {
  color: var(--accent-ink);
}

.banner div {
  display: grid;
  gap: 3px;
}

.banner strong {
  font-size: 18px;
}

.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 14px;
}

.stat {
  background: linear-gradient(to bottom, var(--adm-surface), var(--adm-surface-muted));
  gap: 10px;
  padding: 20px;
}

.stat strong {
  font-size: 30px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}

.chip {
  padding: 3px 10px;
  border: 1px solid var(--adm-border);
  border-radius: 999px;
  color: var(--accent-ink);
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

/* ---------- Office filter tabs, sort & search ---------- */

.offices-block {
  display: grid;
  gap: 12px;
  min-width: 0;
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
  gap: 6px;
  max-width: 100%;
  overflow-x: auto;
  scrollbar-width: none;
  padding: 4px;
  border: 1px solid var(--adm-border);
  border-radius: 10px;
  background: var(--adm-surface-muted);
  flex-wrap: nowrap;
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
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  transition: color 0.15s ease, background 0.15s ease;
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
  color: var(--adm-btn-ink, #fff);
}

.right-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sort-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 11px;
  border: 1px solid var(--adm-border);
  border-radius: 8px;
  background: var(--adm-surface);
  color: var(--adm-ink);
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
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.search-input:focus {
  outline: none;
  border-color: var(--accent-primary);
  box-shadow: 0 0 0 2px var(--accent-tint);
}

/* ---------- Office table ---------- */

.table-card {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--adm-border);
  border-radius: 12px;
  background: var(--adm-surface);
}

.table-scroll {
  overflow-x: auto;
}

.data-table {
  color: var(--adm-ink);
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
}

.data-table td {
  padding: 13px 16px;
  border-bottom: 1px solid var(--adm-border-subtle);
  vertical-align: middle;
  white-space: nowrap;
}

.data-table .remarks-cell {
  min-width: 180px;
  white-space: normal;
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

.office-cell {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.office-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--adm-muted);
  opacity: 0.45;
}

.office-dot.cleared {
  background: var(--accent-primary);
  opacity: 1;
}

.office-dot.hold {
  background: var(--adm-pill-warn-ink);
  opacity: 1;
}

.cell-primary {
  font-weight: 600;
  display: block;
  color: var(--adm-ink);
}

.col-action {
  text-align: right;
}

.data-table th.col-action {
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
}

.inspect-btn:hover {
  border-color: var(--accent-border);
  color: var(--accent-primary);
}

.empty-cell {
  padding: 36px 16px !important;
  text-align: center;
  color: var(--adm-muted);
}

.amount-tag {
  color: var(--adm-pill-warn-ink);
  font-weight: 600;
}

/* ---------- Slide-over sheet ---------- */

.sheet-stack {
  display: grid;
  gap: 22px;
}

.sheet-summary {
  display: grid;
  gap: 10px;
  padding: 14px 16px;
  border: 1px solid var(--adm-border);
  border-radius: 10px;
  background: var(--adm-surface-muted);
}

.sheet-meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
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
  margin-bottom: 10px;
  color: var(--adm-muted);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.sheet-items {
  display: grid;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sheet-item {
  display: grid;
  gap: 6px;
  padding: 13px 14px;
  border: 1px solid var(--adm-border);
  border-radius: 10px;
  background: var(--adm-surface);
}

.sheet-item-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--adm-ink);
  font-size: 13.5px;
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
  background: var(--adm-surface-muted);
  border: 1px solid var(--adm-pill-warn-ink);
  color: var(--adm-pill-warn-ink);
}

.sheet-remarks {
  color: var(--adm-muted);
  font-size: 12px;
  line-height: 1.5;
}

.sheet-item-foot {
  display: flex;
  justify-content: space-between;
  padding-top: 4px;
  font-size: 11px;
  align-items: center;
}

/* ---------- Errors and clearance slip ---------- */

.error {
  color: var(--adm-pill-warn-ink);
}

.slip {
  justify-items: center;
  text-align: center;
}

.wide {
  width: 100%;
}

.qr {
  border-radius: 8px;
}

.token {
  box-sizing: border-box;
  width: 100%;
  max-width: 520px;
  padding: 10px;
  border: 1px solid var(--adm-border);
  border-radius: 8px;
  background: var(--adm-surface-muted);
  color: var(--adm-ink);
  font-size: 11px;
  word-break: break-all;
  resize: vertical;
}

.stat .row {
  min-height: 26px;
}

.stat-foot {
  display: grid;
  gap: 3px;
  margin-top: 4px;
}

.stat-foot b {
  font-size: 13px;
  font-weight: 600;
}

.date-cell {
  color: var(--adm-muted);
  font-size: 12px;
}

/* ---------- Responsive, motion and print ---------- */

@media (max-width: 1023px) {
  .shell,
  .shell.collapsed {
    grid-template-columns: minmax(0, 1fr);
  }

  .desktop {
    display: none;
  }

  .menu {
    display: inline-flex;
  }

  .inset {
    margin: 8px;
  }

  .topbar {
    padding: 10px 12px;
  }

  .content {
    width: 100%;
    box-sizing: border-box;
    padding: 20px 14px 32px;
  }
}

@media (max-width: 520px) {
  .crumbs span {
    display: none;
  }

  .banner {
    grid-template-columns: auto minmax(0, 1fr);
  }

  .banner > :nth-child(3) {
    grid-column: 2;
    justify-self: start;
  }
}

@media (prefers-reduced-motion: reduce) {
  .shell {
    transition: none;
  }
}

@media print {
  .shell {
    display: block;
    height: auto;
    background: var(--adm-surface);
  }

  .sidebar,
  .topbar,
  .page-head,
  .banner,
  .stats,
  #offices,
  .no-print {
    display: none !important;
  }

  .inset {
    margin: 0;
    overflow: visible;
    border: 0;
  }
}
</style>

<!-- Global: the mobile drawer is portaled outside this component -->
<style>
/* ---------- Mobile drawer ---------- */

.student-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: var(--adm-overlay, rgba(0, 0, 0, 0.55));
}

.student-drawer {
  position: fixed;
  inset: 0 auto 0 0;
  z-index: 51;
  width: min(264px, 85vw);
  background: var(--adm-shell);
  color: var(--adm-ink);
  font-family: var(--landing-font, "Manrope", sans-serif);
}

.student-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
</style>