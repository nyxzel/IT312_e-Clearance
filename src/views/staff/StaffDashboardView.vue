<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowDownRight,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  CircleHelp,
  Clock3,
  FileCheck2,
  LoaderCircle,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from 'lucide-vue-next'
import { extractApiError } from '@/services/api'
import { hubApi } from '@/services/hubApi'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

const officeNames = {
  library: 'Library',
  accounting: 'Accounting',
  registrar: 'Registrar',
  studentaffairs: 'Student Affairs',
}

const officeValue = (office) => typeof office === 'object'
  ? office.code ?? office.name ?? office.office ?? office.slug ?? ''
  : office
const normalizeOffice = (value) => String(officeValue(value) ?? '')
  .toLowerCase()
  .replace(/&/g, 'and')
  .replace(/[^a-z0-9]/g, '')
const officeLabel = (office) => {
  const value = officeValue(office)
  const normalized = normalizeOffice(value)
  if (officeNames[normalized]) return officeNames[normalized]
  return String(value ?? 'Office').replace(/[_-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

const assignedOffices = computed(() => (
  Array.isArray(auth.assignedOffices) ? auth.assignedOffices.filter(Boolean) : []
))
const selectedOffice = ref(assignedOffices.value[0] ?? '')
const students = ref([])
const loading = ref(false)
const loadError = ref('')
const searchQuery = ref('')
const statusFilter = ref('ALL')
const updatedAt = ref(null)
const activeAction = ref(null)
const actionRemarks = ref('')
const amountDue = ref('')
const actionLoading = ref(false)
const actionError = ref('')
const notice = ref('')
let requestVersion = 0
let noticeTimer

const officeTitle = computed(() => officeLabel(selectedOffice.value))
const firstName = computed(() => auth.fullName?.split(' ')[0] || 'there')
const officeIcon = computed(() => {
  const office = normalizeOffice(selectedOffice.value)
  if (office === 'library') return BookOpen
  if (office === 'accounting') return Wallet
  if (office === 'registrar') return FileCheck2
  return Users
})

function studentItems(student) {
  const list = student.clearance_items
    ?? student.office_clearances
    ?? student.clearances
    ?? student.items
  return Array.isArray(list) ? list : []
}

function itemOffice(item) {
  return item.office ?? item.office_name ?? item.office_code ?? item.department
}

function officeItem(student) {
  const items = studentItems(student)
  if (items.length) {
    return items.find((item) => {
      const itemOfficeName = itemOffice(item)
      return !itemOfficeName || normalizeOffice(itemOfficeName) === normalizeOffice(selectedOffice.value)
    }) ?? null
  }

  if (student.office_status || student.clearance_item_id || student.item_id) {
    return {
      id: student.clearance_item_id ?? student.item_id,
      status: student.office_status,
      remarks: student.remarks,
      amount_due: student.amount_due,
    }
  }
  return null
}

function itemStatus(item) {
  const status = String(item?.office_status ?? item?.clearance_status ?? item?.status ?? 'PENDING')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_')
  if (status === 'ON_HOLD' || status === 'ONHOLD') return 'HOLD'
  if (status === 'COMPLETE' || status === 'COMPLETED') return 'CLEARED'
  return status
}

function studentName(student) {
  return student.full_name
    ?? student.name
    ?? ([student.first_name, student.last_name].filter(Boolean).join(' ') || 'Unnamed student')
}

function studentIdentifier(student) {
  return student.student_id ?? student.student_number ?? student.username ?? student.id ?? '—'
}

function studentKey(student) {
  return String(studentIdentifier(student))
}

const officeStudents = computed(() => students.value.filter((student) => officeItem(student)))
const summary = computed(() => {
  const counts = { total: officeStudents.value.length, cleared: 0, hold: 0, pending: 0 }
  for (const student of officeStudents.value) {
    const status = itemStatus(officeItem(student))
    if (status === 'CLEARED') counts.cleared += 1
    else if (status === 'HOLD') counts.hold += 1
    else counts.pending += 1
  }
  return counts
})

const filteredStudents = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  return officeStudents.value.filter((student) => {
    const item = officeItem(student)
    const matchesStatus = statusFilter.value === 'ALL' || itemStatus(item) === statusFilter.value
    const matchesSearch = !query || [
      studentName(student),
      studentIdentifier(student),
      student.email,
      item?.remarks,
    ].some((value) => String(value ?? '').toLowerCase().includes(query))
    return matchesStatus && matchesSearch
  })
})

const activeStudent = computed(() => activeAction.value?.student ?? null)
const activeItem = computed(() => activeStudent.value ? officeItem(activeStudent.value) : null)
const activeItemId = computed(() => activeItem.value?.id ?? activeItem.value?.item_id ?? activeItem.value?.clearance_item_id)
const formattedUpdatedAt = computed(() => updatedAt.value
  ? new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(updatedAt.value)
  : '')

async function loadStudents() {
  if (!selectedOffice.value) {
    students.value = []
    loadError.value = ''
    return
  }

  const version = ++requestVersion
  loading.value = true
  loadError.value = ''
  try {
    const result = await hubApi.getStudents({ office: officeValue(selectedOffice.value) })
    if (version !== requestVersion) return
    if (Array.isArray(result)) students.value = result
    else if (Array.isArray(result?.results)) students.value = result.results
    else if (Array.isArray(result?.students)) students.value = result.students
    else students.value = []
    updatedAt.value = new Date()
  } catch (error) {
    if (version === requestVersion) {
      loadError.value = extractApiError(error, 'Could not load this office’s clearance records.')
    }
  } finally {
    if (version === requestVersion) loading.value = false
  }
}

function openAction(action, student) {
  activeAction.value = { type: action, student }
  actionRemarks.value = action === 'clear' ? 'Signed off by office staff.' : ''
  amountDue.value = ''
  actionError.value = ''
}

function closeAction() {
  if (actionLoading.value) return
  activeAction.value = null
  actionError.value = ''
}

function showNotice(message) {
  notice.value = message
  window.clearTimeout(noticeTimer)
  noticeTimer = window.setTimeout(() => {
    notice.value = ''
  }, 4200)
}

async function submitAction() {
  if (!activeItemId.value) {
    actionError.value = 'This record does not include a clearance item ID, so it cannot be updated.'
    return
  }
  if (activeAction.value?.type === 'hold' && !actionRemarks.value.trim()) {
    actionError.value = 'Add a reason before placing this student on hold.'
    return
  }
  if (activeAction.value?.type === 'hold' && amountDue.value && Number(amountDue.value) < 0) {
    actionError.value = 'Amount due cannot be negative.'
    return
  }

  actionLoading.value = true
  actionError.value = ''
  try {
    if (activeAction.value.type === 'hold') {
      await hubApi.placeHold(activeItemId.value, actionRemarks.value.trim(), amountDue.value || '0.00')
    } else {
      await hubApi.clearItem(activeItemId.value, actionRemarks.value.trim())
    }
    const action = activeAction.value.type
    activeAction.value = null
    await loadStudents()
    showNotice(action === 'hold' ? 'Hold added to this office record.' : 'Office record marked as cleared.')
  } catch (error) {
    actionError.value = extractApiError(error, 'Could not update this clearance record.')
  } finally {
    actionLoading.value = false
  }
}

async function handleLogout() {
  await auth.logout()
  router.push({ name: 'login' })
}

function formatAmount(value) {
  const amount = Number(value)
  return Number.isFinite(amount)
    ? new Intl.NumberFormat(undefined, { style: 'currency', currency: 'PHP' }).format(amount)
    : String(value)
}

watch(assignedOffices, (offices) => {
  if (!offices.some((office) => normalizeOffice(office) === normalizeOffice(selectedOffice.value))) {
    selectedOffice.value = offices[0] ?? ''
  }
}, { deep: true })

watch(selectedOffice, () => {
  statusFilter.value = 'ALL'
  searchQuery.value = ''
  loadStudents()
})

onMounted(loadStudents)
onBeforeUnmount(() => window.clearTimeout(noticeTimer))
</script>

<template>
  <div class="staff-page">
    <header class="staff-header">
      <RouterLink class="brand" to="/" aria-label="DNSC e-Clearance home">
        <span class="brand-mark"><ShieldCheck :size="19" :stroke-width="1.8" /></span>
        <span class="brand-name">DNSC <span>e-Clearance</span></span>
      </RouterLink>
      <div class="header-right">
        <div class="identity">
          <span class="identity-avatar">{{ auth.fullName?.slice(0, 1) || 'S' }}</span>
          <span class="identity-copy">
            <strong>{{ auth.fullName }}</strong>
            <small>OFFICE STAFF <span>·</span> {{ officeTitle }}</small>
          </span>
        </div>
        <button class="logout-button" type="button" @click="handleLogout">
          <LogOut :size="15" />
          <span>Sign out</span>
        </button>
      </div>
    </header>

    <main class="staff-main">
      <section class="welcome-row">
        <div class="welcome-copy">
          <p class="eyebrow"><span class="live-dot"></span> STAFF WORKSPACE <span class="eyebrow-divider">/</span> {{ officeTitle }}</p>
          <h1>Good day, {{ firstName }}<span>.</span></h1>
          <p class="welcome-description">A clear view of the students and sign-offs assigned to your office.</p>
        </div>

        <div class="office-picker">
          <label for="office-select">YOUR OFFICE</label>
          <div class="select-wrap">
            <component :is="officeIcon" :size="17" :stroke-width="1.8" />
            <select id="office-select" v-model="selectedOffice" :disabled="assignedOffices.length < 2">
              <option v-for="office in assignedOffices" :key="String(office)" :value="office">
                {{ officeLabel(office) }}
              </option>
            </select>
            <ArrowDownRight class="select-arrow" :size="15" />
          </div>
        </div>
      </section>

      <section v-if="!assignedOffices.length" class="empty-office" role="alert">
        <span class="empty-icon"><ShieldCheck :size="22" /></span>
        <div>
          <h2>No office assigned</h2>
          <p>Your account is not assigned to an office yet. Contact an administrator to request access.</p>
        </div>
      </section>

      <template v-else>
        <section class="summary-grid" aria-label="Office clearance summary">
          <article class="summary-card summary-total" style="--card-order: 0">
            <div class="summary-top"><span class="summary-label">IN YOUR OFFICE</span><span class="summary-icon"><Users :size="17" /></span></div>
            <div class="summary-value">{{ summary.total }}</div>
            <div class="summary-foot"><span>Students in this view</span><span class="foot-arrow"><ArrowRight :size="14" /></span></div>
          </article>
          <article class="summary-card summary-cleared" style="--card-order: 1">
            <div class="summary-top"><span class="summary-label">CLEARED</span><span class="summary-icon"><CheckCircle2 :size="17" /></span></div>
            <div class="summary-value">{{ summary.cleared }}</div>
            <div class="summary-foot"><span>Signed off by your office</span><span class="status-spark"></span></div>
          </article>
          <article class="summary-card summary-hold" style="--card-order: 2">
            <div class="summary-top"><span class="summary-label">ON HOLD</span><span class="summary-icon"><CircleHelp :size="17" /></span></div>
            <div class="summary-value">{{ summary.hold }}</div>
            <div class="summary-foot"><span>Needs follow-up</span><span class="status-spark"></span></div>
          </article>
          <article class="summary-card summary-pending" style="--card-order: 3">
            <div class="summary-top"><span class="summary-label">AWAITING REVIEW</span><span class="summary-icon"><Clock3 :size="17" /></span></div>
            <div class="summary-value">{{ summary.pending }}</div>
            <div class="summary-foot"><span>Not yet signed off</span><span class="status-spark"></span></div>
          </article>
        </section>

        <section class="records-panel">
          <div class="panel-heading">
            <div>
              <p class="panel-kicker">CLEARANCE DESK <span>·</span> {{ officeTitle }}</p>
              <h2>Student records</h2>
              <p class="panel-subtitle">Review each record and update only your office’s clearance status.</p>
            </div>
            <button class="refresh-button" type="button" :disabled="loading" @click="loadStudents">
              <LoaderCircle v-if="loading" class="spin" :size="15" />
              <RefreshCw v-else :size="15" />
              <span>{{ loading ? 'Refreshing' : 'Refresh' }}</span>
            </button>
          </div>

          <div class="record-toolbar">
            <label class="search-box">
              <Search :size="16" />
              <input v-model="searchQuery" type="search" placeholder="Search name or student ID" aria-label="Search students" />
              <kbd>/</kbd>
            </label>
            <div class="filter-tabs" role="group" aria-label="Filter records by status">
              <button
                v-for="filter in [
                  { value: 'ALL', label: 'All' },
                  { value: 'PENDING', label: 'Pending' },
                  { value: 'HOLD', label: 'On hold' },
                  { value: 'CLEARED', label: 'Cleared' },
                ]"
                :key="filter.value"
                type="button"
                :class="{ active: statusFilter === filter.value }"
                @click="statusFilter = filter.value"
              >
                {{ filter.label }}
              </button>
            </div>
          </div>

          <div v-if="loadError" class="inline-error" role="alert">
            <span>{{ loadError }}</span>
            <button type="button" @click="loadStudents">Try again</button>
          </div>

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">STUDENT</th>
                  <th scope="col">{{ officeTitle.toUpperCase() }} STATUS</th>
                  <th scope="col">OFFICE NOTE</th>
                  <th scope="col">AMOUNT DUE</th>
                  <th scope="col"><span class="sr-only">Actions</span></th>
                </tr>
              </thead>
              <TransitionGroup v-if="!loading && !loadError && filteredStudents.length" name="record" tag="tbody">
                <tr v-for="student in filteredStudents" :key="studentKey(student)">
                  <td>
                    <div class="student-cell">
                      <span class="student-avatar">{{ studentName(student).slice(0, 1).toUpperCase() }}</span>
                      <span class="student-detail">
                        <strong>{{ studentName(student) }}</strong>
                        <small>{{ studentIdentifier(student) }}</small>
                      </span>
                    </div>
                  </td>
                  <td>
                    <span class="status-badge" :class="`status-${itemStatus(officeItem(student)).toLowerCase()}`">
                      <span></span>{{ itemStatus(officeItem(student)) === 'CLEARED' ? 'Cleared' : itemStatus(officeItem(student)) === 'HOLD' ? 'On hold' : 'Pending' }}
                    </span>
                  </td>
                  <td class="note-cell">{{ officeItem(student)?.remarks || '—' }}</td>
                  <td class="amount-cell">
                    {{ officeItem(student)?.amount_due ? formatAmount(officeItem(student).amount_due) : '—' }}
                  </td>
                  <td>
                    <div class="row-actions">
                      <button
                        v-if="itemStatus(officeItem(student)) !== 'CLEARED'"
                        class="action-clear"
                        type="button"
                        :disabled="!(officeItem(student)?.id ?? officeItem(student)?.item_id ?? officeItem(student)?.clearance_item_id)"
                        @click="openAction('clear', student)"
                      >
                        <Check :size="14" /> Clear
                      </button>
                      <button
                        v-if="itemStatus(officeItem(student)) !== 'HOLD'"
                        class="action-more"
                        type="button"
                        :aria-label="`Place ${studentName(student)} on hold`"
                        :disabled="!(officeItem(student)?.id ?? officeItem(student)?.item_id ?? officeItem(student)?.clearance_item_id)"
                        @click="openAction('hold', student)"
                      >
                        <CircleHelp :size="15" />
                      </button>
                    </div>
                  </td>
                </tr>
              </TransitionGroup>
            </table>

            <div v-if="loading" class="table-state">
              <LoaderCircle class="spin" :size="20" />
              <span>Loading {{ officeTitle }} records…</span>
            </div>
            <div v-else-if="!loadError && !filteredStudents.length" class="table-state empty-state">
              <span class="empty-icon"><Search :size="19" /></span>
              <strong>{{ officeStudents.length ? 'No matching records' : 'No records to review yet' }}</strong>
              <span>{{ officeStudents.length ? 'Try another search or status filter.' : `There are no student records for ${officeTitle} right now.` }}</span>
              <button v-if="searchQuery || statusFilter !== 'ALL'" type="button" @click="searchQuery = ''; statusFilter = 'ALL'">
                Clear filters <ArrowRight :size="14" />
              </button>
            </div>
          </div>

          <div class="panel-footer">
            <p><ShieldCheck :size="14" /> Your workspace is scoped to <strong>{{ officeTitle }}</strong> records.</p>
            <span v-if="formattedUpdatedAt">Updated {{ formattedUpdatedAt }}</span>
          </div>
        </section>
      </template>

      <footer class="staff-footer">
        <span>DNSC e-Clearance Hub</span>
        <span>Office access is limited to your assigned scope.</span>
      </footer>
    </main>

    <Transition name="toast">
      <div v-if="notice" class="toast-message" role="status">
        <CheckCircle2 :size="17" /> {{ notice }}
      </div>
    </Transition>

    <Transition name="modal">
      <div v-if="activeAction" class="modal-backdrop" @click.self="closeAction" @keydown.esc="closeAction">
        <section class="action-modal" role="dialog" aria-modal="true" :aria-labelledby="'action-title'">
          <button class="modal-close" type="button" aria-label="Close dialog" :disabled="actionLoading" @click="closeAction">
            <X :size="18" />
          </button>
          <span class="modal-icon" :class="{ 'hold-icon': activeAction.type === 'hold' }">
            <Check v-if="activeAction.type === 'clear'" :size="20" />
            <CircleHelp v-else :size="20" />
          </span>
          <p class="panel-kicker">{{ officeTitle }} <span>·</span> OFFICE ACTION</p>
          <h2 id="action-title">{{ activeAction.type === 'hold' ? 'Place student on hold' : 'Sign off this student' }}</h2>
          <p class="modal-student">{{ studentName(activeStudent) }} <span>·</span> {{ studentIdentifier(activeStudent) }}</p>
          <form @submit.prevent="submitAction">
            <label class="form-label" for="action-remarks">{{ activeAction.type === 'hold' ? 'Reason for hold' : 'Sign-off note' }}<span v-if="activeAction.type === 'hold'"> *</span></label>
            <textarea
              id="action-remarks"
              v-model="actionRemarks"
              rows="3"
              :required="activeAction.type === 'hold'"
              :placeholder="activeAction.type === 'hold' ? 'Explain what needs attention…' : 'Add an optional note…'"
            ></textarea>
            <template v-if="activeAction.type === 'hold'">
              <label class="form-label amount-label" for="amount-due">Amount due <span class="optional">(optional)</span></label>
              <div class="amount-input">
                <span>₱</span>
                <input id="amount-due" v-model="amountDue" type="number" min="0" step="0.01" placeholder="0.00" />
              </div>
            </template>
            <p v-if="actionError" class="modal-error" role="alert">{{ actionError }}</p>
            <div class="modal-actions">
              <button class="cancel-button" type="button" :disabled="actionLoading" @click="closeAction">Cancel</button>
              <button class="confirm-button" :class="{ 'confirm-hold': activeAction.type === 'hold' }" type="submit" :disabled="actionLoading">
                <LoaderCircle v-if="actionLoading" class="spin" :size="15" />
                <Check v-else-if="activeAction.type === 'clear'" :size="15" />
                <CircleHelp v-else :size="15" />
                {{ actionLoading ? 'Saving…' : activeAction.type === 'hold' ? 'Place on hold' : 'Confirm sign-off' }}
              </button>
            </div>
          </form>
        </section>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.staff-page {
  --canvas: #f9f9f9;
  --surface: #fff;
  --ink: #1a1a1a;
  --muted: #878787;
  --line: #e8e8e8;
  --green: #77937c;
  --green-soft: #edf2ed;
  --blue: #2988c1;
  min-height: 100vh;
  background:
    radial-gradient(ellipse at 86% 0%, rgb(119 147 124 / 7%), transparent 29rem),
    var(--canvas);
  color: var(--ink);
  font-family: "Manrope", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  -webkit-font-smoothing: antialiased;
}

