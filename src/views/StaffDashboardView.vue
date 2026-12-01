<script setup>
import AppShell from '@/components/AppShell.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
</script>

<template>
  <AppShell>
    <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
      <h2 class="text-xl font-bold text-slate-900">Office Staff Sign-Off Dashboard</h2>
      <p class="text-sm text-slate-600 mt-1">
        Signed in as <span class="font-mono font-medium">{{ auth.user?.username }}</span>
        <span v-if="auth.assignedOffices?.length">
          (Scoped to: <strong>{{ auth.assignedOffices.join(', ') }}</strong>)
        </span>
      </p>
      <p class="text-xs text-slate-400 mt-4">
        Step 4 starter shell — ready for Member 3 to wire <code>hubApi.getStudents</code>,
        <code>hubApi.getHoldSummary</code>, <code>hubApi.placeHold</code>, and <code>hubApi.clearItem</code>.
      </p>
    </div>
  </AppShell>
</template>
