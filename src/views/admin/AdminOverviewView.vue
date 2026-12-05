<script setup>
import { computed, onMounted, ref } from 'vue'
import { Calendar, Loader2, RefreshCw, TrendingDown, TrendingUp } from 'lucide-vue-next'
import ClearanceAreaChart from '@/components/admin/ClearanceAreaChart.vue'
import ClearanceStatusPill from '@/components/admin/ClearanceStatusPill.vue'
import { useAdminSummary } from '@/composables/useAdminSummary'
import { extractApiError } from '@/services/api'
import { hubApi } from '@/services/hubApi'

const {
  students,
  deadlineInfo,
  workingDays,
  auditLogs,
  refreshSummary,
  updateDeadline: setSummaryDeadline,
} = useAdminSummary()

const holdSummary = ref(null)
const deadlineLoading = ref(false)
const syncing = ref(false)
const syncBanner = ref(null)

const stats = computed(() => {
  const total = students.value.length
  const completed = students.value.filter((s) => s.status?.toLowerCase() === 'completed').length
  const inProgress = students.value.filter((s) => s.status?.toLowerCase() === 'in_progress').length
  const pending = students.value.filter((s) => s.status?.toLowerCase() === 'pending').length
  const holds = holdSummary.value?.total_holds ?? 0
  const rate = total ? Math.round((completed / total) * 100) : 0
  return { total, completed, inProgress, pending, holds, rate }
})

const kpiCards = computed(() => [
  {
    label: 'Total Students',
    value: stats.value.total,
    badge: 'Synced',
    trendUp: true,
    footTitle: 'Registrar masterlist active',
    footSub: 'Across 4 DNSC offices',
    to: '/admin/clearances',
  },
  {
    label: 'Fully Cleared',
    value: stats.value.completed,
    badge: `${stats.value.rate}%`,
    trendUp: true,
    footTitle: 'Eligible for QR slip',
    footSub: 'All office sign-offs complete',
    to: '/admin/clearances?status=completed',
  },
  {
    label: 'Pending Sign-Off',
    value: stats.value.pending,
    badge: stats.value.inProgress > 0 ? `${stats.value.inProgress} in progress` : 'Awaiting',
    trendUp: true,
    footTitle: 'No holds, awaiting offices',
    footSub: 'Remaining office approvals',
    to: '/admin/clearances?status=pending',
  },
  {
    label: 'Active Holds',
    value: stats.value.holds,
    badge: stats.value.holds > 0 ? 'Attention' : 'Clear',
    trendUp: stats.value.holds === 0,
    footTitle: stats.value.holds > 0 ? 'Obligations flagged' : 'Zero active holds',
    footSub: 'Students with office issues',
    to: '/admin/clearances?hold=1',
  },
])

const recentActivity = computed(() => auditLogs.value.slice(0, 5))

async function loadOverviewExtras() {
  try {
    holdSummary.value = await hubApi.getHoldSummary()
  } catch {
    holdSummary.value = null
  }
}

async function handleSyncRegistrar() {
  syncing.value = true
  syncBanner.value = null
  try {
    const res = await hubApi.syncRegistrar()
    syncBanner.value = { type: 'ok', text: res.message || 'Registrar masterlist synchronized.' }
    await Promise.all([refreshSummary(), loadOverviewExtras()])
  } catch (err) {
    syncBanner.value = { type: 'err', text: extractApiError(err, 'Failed to sync Registrar API.') }
  } finally {
    syncing.value = false
  }
}

async function updateDeadline(days = workingDays.value) {
  deadlineLoading.value = true
  try {
    await setSummaryDeadline(days)
  } finally {
    deadlineLoading.value = false
  }
}

const deadlineDisplay = computed(() => {
  const info = deadlineInfo.value
  if (!info) return null
  const rawTarget = info.deadline_date || info.deadline
  const rawStart = info.start_date || new Date().toISOString().slice(0, 10)
  const targetDate = rawTarget ? new Date(`${rawTarget}T00:00:00`) : null
  const startDate = rawStart ? new Date(`${rawStart}T00:00:00`) : null
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  let countdownLabel = `${info.working_days || workingDays.value} working days`
  if (targetDate && !Number.isNaN(targetDate.getTime())) {
    const diffDays = Math.round((targetDate - today) / 86400000)
    if (diffDays === 0) countdownLabel = 'Due today'
    else if (diffDays > 0) countdownLabel = `${diffDays} calendar day${diffDays === 1 ? '' : 's'} left`
    else countdownLabel = `${Math.abs(diffDays)} day${Math.abs(diffDays) === 1 ? '' : 's'} past`
  }

  let elapsedPct = 18
  if (startDate && targetDate && targetDate > startDate) {
    const totalSpan = targetDate - startDate
    const elapsed = Math.max(0, Math.min(totalSpan, today - startDate))
    elapsedPct = Math.max(12, Math.min(100, Math.round((elapsed / totalSpan) * 100)))
  }

  return {
    formattedTarget:
      targetDate && !Number.isNaN(targetDate.getTime())
        ? targetDate.toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
        : rawTarget || '—',
    formattedStart:
      startDate && !Number.isNaN(startDate.getTime())
        ? startDate.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })
        : rawStart,
    formattedEndShort:
      targetDate && !Number.isNaN(targetDate.getTime())
        ? targetDate.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })
        : rawTarget || '—',
    countdownLabel,
    elapsedPct,
    workingDaysCount: info.working_days || workingDays.value,
    holidays: info.observed_holidays || [],
  }
})

function formatShortHolidayDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(`${dateStr}T00:00:00`)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })
}

function formatDateTime(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })
}

onMounted(() => {
  loadOverviewExtras()
})
</script>

<template>
  <div class="overview-page">
    <div class="page-head admin-stagger" style="--stagger: 0">
      <div>
        <h1>Overview</h1>
        <p>Clearance progress, interactive analytics, and holiday-aware deadlines for 1S 2026&ndash;2027.</p>
      </div>

      <button
        type="button"
        @click="handleSyncRegistrar"
        :disabled="syncing"
        class="sync-btn"
      >
        <Loader2 v-if="syncing" :size="14" class="animate-spin" />
        <RefreshCw v-else :size="14" />
        <span>{{ syncing ? 'Syncing...' : 'Sync Registrar' }}</span>
      </button>
    </div>

    <p v-if="syncBanner" class="sync-banner" :class="syncBanner.type" role="status">
      {{ syncBanner.text }}
    </p>

    <!-- Dashboard-01 Gradient SectionCards -->
    <section class="kpi-grid" aria-label="Clearance summary metrics">
      <RouterLink
        v-for="(card, idx) in kpiCards"
        :key="card.label"
        :to="card.to"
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
      </RouterLink>
    </section>

    <!-- Interactive Area Chart (Dashboard-01) -->
    <div class="admin-stagger" style="--stagger: 5">
      <ClearanceAreaChart :students="students" :audit-logs="auditLogs" />
    </div>

    <!-- Deadline + Recent Audit Activity -->
    <section class="detail-grid">
      <article class="panel-card admin-stagger" style="--stagger: 6">
        <div class="panel-head">
          <div>
            <h2>Clearance Deadline</h2>
            <p>Nager.Date Philippine holidays</p>
          </div>
          <div class="horizon-tabs" role="tablist" aria-label="Working day window">
            <button
              v-for="d in [5, 10, 15, 20]"
              :key="d"
              type="button"
              role="tab"
              :aria-selected="workingDays === d"
              :disabled="deadlineLoading"
              @click="updateDeadline(d)"
              class="horizon-tab"
              :class="{ active: workingDays === d }"
            >
              {{ d }}d
            </button>
          </div>
        </div>

        <div v-if="deadlineDisplay" class="deadline-body">
          <div class="deadline-hero">
            <div class="deadline-hero-top">
              <span class="deadline-kicker">
                <Calendar :size="12" />
                Target Deadline
              </span>
              <span class="countdown-pill">{{ deadlineDisplay.countdownLabel }}</span>
            </div>

            <strong class="deadline-date-text">{{ deadlineDisplay.formattedTarget }}</strong>

            <div class="timeline-wrap">
              <div class="timeline-labels">
                <span>Start &middot; {{ deadlineDisplay.formattedStart }}</span>
                <span>{{ deadlineDisplay.workingDaysCount }} working days</span>
                <span>{{ deadlineDisplay.formattedEndShort }}</span>
              </div>
              <div class="timeline-track">
                <span :style="{ width: `${deadlineDisplay.elapsedPct}%` }"></span>
              </div>
            </div>
          </div>

          <div class="holiday-list">
            <p class="sub-label">Observed Holidays Skipped</p>
            <div v-if="deadlineDisplay.holidays.length" class="holiday-chips">
              <span v-for="h in deadlineDisplay.holidays" :key="h.date || h" class="holiday-chip">
                <strong v-if="h.date">{{ formatShortHolidayDate(h.date) }}</strong>
                <span>{{ h.name || h.localName || h }}</span>
              </span>
            </div>
            <p v-else class="empty-muted">No Philippine public holidays fall within this window.</p>
          </div>
        </div>
        <p v-else class="empty-muted">Loading deadline schedule...</p>
      </article>

      <article class="panel-card admin-stagger" style="--stagger: 7">
        <div class="panel-head">
          <div>
            <h2>Recent Activity</h2>
            <p>Latest sign-offs and system events</p>
          </div>
          <RouterLink to="/admin/logs" class="panel-link">All logs &rarr;</RouterLink>
        </div>

        <div v-if="recentActivity.length" class="activity-list">
          <div v-for="log in recentActivity" :key="log.id" class="activity-row">
            <div class="activity-left">
              <ClearanceStatusPill :status="log.action" />
              <span class="activity-title">
                {{ log.entity_type || 'clearance' }} #{{ log.entity_id }}
              </span>
              <small class="activity-actor">by {{ log.actor_id || log.actor_type || 'system' }}</small>
            </div>
            <span class="activity-time mono">{{ formatDateTime(log.created_at) }}</span>
          </div>
        </div>
        <p v-else class="empty-muted">No audit activity recorded yet.</p>
      </article>
    </section>
  </div>