.staff-page,
.staff-page * { box-sizing: border-box; }

.staff-header {
  position: sticky;
  z-index: 5;
  top: 0;
  display: flex;
  height: 72px;
  align-items: center;
  justify-content: space-between;
  padding-inline: max(32px, calc((100vw - 1200px) / 2));
  border-bottom: 1px solid rgb(232 232 232 / 75%);
  background: rgb(249 249 249 / 86%);
  backdrop-filter: blur(16px);
}

.brand,
.header-right,
.identity,
.logout-button,
.brand-mark,
.summary-top,
.summary-foot,
.staff-footer,
.panel-footer,
.refresh-button,
.filter-tabs,
.search-box,
.student-cell,
.row-actions,
.status-badge,
.select-wrap,
.modal-actions,
.amount-input {
  display: flex;
  align-items: center;
}

.brand {
  gap: 10px;
  color: var(--ink);
  text-decoration: none;
}

.brand-mark {
  width: 31px;
  height: 31px;
  justify-content: center;
  border-radius: 9px;
  background: var(--ink);
  color: white;
}

.brand-name { font-size: 13px; font-weight: 750; letter-spacing: -.045em; }
.brand-name span { color: #777; font-weight: 550; }
.header-right { gap: 24px; }
.identity { gap: 10px; }

.identity-avatar {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border: 1px solid #e8e8e8;
  border-radius: 50%;
  background: #f1f1f1;
  color: #5a5a5a;
  font-size: 12px;
  font-weight: 700;
}

.identity-copy { display: grid; gap: 3px; }
.identity-copy strong { font-size: 11px; font-weight: 700; }
.identity-copy small { color: var(--muted); font-size: 8px; font-weight: 700; letter-spacing: .09em; }
.identity-copy small span { padding-inline: 3px; color: var(--green); }

.logout-button {
  gap: 7px;
  padding: 9px 12px;
  border: 1px solid #e5e5e5;
  border-radius: 999px;
  background: transparent;
  color: #666;
  cursor: pointer;
  font: inherit;
  font-size: 10px;
  font-weight: 650;
  transition: background .2s, color .2s, border-color .2s;
}
.logout-button:hover { border-color: #d7d7d7; background: white; color: var(--ink); }

.staff-main { width: min(1120px, calc(100% - 64px)); margin-inline: auto; }
.welcome-row { display: flex; align-items: end; justify-content: space-between; gap: 24px; padding: 66px 0 34px; animation: rise-in .7s cubic-bezier(.22, 1, .36, 1) both; }
.eyebrow,.panel-kicker { margin: 0; color: var(--muted); font-size: 9px; font-weight: 750; letter-spacing: .13em; }
.eyebrow { display: flex; align-items: center; gap: 8px; }
.live-dot,.status-spark { width: 6px; height: 6px; border-radius: 50%; background: var(--green); }
.live-dot { box-shadow: 0 0 0 3px rgb(119 147 124 / 13%); }
.eyebrow-divider { color: #c1c1c1; }
.welcome-copy h1 { margin: 14px 0 0; font-size: clamp(32px, 4vw, 46px); font-weight: 600; letter-spacing: -.075em; line-height: 1.12; }
.welcome-copy h1 span { color: var(--green); }
.welcome-description { margin: 11px 0 0; color: #777; font-size: 12px; line-height: 1.7; }

.office-picker { width: 210px; flex: 0 0 auto; }
.office-picker label { display: block; margin: 0 0 8px 3px; color: var(--muted); font-size: 8px; font-weight: 750; letter-spacing: .12em; }
.select-wrap { position: relative; gap: 10px; height: 44px; padding: 0 13px; border: 1px solid #e5e5e5; border-radius: 7px; background: rgb(255 255 255 / 82%); color: var(--green); }
.select-wrap select { width: 100%; appearance: none; border: 0; outline: 0; background: transparent; color: #333; font: inherit; font-size: 11px; font-weight: 700; cursor: pointer; }
.select-wrap select:disabled { cursor: default; }
.select-arrow { flex: 0 0 auto; color: #969696; }

.summary-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 13px; margin-bottom: 20px; }
.summary-card { position: relative; min-height: 145px; padding: 19px 19px 16px; overflow: hidden; border: 1px solid var(--line); border-radius: 9px; background: var(--surface); box-shadow: 0 2px 12px rgb(0 0 0 / 2%); animation: rise-in .72s cubic-bezier(.22, 1, .36, 1) both; animation-delay: calc(var(--card-order) * 85ms + 100ms); }
.summary-card::after { position: absolute; right: -24px; bottom: -34px; width: 92px; height: 92px; border: 1px solid rgb(119 147 124 / 10%); border-radius: 50%; content: ""; }
.summary-card::before { position: absolute; right: -8px; bottom: -18px; width: 60px; height: 60px; border: 1px solid rgb(119 147 124 / 9%); border-radius: 50%; content: ""; }
.summary-top,.summary-foot { justify-content: space-between; }
.summary-label { color: var(--muted); font-size: 8px; font-weight: 750; letter-spacing: .12em; }
.summary-icon { display: grid; width: 29px; height: 29px; place-items: center; border-radius: 7px; background: #f4f4f4; color: #6b6b6b; }
.summary-cleared .summary-icon { background: var(--green-soft); color: #59715e; }
.summary-hold .summary-icon { background: #fcf7ee; color: #a56a1e; }
.summary-pending .summary-icon { background: #f1f7fb; color: #39799a; }
.summary-value { margin-top: 11px; font-size: 31px; font-weight: 600; letter-spacing: -.065em; line-height: 1; font-variant-numeric: tabular-nums; }
.summary-foot { position: relative; z-index: 1; margin-top: 13px; color: #898989; font-size: 9px; }
.foot-arrow { color: #a2a2a2; transition: transform .22s cubic-bezier(.22, 1, .36, 1); }
.summary-total:hover .foot-arrow { transform: translateX(3px); }
.summary-cleared .status-spark { background: #6d9475; }
.summary-hold .status-spark { background: #cb9445; }
.summary-pending .status-spark { background: #73a1bd; }

.records-panel { overflow: hidden; border: 1px solid var(--line); border-radius: 10px; background: var(--surface); box-shadow: 0 4px 18px rgb(0 0 0 / 3%); animation: rise-in .8s .26s cubic-bezier(.22, 1, .36, 1) both; }
.panel-heading { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 25px 26px 21px; }
.panel-kicker { font-size: 8px; }
.panel-kicker span { padding-inline: 4px; color: var(--green); }
.panel-heading h2 { margin: 7px 0 0; font-size: 19px; font-weight: 650; letter-spacing: -.045em; }
.panel-subtitle { margin: 5px 0 0; color: #858585; font-size: 10px; line-height: 1.6; }
.refresh-button { gap: 7px; min-height: 34px; padding: 0 12px; border: 1px solid #e6e6e6; border-radius: 6px; background: white; color: #595959; cursor: pointer; font: inherit; font-size: 9px; font-weight: 700; transition: border-color .2s, background .2s, transform .2s; }
.refresh-button:hover:not(:disabled) { transform: translateY(-1px); border-color: #d6d6d6; background: #fafafa; }
.refresh-button:disabled { cursor: wait; opacity: .7; }

.record-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 13px 26px; border-block: 1px solid #f0f0f0; background: #fdfdfd; }
.search-box { width: min(300px, 100%); height: 35px; gap: 8px; padding: 0 10px; border: 1px solid #e9e9e9; border-radius: 5px; background: white; color: #a0a0a0; }
.search-box:focus-within { border-color: #a9b9ac; box-shadow: 0 0 0 3px rgb(119 147 124 / 9%); }
.search-box input { width: 100%; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--ink); font: inherit; font-size: 10px; }
.search-box input::placeholder { color: #aaa; }
.search-box kbd { display: grid; width: 18px; height: 19px; flex: 0 0 auto; place-items: center; border: 1px solid #e8e8e8; border-radius: 3px; color: #aaa; font: inherit; font-size: 9px; }
.filter-tabs { gap: 3px; padding: 3px; border: 1px solid #ededed; border-radius: 6px; background: #f8f8f8; }
.filter-tabs button { padding: 6px 9px; border: 0; border-radius: 4px; background: transparent; color: #858585; cursor: pointer; font: inherit; font-size: 9px; font-weight: 650; transition: background .2s, color .2s, box-shadow .2s; }
.filter-tabs button:hover { color: #444; }
.filter-tabs button.active { background: white; color: #292929; box-shadow: 0 1px 3px rgb(0 0 0 / 8%); }

.inline-error { display: flex; justify-content: space-between; gap: 12px; margin: 15px 26px 0; padding: 10px 12px; border: 1px solid #f0d7d4; border-radius: 5px; background: #fff8f7; color: #9c433b; font-size: 10px; }
.inline-error button { border: 0; background: transparent; color: inherit; cursor: pointer; font: inherit; font-weight: 750; text-decoration: underline; }
.table-wrap { min-height: 190px; overflow-x: auto; }
table { width: 100%; border-collapse: collapse; text-align: left; }
thead { height: 39px; background: #fff; }
th { padding: 0 15px; color: #a0a0a0; font-size: 7px; font-weight: 750; letter-spacing: .12em; white-space: nowrap; }
th:first-child,td:first-child { padding-left: 26px; }
th:last-child,td:last-child { padding-right: 26px; text-align: right; }
tbody tr { height: 64px; border-top: 1px solid #f1f1f1; transition: background .18s; }
tbody tr:hover { background: #fcfcfb; }
td { padding: 8px 15px; color: #454545; font-size: 10px; }
.student-cell { gap: 10px; min-width: 170px; }
.student-avatar { display: grid; width: 30px; height: 30px; flex: 0 0 auto; place-items: center; border: 1px solid #e9e9e9; border-radius: 50%; background: #f7f7f7; color: #747474; font-size: 10px; font-weight: 700; }
.student-detail { display: grid; gap: 4px; }
.student-detail strong { color: #303030; font-size: 10px; font-weight: 700; }
.student-detail small { color: #929292; font-size: 8px; font-variant-numeric: tabular-nums; }
.status-badge { width: fit-content; gap: 6px; padding: 5px 8px; border-radius: 4px; background: #f2f2f2; color: #6d6d6d; font-size: 8px; font-weight: 700; white-space: nowrap; }
.status-badge > span { width: 5px; height: 5px; border-radius: 50%; background: #aaa; }
.status-cleared { background: #edf2ed; color: #526a57; }
.status-cleared > span { background: #6c9273; }
.status-hold { background: #fcf5e9; color: #9a671e; }
.status-hold > span { background: #c68d34; }
.status-pending { background: #f1f7fb; color: #477a96; }
.status-pending > span { background: #7aa4bb; }
.note-cell { max-width: 220px; overflow: hidden; color: #7c7c7c; text-overflow: ellipsis; white-space: nowrap; }
.amount-cell { color: #5e5e5e; font-variant-numeric: tabular-nums; white-space: nowrap; }
.row-actions { justify-content: flex-end; gap: 6px; white-space: nowrap; }
.row-actions button { display: inline-flex; height: 29px; align-items: center; justify-content: center; gap: 5px; border: 1px solid #e8e8e8; border-radius: 5px; background: white; color: #636363; cursor: pointer; font: inherit; font-size: 9px; font-weight: 700; transition: background .18s, border-color .18s, color .18s, transform .18s; }
.row-actions button:hover:not(:disabled) { transform: translateY(-1px); }
.row-actions button:disabled { cursor: not-allowed; opacity: .45; }
.action-clear { padding: 0 9px; }
.action-clear:hover:not(:disabled) { border-color: #c5d5c8; background: #f5f8f5; color: #526a57; }
.row-actions .action-more { width: 29px; padding: 0; color: #aa7a36; }
.row-actions .action-more:hover:not(:disabled) { border-color: #ead9bc; background: #fdf8f0; }

.table-state { display: flex; min-height: 190px; align-items: center; justify-content: center; gap: 10px; color: #8b8b8b; font-size: 10px; }
.empty-state { flex-direction: column; gap: 8px; padding: 22px; text-align: center; }
.empty-icon { display: grid; width: 40px; height: 40px; place-items: center; border: 1px solid #e9e9e9; border-radius: 50%; background: #fafafa; color: #8a8a8a; }
.empty-state strong { margin-top: 3px; color: #454545; font-size: 11px; }
.empty-state > span:last-of-type { color: #929292; font-size: 9px; }
.empty-state button { display: inline-flex; align-items: center; gap: 6px; margin-top: 5px; border: 0; background: transparent; color: #58765e; cursor: pointer; font: inherit; font-size: 9px; font-weight: 750; }
.panel-footer { justify-content: space-between; gap: 14px; min-height: 43px; padding: 0 26px; border-top: 1px solid #f0f0f0; color: #9a9a9a; font-size: 8px; }
.panel-footer p { display: flex; align-items: center; gap: 6px; margin: 0; }
.panel-footer p svg { color: var(--green); }
.panel-footer strong { color: #727272; font-weight: 750; }
.staff-footer { justify-content: space-between; gap: 16px; padding: 25px 0 34px; color: #9b9b9b; font-size: 8px; }
.staff-footer span:first-child { color: #777; font-weight: 700; }
.empty-office { display: flex; align-items: center; gap: 14px; margin-top: 42px; padding: 22px; border: 1px solid var(--line); border-radius: 9px; background: white; animation: rise-in .7s cubic-bezier(.22, 1, .36, 1) both; }
.empty-office .empty-icon { color: var(--green); }
.empty-office h2 { margin: 0; font-size: 14px; }
.empty-office p { margin: 5px 0 0; color: #7e7e7e; font-size: 10px; }

.toast-message { position: fixed; z-index: 20; right: 24px; bottom: 24px; display: flex; align-items: center; gap: 9px; max-width: calc(100vw - 32px); padding: 13px 16px; border: 1px solid #dfe9e0; border-radius: 7px; background: #fff; box-shadow: 0 8px 30px rgb(0 0 0 / 10%); color: #536f58; font-size: 10px; font-weight: 700; }
.toast-message svg { flex: 0 0 auto; }
.modal-backdrop { position: fixed; z-index: 30; inset: 0; display: grid; place-items: center; padding: 20px; background: rgb(26 26 26 / 35%); backdrop-filter: blur(5px); }
.action-modal { position: relative; width: min(430px, 100%); padding: 27px; border: 1px solid #eee; border-radius: 11px; background: white; box-shadow: 0 24px 80px rgb(0 0 0 / 18%); }
.modal-close { position: absolute; top: 16px; right: 16px; display: grid; width: 30px; height: 30px; place-items: center; border: 0; border-radius: 50%; background: #f5f5f5; color: #777; cursor: pointer; }
.modal-close:disabled { cursor: wait; opacity: .6; }
.modal-icon { display: grid; width: 39px; height: 39px; margin-bottom: 20px; place-items: center; border-radius: 9px; background: var(--green-soft); color: #59715e; }
.modal-icon.hold-icon { background: #fcf5e9; color: #a56a1e; }
.action-modal h2 { margin: 8px 0 0; font-size: 21px; font-weight: 650; letter-spacing: -.05em; }
.modal-student { margin: 7px 0 20px; color: #777; font-size: 10px; }
.modal-student span { padding-inline: 4px; color: #b6b6b6; }
.form-label { display: block; margin: 0 0 7px; color: #555; font-size: 9px; font-weight: 750; }
.form-label > span:not(.optional) { color: #b96246; }
.action-modal textarea,.amount-input input { width: 100%; border: 1px solid #e6e6e6; border-radius: 5px; outline: 0; background: #fdfdfd; color: #333; font: inherit; font-size: 10px; }
.action-modal textarea { min-height: 82px; padding: 10px 11px; resize: vertical; line-height: 1.6; }
.action-modal textarea:focus,.amount-input:focus-within { border-color: #a9b9ac; box-shadow: 0 0 0 3px rgb(119 147 124 / 9%); }
.action-modal textarea::placeholder,.amount-input input::placeholder { color: #aaa; }
.amount-label { margin-top: 14px; }
.optional { color: #999; font-weight: 500; }
.amount-input { height: 37px; gap: 7px; padding-left: 10px; border: 1px solid #e6e6e6; border-radius: 5px; background: #fdfdfd; color: #888; font-size: 10px; }
.amount-input input { height: 100%; border: 0; background: transparent; box-shadow: none; }
.modal-error { margin: 12px 0 0; color: #a34339; font-size: 9px; line-height: 1.5; }
.modal-actions { justify-content: flex-end; gap: 8px; margin-top: 22px; }
.modal-actions button { display: inline-flex; height: 36px; align-items: center; justify-content: center; gap: 6px; padding: 0 13px; border: 1px solid #e6e6e6; border-radius: 5px; background: white; color: #666; cursor: pointer; font: inherit; font-size: 9px; font-weight: 750; transition: opacity .2s, transform .2s; }
.modal-actions button:hover:not(:disabled) { transform: translateY(-1px); }
.modal-actions button:disabled { cursor: wait; opacity: .65; }
.modal-actions .confirm-button { border-color: var(--ink); background: var(--ink); color: white; }
.modal-actions .confirm-button.confirm-hold { border-color: #a76e24; background: #a76e24; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; clip-path: inset(50%); }
.spin { animation: spin .9s linear infinite; }

.record-enter-active,.record-leave-active { transition: opacity .2s, transform .2s; }
.record-enter-from,.record-leave-to { opacity: 0; transform: translateY(7px); }
.record-leave-active { position: absolute; }
.modal-enter-active,.modal-leave-active,.toast-enter-active,.toast-leave-active { transition: opacity .22s, transform .22s cubic-bezier(.22, 1, .36, 1); }
.modal-enter-from,.modal-leave-to { opacity: 0; }
.modal-enter-from .action-modal,.modal-leave-to .action-modal { transform: translateY(10px) scale(.98); }
.action-modal { transition: transform .22s cubic-bezier(.22, 1, .36, 1); }
.toast-enter-from,.toast-leave-to { opacity: 0; transform: translateY(8px); }
@keyframes rise-in { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 800px) {
  .staff-header { padding-inline: 24px; }
  .staff-main { width: calc(100% - 48px); }
  .welcome-row { padding-top: 49px; }
  .summary-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .record-toolbar { align-items: flex-start; flex-direction: column; }
  .search-box { width: 100%; }
  .filter-tabs { max-width: 100%; overflow-x: auto; }
  .filter-tabs button { white-space: nowrap; }
}

@media (max-width: 560px) {
  .staff-header { height: 63px; padding-inline: 18px; }
  .brand { gap: 7px; }
  .brand-mark { width: 28px; height: 28px; }
  .brand-name { font-size: 11px; }
  .header-right { gap: 10px; }
  .identity { gap: 7px; }
  .identity-avatar { width: 29px; height: 29px; }
  .identity-copy strong { max-width: 100px; overflow: hidden; font-size: 9px; text-overflow: ellipsis; white-space: nowrap; }
  .identity-copy small { max-width: 105px; overflow: hidden; font-size: 7px; text-overflow: ellipsis; white-space: nowrap; }
  .logout-button { width: 31px; height: 31px; justify-content: center; padding: 0; }
  .logout-button span { display: none; }
  .staff-main { width: calc(100% - 36px); }
  .welcome-row { align-items: flex-start; flex-direction: column; gap: 20px; padding: 40px 0 25px; }
  .welcome-copy h1 { font-size: 36px; }
  .welcome-description { max-width: 330px; font-size: 10px; }
  .office-picker { width: min(100%, 280px); }
  .summary-grid { gap: 9px; }
  .summary-card { min-height: 129px; padding: 14px; }
  .summary-label { font-size: 7px; }
  .summary-icon { width: 26px; height: 26px; }
  .summary-value { font-size: 27px; }
  .summary-foot { font-size: 8px; }
  .panel-heading { align-items: flex-start; padding: 20px 16px 17px; }
  .panel-heading h2 { font-size: 17px; }
  .panel-subtitle { max-width: 230px; font-size: 9px; }
  .refresh-button { padding-inline: 9px; }
  .refresh-button span { display: none; }
  .record-toolbar { padding: 11px 16px; }
  .filter-tabs { width: 100%; justify-content: space-between; }
  .filter-tabs button { padding-inline: 7px; font-size: 8px; }
  table { min-width: 650px; }
  th:first-child,td:first-child { padding-left: 16px; }
  th:last-child,td:last-child { padding-right: 16px; }
  .panel-footer { align-items: flex-start; flex-direction: column; justify-content: center; gap: 4px; padding: 9px 16px; }
  .staff-footer { align-items: flex-start; flex-direction: column; gap: 6px; }
  .empty-office { align-items: flex-start; padding: 16px; }
  .empty-office p { line-height: 1.6; }
  .action-modal { padding: 23px 20px; }
}

@media (prefers-reduced-motion: reduce) {
  .staff-page *,
  .staff-page *::before,
  .staff-page *::after { scroll-behavior: auto !important; animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; }
}
</style>
