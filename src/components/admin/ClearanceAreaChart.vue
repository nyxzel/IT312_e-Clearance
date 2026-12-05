<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  students: { type: Array, default: () => [] },
  auditLogs: { type: Array, default: () => [] },
})

const viewMode = ref('offices')
const hoveredIndex = ref(null)

const chartSeries = computed(() => {
  if (viewMode.value === 'programs') {
    const map = new Map()
    for (const s of props.students) {
      const key = s.program || 'Other'
      if (!map.has(key)) map.set(key, { label: key, cleared: 0, total: 0 })
      const entry = map.get(key)
      entry.total += 1
      if (s.status?.toLowerCase() === 'completed') entry.cleared += 1
    }
    const entries = [...map.values()]
    return entries.length
      ? entries.map((e) => ({
          label: e.label,
          value: e.total ? Math.round((e.cleared / e.total) * 100) : 0,
          primaryText: `${e.cleared} of ${e.total} completed`,
          secondaryText: `${e.total ? Math.round((e.cleared / e.total) * 100) : 0}% completion`,
        }))
      : [
          { label: 'BSIT', value: 0, primaryText: '0 of 0', secondaryText: 'No records' },
          { label: 'BSCS', value: 0, primaryText: '0 of 0', secondaryText: 'No records' },
        ]
  }

  if (viewMode.value === 'activity') {
    const days = []
    const now = new Date()
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(now)
      d.setDate(now.getDate() - offset)
      const isoPrefix = d.toISOString().slice(0, 10)
      const label = d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })
      const count = props.auditLogs.filter((l) => String(l.created_at || '').startsWith(isoPrefix)).length
      days.push({
        label,
        value: count,
        primaryText: `${count} audit event${count === 1 ? '' : 's'}`,
        secondaryText: isoPrefix,
      })
    }
    return days
  }

  // Default: 'offices'
  const offices = ['Registrar', 'Library', 'Accounting', 'Student Affairs']
  const total = props.students.length
  return offices.map((office) => {
    let cleared = 0
    let holds = 0
    for (const s of props.students) {
      const item = (s.items || []).find((i) => i.office_name?.toLowerCase() === office.toLowerCase())
      if (item?.status?.toLowerCase() === 'cleared') cleared += 1
      if (item?.status?.toLowerCase() === 'has_issue') holds += 1
    }
    const pct = total ? Math.round((cleared / total) * 100) : 0
    return {
      label: office,
      value: pct,
      primaryText: `${cleared} of ${total} cleared (${pct}%)`,
      secondaryText: holds > 0 ? `${holds} active hold${holds === 1 ? '' : 's'}` : 'No holds',
    }
  })
})

const maxValue = computed(() => {
  if (viewMode.value !== 'activity') return 100
  const peak = Math.max(...chartSeries.value.map((d) => d.value), 1)
  return peak
})

const svgPoints = computed(() => {
  const list = chartSeries.value
  const width = 680
  const height = 166
  const padX = 28
  const padTop = 18
  const padBottom = 10
  const usableW = width - padX * 2
  const usableH = height - padTop - padBottom

  return list.map((item, idx) => {
    const x = list.length === 1 ? width / 2 : padX + (idx / (list.length - 1)) * usableW
    const ratio = Math.max(0, Math.min(1, item.value / maxValue.value))
    const y = padTop + (1 - ratio) * usableH
    return { ...item, x, y }
  })
})

