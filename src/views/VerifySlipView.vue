<script setup>
import { ref, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ShieldCheck, ShieldAlert, Search, Loader2, CheckCircle2, AlertTriangle } from 'lucide-vue-next'
import AppShell from '@/components/AppShell.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { hubApi } from '@/services/hubApi'
import { extractApiError } from '@/services/api'

const route = useRoute()
const router = useRouter()

const tokenInput = ref(typeof route.params.token === 'string' ? route.params.token : '')
const loading = ref(false)
const result = ref(null)
const errorMsg = ref('')

function formatDate(isoStr) {
  if (!isoStr) return '—'
  return new Date(isoStr).toLocaleString('en-PH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function formatMoney(val) {
  const num = Number(val || 0)
  return `Php ${num.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

async function verifyNow(updateUrl = true) {
  const cleaned = tokenInput.value.trim()
  if (!cleaned) return

  if (updateUrl && route.params.token !== cleaned) {
    router.replace({ name: 'verify-slip', params: { token: cleaned } })
  }

  loading.value = true
  errorMsg.value = ''
  result.value = null

  try {
    result.value = await hubApi.verifySlip(cleaned)
  } catch (err) {
    errorMsg.value = extractApiError(err, 'Invalid, unsigned, or tampered clearance slip token.')
  } finally {
    loading.value = false
  }
}

watch(
  () => route.params.token,
  (nextToken) => {
    if (typeof nextToken === 'string' && nextToken.trim() && nextToken !== tokenInput.value) {
      tokenInput.value = nextToken
      verifyNow(false)
    }
  }
)

onMounted(() => {
  if (tokenInput.value.trim()) {
    verifyNow(false)
  }
})
</script>

<template>
  <AppShell>
    <div class="max-w-3xl mx-auto space-y-6">
      <!-- Verification Form Card -->
      <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <div class="flex items-start gap-3">
          <div class="p-2.5 rounded-lg bg-dnsc-50 text-dnsc-700 shrink-0">
            <ShieldCheck class="w-6 h-6" />
          </div>
          <div>
            <h2 class="text-xl font-bold text-slate-900">Public QR Clearance Slip Verification</h2>
            <p class="text-sm text-slate-500 mt-1">
              Scan a student's clearance QR code or paste their signed slip token below to verify authenticity.
            </p>
          </div>
        </div>

        <form @submit.prevent="verifyNow(true)" class="mt-5 flex flex-col sm:flex-row gap-2">
          <div class="relative flex-1">
            <Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              v-model="tokenInput"
              type="text"
              required
              placeholder="Paste signed token (student_id.uuid.signature)"
              class="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-dnsc-600"
            />
          </div>
          <button
            type="submit"
            :disabled="loading"
            class="px-5 py-2.5 rounded-lg bg-dnsc-700 hover:bg-dnsc-800 disabled:opacity-60 text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Loader2 v-if="loading" class="w-4 h-4 animate-spin" />
            <span>{{ loading ? 'Verifying...' : 'Verify Slip' }}</span>
          </button>
        </form>
      </div>

      <!-- Error / Tamper Card -->
      <div
        v-if="errorMsg"
        class="bg-red-50 border border-red-200 rounded-xl p-5 flex items-start gap-3 text-red-800"
      >
        <ShieldAlert class="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
        <div>
          <h3 class="font-semibold text-sm">Verification Rejected</h3>
          <p class="text-sm mt-1">{{ errorMsg }}</p>
        </div>
      </div>

      <!-- Authentic Verification Result -->
      <div v-if="result?.valid && result.clearance" class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div
          :class="
            result.clearance.status === 'completed'
              ? 'bg-emerald-50 border-b border-emerald-200'
              : 'bg-amber-50 border-b border-amber-200'
          "
          class="px-6 py-4 flex flex-wrap items-center justify-between gap-3"
        >
          <div class="flex items-center gap-2.5">
            <CheckCircle2
              v-if="result.clearance.status === 'completed'"
              class="w-6 h-6 text-emerald-600 shrink-0"
            />
            <AlertTriangle v-else class="w-6 h-6 text-amber-600 shrink-0" />
            <div>
              <p class="font-bold text-slate-900 text-sm sm:text-base">
                {{
                  result.clearance.status === 'completed'
                    ? 'Authentic Clearance Slip — Fully Cleared'
                    : 'Authentic Slip Found — Clearance Not Yet Completed'
                }}
              </p>
              <p class="text-xs text-slate-600">
                HMAC-SHA256 Signature Valid · Completed: {{ formatDate(result.verified_at) }}
              </p>
            </div>
          </div>
          <StatusBadge :status="result.clearance.status" />
        </div>

        <!-- Student Summary -->
        <div class="p-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 border-b border-slate-200 bg-slate-50/50 text-sm">
          <div>
            <p class="text-xs text-slate-500">Student Name</p>
            <p class="font-semibold text-slate-900 mt-0.5">{{ result.clearance.student_name }}</p>
          </div>
          <div>
            <p class="text-xs text-slate-500">Student ID</p>
            <p class="font-mono font-semibold text-slate-900 mt-0.5">{{ result.clearance.student_id }}</p>
          </div>
          <div>
            <p class="text-xs text-slate-500">Program &amp; Year</p>
            <p class="font-semibold text-slate-900 mt-0.5">
              {{ result.clearance.program }} · Year {{ result.clearance.year_level }}
            </p>
          </div>
          <div>
            <p class="text-xs text-slate-500">Enrollment Status</p>
            <div class="mt-0.5">
              <StatusBadge :status="result.clearance.student_status" />
            </div>
          </div>
        </div>

        <!-- Per-Office Sign-Off Breakdown -->
        <div class="p-6">
          <h3 class="text-sm font-semibold text-slate-800 mb-3">Office Clearance Breakdown</h3>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm border-collapse">
              <thead>
                <tr class="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th class="py-2 pr-4">Office</th>
                  <th class="py-2 pr-4">Status</th>
                  <th class="py-2 pr-4">Amount Due</th>
                  <th class="py-2 pr-4">Remarks</th>
                  <th class="py-2">Cleared At</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr v-for="item in result.clearance.items" :key="item.id">
                  <td class="py-3 pr-4 font-medium text-slate-900">{{ item.office_name }}</td>
                  <td class="py-3 pr-4"><StatusBadge :status="item.status" /></td>
                  <td class="py-3 pr-4 font-mono text-slate-700">{{ formatMoney(item.amount_due) }}</td>
                  <td class="py-3 pr-4 text-slate-600">{{ item.remarks || '—' }}</td>
                  <td class="py-3 text-slate-500 text-xs">{{ formatDate(item.cleared_at) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </AppShell>
</template>
