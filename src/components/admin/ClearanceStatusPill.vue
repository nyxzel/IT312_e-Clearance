<script setup>
import { computed } from 'vue'

const props = defineProps({
  status: {
    type: String,
    default: 'pending',
  },
})

const config = computed(() => {
  const normalized = props.status?.toLowerCase() || 'pending'
  switch (normalized) {
    case 'completed':
      return { label: 'Completed', tone: 'cleared' }
    case 'cleared':
    case 'approve':
      return { label: 'Cleared', tone: 'cleared' }
    case 'has_issue':
      return { label: 'On hold', tone: 'hold' }
    case 'rejected':
    case 'reject':
      return { label: 'Rejected', tone: 'hold' }
    case 'in_progress':
      return { label: 'In progress', tone: 'progress' }
    case 'enrolled':
      return { label: 'Enrolled', tone: 'cleared' }
    case 'loa':
      return { label: 'LOA', tone: 'progress' }
    case 'pending':
      return { label: 'Pending', tone: 'pending' }
    case 'library':
      return { label: 'Library', tone: 'progress' }
    case 'accounting':
      return { label: 'Accounting', tone: 'hold' }
    default:
      return { label: props.status || 'Pending', tone: 'pending' }
  }
})
</script>

<template>
  <span class="pill" :class="config.tone">
    <span class="dot" aria-hidden="true"></span>
    <span>{{ config.label }}</span>
  </span>
</template>

<style scoped>
.pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
}

.dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
}

.pill.cleared {
  color: var(--accent-ink);
  background: var(--accent-tint);
}

.pill.progress {
  color: var(--adm-pill-prog-ink);
  background: var(--adm-pill-prog-bg);
}

.pill.hold {
  color: var(--adm-pill-warn-ink);
  background: var(--adm-pill-warn-bg);
}

.pill.pending {
  color: var(--adm-pill-pend-ink);
  background: var(--adm-pill-pend-bg);
}
</style>
