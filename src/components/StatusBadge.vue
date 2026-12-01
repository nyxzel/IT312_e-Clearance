<script setup>
import { computed } from 'vue'

const props = defineProps({
  status: {
    type: String,
    required: true,
  },
})

const normalized = computed(() => props.status?.toLowerCase() || '')

const badgeConfig = computed(() => {
  switch (normalized.value) {
    case 'completed':
    case 'cleared':
    case 'approve':
      return { label: normalized.value.toUpperCase(), classes: 'bg-emerald-100 text-emerald-800 border-emerald-200' }
    case 'has_issue':
    case 'reject':
    case 'rejected':
      return { label: normalized.value === 'has_issue' ? 'HOLD' : normalized.value.toUpperCase(), classes: 'bg-red-100 text-red-800 border-red-200' }
    case 'in_progress':
      return { label: 'IN PROGRESS', classes: 'bg-amber-100 text-amber-800 border-amber-200' }
    case 'loa':
      return { label: 'LOA', classes: 'bg-purple-100 text-purple-800 border-purple-200' }
    case 'enrolled':
      return { label: 'ENROLLED', classes: 'bg-sky-100 text-sky-800 border-sky-200' }
    default:
      return { label: (props.status || 'PENDING').toUpperCase(), classes: 'bg-slate-100 text-slate-700 border-slate-200' }
  }
})
</script>

<template>
  <span
    :class="badgeConfig.classes"
    class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border"
  >
    {{ badgeConfig.label }}
  </span>
</template>
