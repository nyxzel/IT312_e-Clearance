<script setup>
import { computed } from 'vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'

const props = defineProps({
  total: { type: Number, required: true },
  page: { type: Number, required: true },
  pageSize: { type: Number, required: true },
  pageSizeOptions: { type: Array, default: () => [10, 20, 40] },
})

const emit = defineEmits(['update:page', 'update:pageSize'])

const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)))
const startRow = computed(() => (props.total === 0 ? 0 : (props.page - 1) * props.pageSize + 1))
const endRow = computed(() => Math.min(props.total, props.page * props.pageSize))

const visiblePages = computed(() => {
  const max = totalPages.value
  if (max <= 5) return Array.from({ length: max }, (_, i) => i + 1)
  const start = Math.max(1, Math.min(props.page - 1, max - 3))
  return [start, start + 1, start + 2, start + 3].filter((p) => p <= max)
})
</script>

<template>
  <div class="pagination-bar">
    <label class="page-size">
      <span>Rows per page</span>
      <select
        :value="pageSize"
        @change="emit('update:pageSize', Number($event.target.value))"
        class="size-select"
      >
        <option v-for="opt in pageSizeOptions" :key="opt" :value="opt">{{ opt }}</option>
      </select>
    </label>

    <div class="page-controls">
      <span class="range-text">{{ startRow }}&ndash;{{ endRow }} of {{ total }}</span>

      <div class="page-buttons">
        <button
          type="button"
          :disabled="page <= 1"
          @click="emit('update:page', page - 1)"
          aria-label="Previous page"
          class="page-btn"
        >
          <ChevronLeft :size="14" />
        </button>

        <button
          v-for="p in visiblePages"
          :key="p"
          type="button"
          @click="emit('update:page', p)"
          class="page-btn"
          :class="{ active: p === page }"
        >
          {{ p }}
        </button>

        <button
          type="button"
          :disabled="page >= totalPages"
          @click="emit('update:page', page + 1)"
          aria-label="Next page"
          class="page-btn"
        >
          <ChevronRight :size="14" />
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pagination-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 16px;
  font-size: 12px;
  color: var(--adm-muted);
}

.page-size {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.size-select {
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--adm-border);
  border-radius: 7px;
  background: var(--adm-surface);
  color: var(--adm-ink);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.page-controls {
  display: flex;
  align-items: center;
  gap: 12px;
}

.range-text {
  font-variant-numeric: tabular-nums;
}

.page-buttons {
  display: flex;
  align-items: center;
  gap: 4px;
}

.page-btn {
  display: grid;
  min-width: 28px;
  height: 28px;
  padding: 0 6px;
  place-items: center;
  border: 1px solid var(--adm-border);
  border-radius: 7px;
  background: var(--adm-surface);
  color: var(--adm-muted);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;
}

.page-btn:hover:not(:disabled):not(.active) {
  border-color: var(--accent-border);
  color: var(--adm-ink);
}

.page-btn.active {
  border-color: var(--adm-btn-bg);
  background: var(--adm-btn-bg);
  color: var(--adm-btn-ink);
}

.page-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
</style>
