<script setup>
import { ref } from 'vue'

defineProps({
  coreFill: {
    type: String,
    default: 'var(--landing-ink)',
  },
  showCore: {
    type: Boolean,
    default: true,
  },
})

const svgRef = ref(null)

// Expose the SVG bounds so the landing intro can dock into its destination mark.
defineExpose({
  getBoundingClientRect: () => svgRef.value?.getBoundingClientRect(),
})
</script>

<template>
  <svg
    ref="svgRef"
    class="clearance-mark-svg"
    viewBox="0 0 160 160"
    aria-hidden="true"
  >
    <g class="clearance-petals">
      <ellipse cx="80" cy="60" rx="30" ry="43" />
      <ellipse cx="80" cy="60" rx="30" ry="43" transform="rotate(72 80 80)" />
      <ellipse cx="80" cy="60" rx="30" ry="43" transform="rotate(144 80 80)" />
      <ellipse cx="80" cy="60" rx="30" ry="43" transform="rotate(216 80 80)" />
      <ellipse cx="80" cy="60" rx="30" ry="43" transform="rotate(288 80 80)" />
    </g>
    <circle v-if="showCore" :fill="coreFill" cx="80" cy="80" r="20" />
  </svg>
</template>

<style scoped>
.clearance-mark-svg {
  display: block;
  overflow: visible;
}

.clearance-petals {
  fill: currentColor;
}
</style>
