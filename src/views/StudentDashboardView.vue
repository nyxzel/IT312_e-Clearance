<script setup>
import AppShell from '@/components/AppShell.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
</script>

<template>
  <AppShell>
    <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
      <h2 class="text-xl font-bold text-slate-900">Student Clearance Portal</h2>
      <p class="text-sm text-slate-600 mt-1">
        Authenticated as <span class="font-mono font-medium">{{ auth.studentId || auth.user?.username }}</span>.
      </p>
      <p class="text-xs text-slate-400 mt-4">
        Step 4 starter shell — ready for Member 4 to wire <code>hubApi.getStudentClearance</code>,
        <code>hubApi.getDeadline</code>, and <code>hubApi.getStudentSlip</code>.
      </p>
    </div>
  </AppShell>
</template>
