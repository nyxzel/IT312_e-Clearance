<script setup>
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from 'reka-ui'
import { X } from 'lucide-vue-next'

defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '' },
  description: { type: String, default: '' },
})

const emit = defineEmits(['update:open'])
</script>

<template>
  <DialogRoot :open="open" @update:open="emit('update:open', $event)">
    <DialogPortal>
      <DialogOverlay class="sheet-overlay" />
      <DialogContent class="sheet-content">
        <div class="sheet-header">
          <div class="sheet-headings">
            <DialogTitle v-if="title" class="sheet-title">{{ title }}</DialogTitle>
            <DialogDescription v-if="description" class="sheet-desc">
              {{ description }}
            </DialogDescription>
          </div>
          <DialogClose aria-label="Close panel" class="sheet-close">
            <X :size="16" />
          </DialogClose>
        </div>

        <div class="sheet-body">
          <slot />
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.sheet-overlay {
  position: fixed;
  z-index: 60;
  inset: 0;
  background: rgba(15, 23, 42, 0.28);
  backdrop-filter: blur(2px);
  animation: sheet-fade-in 0.2s ease both;
}

.sheet-overlay[data-state='closed'] {
  animation: sheet-fade-out 0.16s ease both;
}

.sheet-content {
  position: fixed;
  z-index: 61;
  top: 0;
  right: 0;
  bottom: 0;
  width: min(440px, 100vw);
  display: flex;
  flex-direction: column;
  background: var(--adm-surface);
  color: var(--adm-ink);
  border-left: 1px solid var(--adm-border);
  box-shadow: -12px 0 36px -14px rgba(0, 0, 0, 0.25);
  font-family: var(--landing-font);
  animation: sheet-slide-in 0.28s var(--ease-emerge) both;
}

.sheet-content[data-state='closed'] {
  animation: sheet-slide-out 0.2s ease both;
}

.sheet-content:focus {
  outline: none;
}

.sheet-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 20px 22px 16px;
  border-bottom: 1px solid var(--adm-border-subtle);
}

.sheet-title {
  margin: 0;
  font-size: 17px;
  font-weight: 650;
  letter-spacing: -0.025em;
  color: var(--adm-ink);
}

.sheet-desc {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--adm-muted);
}

.sheet-close {
  display: grid;
  flex: none;
  width: 30px;
  height: 30px;
  place-items: center;
  border: 1px solid var(--adm-border);
  border-radius: 8px;
  background: var(--adm-surface);
  color: var(--adm-muted);
  cursor: pointer;
  transition: color 0.15s ease, border-color 0.15s ease;
}

.sheet-close:hover {
  color: var(--adm-ink);
  border-color: var(--accent-border);
}

.sheet-body {
  flex: 1;
  overflow-y: auto;
  padding: 20px 22px 28px;
}

@keyframes sheet-fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes sheet-fade-out {
  from { opacity: 1; }
  to { opacity: 0; }
}

@keyframes sheet-slide-in {
  from { transform: translateX(100%); }
  to { transform: translateX(0); }
}

@keyframes sheet-slide-out {
  from { transform: translateX(0); }
  to { transform: translateX(100%); }
}

@media (prefers-reduced-motion: reduce) {
  .sheet-overlay,
  .sheet-content {
    animation: none !important;
  }
}
</style>