</template>

<style scoped>
.overview-page {
  display: grid;
  gap: 20px;
  min-width: 0;
}

.page-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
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

.sync-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 36px;
  padding: 0 14px;
  border: 1px solid var(--adm-border);
  border-radius: 8px;
  background: var(--adm-surface);
  color: var(--adm-ink);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease;
}

.sync-btn:hover:not(:disabled) {
  border-color: var(--accent-border);
  background: var(--accent-tint);
  color: var(--accent-ink);
}

.sync-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.sync-banner {
  margin: 0;
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 12.5px;
  font-weight: 500;
}

.sync-banner.ok {
  border: 1px solid var(--accent-border);
  background: var(--accent-tint);
  color: var(--accent-ink);
}

.sync-banner.err {
  border: 1px solid var(--adm-pill-warn-ink);
  background: var(--adm-pill-warn-bg);
  color: var(--adm-pill-warn-ink);
}

/* Dashboard-01 Gradient SectionCards */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(1, minmax(0, 1fr));
  gap: 14px;
}

.kpi-card {
  padding: 18px 20px;
  border: 1px solid var(--adm-border);
  border-radius: 12px;
  background: linear-gradient(to top, var(--accent-tint) -45%, var(--adm-surface) 70%);
  color: inherit;
  text-decoration: none;
  display: grid;
  gap: 12px;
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
  display: inline-flex;
  align-items: center;
  gap: 4px;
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

.detail-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

.panel-card {
  padding: 20px 22px;
  border: 1px solid var(--adm-border);
  border-radius: 12px;
  background: var(--adm-surface);
  min-width: 0;
}

.panel-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 14px;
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

.panel-link {
  color: var(--accent-ink);
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
}

.panel-link:hover {
  text-decoration: underline;
}

.horizon-tabs {
  display: inline-flex;
  gap: 3px;
  padding: 3px;
  border: 1px solid var(--adm-border);
  border-radius: 8px;
  background: var(--adm-surface-muted);
}

.horizon-tab {
  height: 26px;
  padding: 0 9px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--adm-muted);
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}

.horizon-tab.active {
  background: var(--adm-surface);
  color: var(--adm-ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.horizon-tab:disabled {
  opacity: 0.6;
  cursor: wait;
}

.deadline-body {
  padding-top: 16px;
  display: grid;
  gap: 16px;
}

.deadline-hero {
  padding: 15px 16px;
  border-radius: 10px;
  background: linear-gradient(to bottom right, var(--accent-tint), var(--adm-surface-muted));
  border: 1px solid var(--accent-border);
  display: grid;
  gap: 10px;
}

.deadline-hero-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.deadline-kicker {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--accent-ink);
  font-size: 10.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.countdown-pill {
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--adm-surface);
  border: 1px solid var(--accent-border);
  color: var(--accent-ink);
  font-size: 11px;
  font-weight: 600;
}

.deadline-date-text {
  color: var(--adm-ink);
  font-size: 20px;
  font-weight: 650;
  letter-spacing: -0.025em;
}

.timeline-wrap {
  display: grid;
  gap: 6px;
  padding-top: 2px;
}

.timeline-labels {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 10.5px;
  color: var(--adm-muted);
}

.timeline-track {
  height: 5px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--adm-border);
}

.timeline-track span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--accent-primary);
  transition: width 0.45s var(--ease-emerge);
}

.sub-label {
  margin: 0 0 8px;
  color: var(--adm-muted);
  font-size: 11px;
  font-weight: 600;
}

.holiday-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.holiday-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 10px;
  border: 1px solid var(--adm-border);
  border-radius: 8px;
  background: var(--adm-surface-muted);
  font-size: 11.5px;
  color: var(--adm-ink);
}

.holiday-chip strong {
  color: var(--accent-ink);
  font-weight: 700;
}

.activity-list {
  display: grid;
}

.activity-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 14px;
  padding: 12px 0;
  border-bottom: 1px solid var(--adm-border-subtle);
}

.activity-row:last-child {
  border-bottom: 0;
}

.activity-left {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.activity-title {
  font-size: 13px;
  font-weight: 600;
}

.activity-actor,
.activity-time {
  color: var(--adm-muted);
  font-size: 11.5px;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-variant-numeric: tabular-nums;
}

.empty-muted {
  margin: 14px 0 0;
  color: var(--adm-muted);
  font-size: 12.5px;
}

@media (min-width: 640px) {
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1024px) {
  .kpi-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .detail-grid {
    grid-template-columns: 0.95fr 1.05fr;
  }
}
</style>
