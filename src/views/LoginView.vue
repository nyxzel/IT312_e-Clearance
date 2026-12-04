<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Check, Eye, EyeOff, Loader2, QrCode } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const username = ref('')
const password = ref('')
const showPassword = ref(false)

const integratedSources = [
  { office: 'Registrar Masterlist', format: 'JSON API', status: 'Synced' },
  { office: 'Main Library', format: 'XML + HMAC', status: 'Cleared' },
  { office: 'Accounting / Cashier', format: 'CSV + HMAC', status: 'Verified' },
  { office: 'Student Affairs', format: 'Hub Portal', status: 'Active' },
]

function safeRedirectPath() {
  const raw = route.query.redirect
  if (typeof raw === 'string' && raw.startsWith('/') && !raw.startsWith('//')) {
    return raw
  }
  return null
}

onMounted(() => {
  // Pre-warm Render free-tier backend while the user enters credentials
  const baseUrl = import.meta.env.VITE_API_BASE_URL || ''
  try {
    if (baseUrl.startsWith('http')) {
      const origin = new URL(baseUrl).origin
      fetch(`${origin}/healthz`).catch(() => {})
    }
  } catch {
    // Ignore invalid URL
  }
})

async function handleSubmit() {
  const ok = await auth.login(username.value, password.value)
  if (!ok) return
  router.push(safeRedirectPath() || auth.roleHomeRoute())
}
</script>

<template>
  <div class="min-h-screen bg-white text-zinc-900 grid grid-cols-1 lg:grid-cols-2">
    <!-- Left Column: Clean Monochrome Auth Form -->
    <section class="flex flex-col min-h-screen px-6 py-6 sm:px-10">
      <div>
        <RouterLink
          to="/"
          class="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 transition"
        >
          <ArrowLeft class="w-3.5 h-3.5" />
          <span>Back to home</span>
        </RouterLink>
      </div>

      <div class="flex-1 flex items-center justify-center py-10">
        <div class="w-full max-w-[360px]">
          <!-- Brand & Heading -->
          <div class="mb-8">
            <div class="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-900 font-serif text-lg mb-5">
              D
            </div>
            <h1 class="text-2xl font-semibold tracking-tight text-zinc-900">
              Log in to DNSC Hub
            </h1>
            <p class="text-sm text-zinc-500 mt-1.5">
              Enter your Student ID or Staff credentials to continue.
            </p>
          </div>

          <!-- Session Expired Notice -->
          <p
            v-if="route.query.expired === '1' && !auth.error"
            class="mb-4 text-xs text-zinc-700 bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2.5"
          >
            Your session expired. Please log in again.
          </p>

          <!-- Auth Form -->
          <form @submit.prevent="handleSubmit" class="space-y-4">
            <div>
              <label for="username" class="block text-xs font-medium text-zinc-700 mb-1.5">
                Username or Student ID
              </label>
              <input
                id="username"
                v-model="username"
                type="text"
                required
                autocomplete="username"
                placeholder="e.g. 2023-59928"
                class="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-white text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 transition"
              />
            </div>

            <div>
              <label for="password" class="block text-xs font-medium text-zinc-700 mb-1.5">
                Password
              </label>
              <div class="relative">
                <input
                  id="password"
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  required
                  autocomplete="current-password"
                  placeholder="Enter your password"
                  class="w-full px-3 pr-9 py-2 rounded-lg border border-zinc-200 bg-white text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 transition"
                />
                <button
                  type="button"
                  @click="showPassword = !showPassword"
                  :aria-label="showPassword ? 'Hide password' : 'Show password'"
                  class="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                >
                  <EyeOff v-if="showPassword" class="w-4 h-4" />
                  <Eye v-else class="w-4 h-4" />
                </button>
              </div>
            </div>

            <p
              v-if="auth.error"
              class="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
            >
              {{ auth.error }}
            </p>

            <button
              type="submit"
              :disabled="auth.loading"
              class="w-full py-2.5 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 disabled:opacity-60 text-white font-medium text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Loader2 v-if="auth.loading" class="w-4 h-4 animate-spin" />
              <span>{{ auth.loading ? 'Signing in...' : 'Continue' }}</span>
            </button>
          </form>

          <!-- Subtle OR divider -->
          <div class="my-6 flex items-center gap-3">
            <div class="h-px flex-1 bg-zinc-200"></div>
            <span class="text-[11px] font-medium uppercase tracking-wider text-zinc-400">or</span>
            <div class="h-px flex-1 bg-zinc-200"></div>
          </div>

          <!-- Secondary Essential Action: Public QR Slip Verification -->
          <RouterLink
            to="/verify"
            class="w-full py-2.5 px-4 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 hover:border-zinc-300 text-zinc-800 font-medium text-sm flex items-center justify-center gap-2 transition"
          >
            <QrCode class="w-4 h-4 text-zinc-600" />
            <span>Verify a clearance QR slip</span>
          </RouterLink>
        </div>
      </div>

      <p class="text-[11px] text-zinc-400 text-center lg:text-left">
        Davao del Norte State College · e-Clearance Hub
      </p>
    </section>

    <!-- Right Column: Causal-Inspired Monochrome Showcase Panel -->
    <aside class="hidden lg:flex flex-col justify-between bg-zinc-50 border-l border-zinc-200 p-12 xl:p-16">
      <div class="flex items-center justify-between text-xs text-zinc-500">
        <span class="font-medium text-zinc-800">DNSC e-Clearance Hub</span>
        <span class="font-mono">1S 2026–2027</span>
      </div>

      <div class="max-w-md mx-auto w-full space-y-8">
        <div class="space-y-3">
          <h2 class="text-3xl font-serif tracking-tight text-zinc-900 leading-snug">
            One clearance status across every office.
          </h2>
          <p class="text-sm text-zinc-600 leading-relaxed">
            Automated syncing across Registrar, Library, Accounting, and Student Affairs—with
            verifiable QR slips and holiday-aware deadlines.
          </p>
        </div>

        <!-- Minimalist Monochrome Preview Card -->
        <div class="bg-white rounded-xl border border-zinc-200 shadow-xs overflow-hidden">
          <div class="px-4 py-3 border-b border-zinc-200 flex items-center justify-between bg-zinc-50/60">
            <span class="text-xs font-medium text-zinc-700">Clearance Pipeline</span>
            <span class="text-[11px] font-mono text-zinc-500">HMAC Verified</span>
          </div>
          <div class="divide-y divide-zinc-100">
            <div
              v-for="item in integratedSources"
              :key="item.office"
              class="px-4 py-3 flex items-center justify-between text-xs"
            >
              <div>
                <p class="font-medium text-zinc-900">{{ item.office }}</p>
                <p class="text-zinc-400 font-mono text-[11px] mt-0.5">{{ item.format }}</p>
              </div>
              <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-zinc-200 bg-zinc-50 text-zinc-700 font-medium">
                <Check class="w-3 h-3 text-zinc-700" />
                {{ item.status }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <p class="text-xs text-zinc-400">
        IT312 Systems Integration &amp; Architecture · Track A
      </p>
    </aside>
  </div>
</template>