const linePath = computed(() => {
  const pts = svgPoints.value
  if (!pts.length) return ''
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`

  let d = `M ${pts[0].x} ${pts[0].y}`
  for (let i = 0; i < pts.length - 1; i += 1) {
    const curr = pts[i]
    const next = pts[i + 1]
    const cx = (curr.x + next.x) / 2
    d += ` C ${cx} ${curr.y}, ${cx} ${next.y}, ${next.x} ${next.y}`
  }
  return d
})

const areaPath = computed(() => {
  const pts = svgPoints.value
  if (!pts.length) return ''
  const baseline = 156
  return `${linePath.value} L ${pts[pts.length - 1].x} ${baseline} L ${pts[0].x} ${baseline} Z`
})

const activePoint = computed(() => {
  if (hoveredIndex.value === null) return null
  return svgPoints.value[hoveredIndex.value] || null
})
</script>

<template>
  <article class="chart-card">
    <div class="chart-head">
      <div>
        <h2>Clearance Analytics</h2>
        <p>Interactive breakdown across offices, programs, and recent activity</p>
      </div>

      <div class="chart-tabs" role="tablist" aria-label="Chart breakdown mode">
        <button
          type="button"
          role="tab"
          :aria-selected="viewMode === 'offices'"
          @click="viewMode = 'offices'; hoveredIndex = null"
          class="chart-tab"
          :class="{ active: viewMode === 'offices' }"
        >
          Offices
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="viewMode === 'programs'"
          @click="viewMode = 'programs'; hoveredIndex = null"
          class="chart-tab"
          :class="{ active: viewMode === 'programs' }"
        >
          Programs
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="viewMode === 'activity'"
          @click="viewMode = 'activity'; hoveredIndex = null"
          class="chart-tab"
          :class="{ active: viewMode === 'activity' }"
        >
          7-Day Activity
        </button>
      </div>
    </div>

    <div class="chart-stage" @mouseleave="hoveredIndex = null">
      <svg viewBox="0 0 680 166" class="chart-svg" role="img" aria-label="Clearance analytics area chart">
        <defs>
          <linearGradient id="sageAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#77937c" stop-opacity="0.34" />
            <stop offset="100%" stop-color="#77937c" stop-opacity="0.02" />
          </linearGradient>
        </defs>

        <!-- Horizontal grid lines -->
        <line x1="16" y1="18" x2="664" y2="18" class="grid-line" />
        <line x1="16" y1="64" x2="664" y2="64" class="grid-line" />
        <line x1="16" y1="110" x2="664" y2="110" class="grid-line" />
        <line x1="16" y1="156" x2="664" y2="156" class="grid-line base" />

        <!-- Area + Smooth Curve -->
        <path v-if="areaPath" :d="areaPath" fill="url(#sageAreaGrad)" />
        <path v-if="linePath" :d="linePath" fill="none" stroke="#77937c" stroke-width="2.25" stroke-linecap="round" />

        <!-- Hover Crosshair -->
        <line
          v-if="activePoint"
          :x1="activePoint.x"
          y1="14"
          :x2="activePoint.x"
          y2="156"
          class="hover-line"
        />

        <!-- Interactive Points -->
        <g v-for="(pt, idx) in svgPoints" :key="pt.label">
          <circle
            :cx="pt.x"
            :cy="pt.y"
            :r="hoveredIndex === idx ? 5.5 : 3.5"
            class="point-dot"
            :class="{ active: hoveredIndex === idx }"
          />
          <rect
            :x="pt.x - 38"
            y="8"
            width="76"
            height="152"
            fill="transparent"
            class="hit-target"
            @mouseenter="hoveredIndex = idx"
          />
        </g>
      </svg>

      <!-- Responsive HTML X-Axis Labels (always crisp at 360px-1440px) -->
      <div class="axis-row">
        <span
          v-for="(pt, idx) in svgPoints"
          :key="pt.label"
          class="axis-tick"
          :class="{ active: hoveredIndex === idx }"
          @mouseenter="hoveredIndex = idx"
        >
          {{ pt.label }}
        </span>
      </div>

      <!-- Floating Tooltip -->
      <div
        v-if="activePoint"
        class="chart-tooltip"
        :style="{ left: `${Math.min(82, Math.max(18, (activePoint.x / 680) * 100))}%` }"
      >
        <strong>{{ activePoint.label }}</strong>
        <span>{{ activePoint.primaryText }}</span>
        <small>{{ activePoint.secondaryText }}</small>
      </div>
    </div>
  </article>
</template>

<style scoped>
.chart-card {
  padding: 20px 22px 16px;
  border: 1px solid var(--adm-border);
  border-radius: 12px;
  background: var(--adm-surface);
}

.chart-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.chart-head h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 650;
  letter-spacing: -0.02em;
  color: var(--adm-ink);
}

.chart-head p {
  margin: 3px 0 0;
  color: var(--adm-muted);
  font-size: 12px;
}

.chart-tabs {
  display: inline-flex;
  gap: 4px;
  padding: 3px;
  border: 1px solid var(--adm-border);
  border-radius: 9px;
  background: var(--adm-surface-muted);
}

.chart-tab {
  height: 28px;
  padding: 0 10px;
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

.chart-tab.active {
  background: var(--adm-surface);
  color: var(--adm-ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.chart-stage {
  position: relative;
}

.chart-svg {
  display: block;
  width: 100%;
  height: auto;
  max-height: 210px;
  overflow: visible;
}

.grid-line {
  stroke: var(--adm-border-subtle);
  stroke-width: 1;
}

.grid-line.base {
  stroke: var(--adm-border);
}

.hover-line {
  stroke: var(--accent-primary);
  stroke-width: 1;
  stroke-dasharray: 3 3;
}

.point-dot {
  fill: var(--adm-surface);
  stroke: #77937c;
  stroke-width: 2;
  transition: r 0.15s ease, fill 0.15s ease;
}

.point-dot.active {
  fill: #77937c;
}

.axis-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 6px 4px 0;
}

.axis-tick {
  color: var(--adm-muted);
  font-size: 11px;
  font-weight: 500;
  text-align: center;
  cursor: default;
  transition: color 0.15s ease;
}

.axis-tick.active {
  color: var(--adm-ink);
  font-weight: 600;
}

.hit-target {
  cursor: crosshair;
}

.chart-tooltip {
  position: absolute;
  top: 8px;
  transform: translateX(-50%);
  pointer-events: none;
  padding: 8px 11px;
  border: 1px solid var(--adm-border);
  border-radius: 8px;
  background: var(--adm-surface);
  box-shadow: 0 10px 24px -8px rgba(0, 0, 0, 0.22);
  display: grid;
  gap: 2px;
  min-width: 138px;
}

.chart-tooltip strong {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--adm-ink);
}

.chart-tooltip span {
  font-size: 11px;
  font-weight: 600;
  color: var(--accent-ink);
}

.chart-tooltip small {
  font-size: 10px;
  color: var(--adm-muted);
}
</style>
