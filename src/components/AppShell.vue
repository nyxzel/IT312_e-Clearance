<script setup>
import { useRouter } from 'vue-router'
import { ShieldCheck, LogOut, QrCode } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

async function handleLogout() {
  await auth.logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <div class="min-h-screen flex flex-col bg-slate-50">
    <header class="bg-dnsc-800 text-white shadow-sm">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <ShieldCheck class="w-7 h-7 text-dnsc-100 shrink-0" />
          <div>
            <h1 class="text-base sm:text-lg font-semibold leading-tight">DNSC e-Clearance Hub</h1>
            <p class="text-xs text-emerald-200 hidden sm:block">Davao del Norte State College · IT312</p>
          </div>
        </div>

        <div class="flex items-center gap-3">
          <RouterLink
            to="/verify"
            class="inline-flex items-center gap-1.5 text-xs sm:text-sm px-3 py-1.5 rounded-lg bg-emerald-700/70 hover:bg-emerald-700 transition"
          >
            <QrCode class="w-4 h-4" />
            <span>Verify Slip</span>
          </RouterLink>

          <div v-if="auth.isAuthenticated" class="hidden md:flex items-center gap-2 text-right">
            <div>
              <p class="text-sm font-medium leading-none">{{ auth.fullName }}</p>
              <p class="text-xs text-emerald-200 mt-0.5 uppercase tracking-wide">
                {{ auth.hubRole }}
                <span v-if="auth.assignedOffices?.length">· {{ auth.assignedOffices.join(', ') }}</span>
                <span v-else-if="auth.studentId">· {{ auth.studentId }}</span>
              </p>
            </div>
          </div>

          <button
            v-if="auth.isAuthenticated"
            @click="handleLogout"
            class="inline-flex items-center gap-1.5 text-xs sm:text-sm px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition cursor-pointer"
          >
            <LogOut class="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </header>

    <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <slot />
    </main>
  </div>
</template>
