<script setup>
import { ArrowRight, QrCode } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
</script>

<template>
  <div class="min-h-screen bg-white text-zinc-900 flex flex-col">
    <header class="border-b border-zinc-200">
      <div class="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
        <span class="text-sm font-semibold tracking-tight text-zinc-900">
          DNSC e-Clearance Hub
        </span>
        <div class="flex items-center gap-3">
          <RouterLink
            to="/verify"
            class="text-sm text-zinc-600 hover:text-zinc-900 transition"
          >
            Verify Slip
          </RouterLink>
          <RouterLink
            :to="auth.isAuthenticated ? auth.roleHomeRoute() : '/login'"
            class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-medium transition"
          >
            <span>{{ auth.isAuthenticated ? 'Dashboard' : 'Sign in' }}</span>
            <ArrowRight class="w-3.5 h-3.5" />
          </RouterLink>
        </div>
      </div>
    </header>

    <main class="flex-1 flex items-center justify-center px-6 py-20">
      <div class="max-w-2xl text-center space-y-6">
        <p class="text-xs font-medium uppercase tracking-widest text-zinc-500">
          Davao del Norte State College · IT312
        </p>
        <h1 class="text-4xl sm:text-5xl font-serif tracking-tight text-zinc-900">
          Academic clearance, unified in one place.
        </h1>
        <p class="text-base text-zinc-600 max-w-lg mx-auto">
          Landing page placeholder — ready for your teammate to build out the Causal-inspired landing experience.
        </p>
        <div class="pt-2 flex flex-wrap items-center justify-center gap-3">
          <RouterLink
            :to="auth.isAuthenticated ? auth.roleHomeRoute() : '/login'"
            class="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-medium transition"
          >
            <span>{{ auth.isAuthenticated ? 'Open Workspace' : 'Sign in to Hub' }}</span>
            <ArrowRight class="w-4 h-4" />
          </RouterLink>
          <RouterLink
            to="/verify"
            class="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 text-zinc-800 text-sm font-medium transition"
          >
            <QrCode class="w-4 h-4" />
            <span>Verify QR Slip</span>
          </RouterLink>
        </div>
      </div>
    </main>
  </div>
</template>
