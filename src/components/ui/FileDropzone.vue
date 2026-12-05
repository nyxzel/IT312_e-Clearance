<script setup>
import { ref, watch } from 'vue'
import { CheckCircle2, FileUp, X } from 'lucide-vue-next'

const props = defineProps({
  modelValue: { type: File, default: null },
  label: { type: String, required: true },
  accept: { type: String, default: '*' },
  hint: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue'])

const dragging = ref(false)
const inputEl = ref(null)

function handleFiles(files) {
  const file = files?.[0] || null
  if (file) emit('update:modelValue', file)
}

watch(
  () => props.modelValue,
  (val) => {
    if (!val && inputEl.value) {
      inputEl.value.value = ''
    }
  },
)

function clearFile() {
  if (inputEl.value) inputEl.value.value = ''
  emit('update:modelValue', null)
}

function formatSize(bytes) {
  if (!bytes) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  return `${(bytes / 1024).toFixed(1)} KB`
}
</script>

<template>
  <div class="dropzone-wrap">
    <span class="dropzone-label">{{ label }}</span>

    <div
      class="dropzone"
      :class="{ 'is-dragging': dragging, 'has-file': Boolean(modelValue) }"
      @dragover.prevent="dragging = true"
      @dragleave.prevent="dragging = false"
      @drop.prevent="dragging = false; handleFiles($event.dataTransfer?.files)"
      @click="inputEl?.click()"
      role="button"
      tabindex="0"
      @keydown.enter.prevent="inputEl?.click()"
      @keydown.space.prevent="inputEl?.click()"
    >
      <input
        ref="inputEl"
        type="file"
        :accept="accept"
        class="sr-only"
        @change="handleFiles($event.target.files)"
      />

      <template v-if="modelValue">
        <span class="file-ok">
          <CheckCircle2 :size="16" />
        </span>
        <div class="file-meta">
          <strong>{{ modelValue.name }}</strong>
          <small>{{ formatSize(modelValue.size) }}</small>
        </div>
        <button
          type="button"
          @click.stop="clearFile"
          aria-label="Remove file"
          class="clear-btn"
        >
          <X :size="14" />
        </button>
      </template>

      <template v-else>
        <span class="drop-icon">
          <FileUp :size="16" />
        </span>
        <div class="drop-copy">
          <strong>Drop file here or click to browse</strong>
          <small v-if="hint">{{ hint }}</small>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.dropzone-wrap {
  display: grid;
  gap: 6px;
}

.dropzone-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--adm-ink);
}

.dropzone {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 14px;
  border: 1.5px dashed var(--adm-border);
  border-radius: 10px;
  background: var(--adm-surface-muted);
  cursor: pointer;
  transition: border-color 0.16s ease, background 0.16s ease;
}

.dropzone:hover,
.dropzone.is-dragging {
  border-color: var(--accent-primary);
  background: var(--accent-tint);
}

.dropzone.has-file {
  border-style: solid;
  border-color: var(--accent-border);
  background: var(--accent-tint);
}

.drop-icon,
.file-ok {
  display: grid;
  flex: none;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: 8px;
  background: var(--adm-surface);
  color: var(--adm-muted);
  border: 1px solid var(--adm-border);
}

.file-ok {
  color: var(--accent-primary);
  border-color: var(--accent-border);
}

.drop-copy,
.file-meta {
  flex: 1;
  min-width: 0;
  display: grid;
  gap: 2px;
}

.drop-copy strong,
.file-meta strong {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--adm-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.drop-copy small,
.file-meta small {
  font-size: 11px;
  color: var(--adm-muted);
}

.clear-btn {
  display: grid;
  flex: none;
  width: 26px;
  height: 26px;
  place-items: center;
  border: 0;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.7);
  color: #555;
  cursor: pointer;
}

.clear-btn:hover {
  background: #fff;
  color: var(--landing-ink);
}
</style>
