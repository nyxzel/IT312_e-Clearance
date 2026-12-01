<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ShieldCheck, Lock, User, QrCode, Loader2 } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const username = ref('')
const password = ref('')

async function handleSubmit() {
  const ok = await auth.login(username.value, password.value)
  if (!ok) return
  const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : null
  router.push(redirect || auth.roleHomeRoute())
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-950 via-dnsc-900 to-slate-900 p-4">
    <div class="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-6 sm:p-8">
      <div class="flex flex-col items-center text-center mb-6">
        <div class="w-12 h-12 rounded-xl bg-dnsc-50 text-dnsc-700 flex items-center justify-center mb-3">
          <ShieldCheck class="w-7 h-7" />
        </div>
        <h1 class="text-2xl font-bold text-slate-900">DNSC e-Clearance Hub</h1>
        <p class="text-sm text-slate-500 mt-1">Sign in with your Student ID or Staff/Admin account</p>
      </div>

      <form @submit.prevent="handleSubmit" class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Username / Student ID</label>
          <div class="relative">
            <User class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              v-model="username"
              type="text"
              required
              autocomplete="username"
              placeholder="e.g. 2023-59928, staff_library, hub_admin"
              class="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-dnsc-600"
            />
          </div>
        </div>

        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Password</label>
          <div class="relative">
            <Lock class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              v-model="password"
              type="password"
              required
              autocomplete="current-password"
              placeholder="Enter your password"
              class="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-dnsc-600"
            />
          </div>
        </div>

        <p v-if="auth.error" class="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {{ auth.error }}
        </p>

        <button
          type="submit"
          :disabled="auth.loading"
          class="w-full py-2.5 px-4 rounded-lg bg-dnsc-700 hover:bg-dnsc-800 disabled:opacity-60 text-white font-medium text-sm flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <Loader2 v-if="auth.loading" class="w-4 h-4 animate-spin" />
          <span>{{ auth.loading ? 'Signing in (waking server if idle)...' : 'Sign In' }}</span>
        </button>
      </form>

      <div class="mt-6 pt-5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
        <span>Have a clearance QR code?</span>
        <RouterLink to="/verify" class="inline-flex items-center gap-1 font-medium text-dnsc-700 hover:underline">
          <QrCode class="w-3.5 h-3.5" />
          <span>Verify Slip</span>
        </RouterLink>
      </div>
    </div>
  </div>
</template>
