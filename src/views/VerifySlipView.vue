<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import AppShell from '@/components/AppShell.vue'
import { hubApi } from '@/services/hubApi'
import { extractApiError } from '@/services/api'

const route = useRoute()
const tokenInput = ref(typeof route.params.token === 'string' ? route.params.token : '')
const loading = ref(false)
const result = ref(null)
const errorMsg = ref('')

async function verifyNow() {
  if (!tokenInput.value.trim()) return
  loading.value = true
  errorMsg.value = ''
  result.value = null
  try {
    result.value = await hubApi.verifySlip(tokenInput.value.trim())
  } catch (err) {
    errorMsg.value = extractApiError(err, 'Invalid or tampered clearance slip token.')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  if (tokenInput.value) verifyNow()
})
</script>

<template>
  <AppShell>
    <div class="max-w-xl mx-auto bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
      <h2 class="text-xl font-bold text-slate-900">Public QR Clearance Slip Verification</h2>
      <p class="text-sm text-slate-500 mt-1">Paste or scan a signed clearance slip token to verify authenticity.</p>

      <form @submit.prevent="verifyNow" class="mt-4 flex gap-2">
        <input
          v-model="tokenInput"
          type="text"
          placeholder="student_id.uuid.signature"
          class="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-dnsc-600"
        />
        <button
          type="submit"
          :disabled="loading"
          class="px-4 py-2 rounded-lg bg-dnsc-700 hover:bg-dnsc-800 text-white text-sm font-medium cursor-pointer"
        >
          {{ loading ? 'Checking...' : 'Verify' }}
        </button>
      </form>

      <div v-if="errorMsg" class="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
        {{ errorMsg }}
      </div>

      <div v-if="result?.valid" class="mt-4 p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm">
        <p class="font-semibold text-emerald-900">Authentic Clearance Slip Verified</p>
        <p class="text-emerald-800 mt-1">
          {{ result.clearance.student_name }} ({{ result.clearance.student_id }}) · Status:
          <strong class="uppercase">{{ result.clearance.status }}</strong>
        </p>
      </div>
    </div>
  </AppShell>
</template>
