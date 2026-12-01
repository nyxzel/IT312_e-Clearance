<script setup>
import AppShell from '@/components/AppShell.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
</script>

<template>
  <AppShell>
    <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
      <h2 class="text-xl font-bold text-slate-900">Admin &amp; Registrar Control Center</h2>
      <p class="text-sm text-slate-600 mt-1">
        Signed in as <span class="font-mono font-medium">{{ auth.user?.username }}</span> ({{ auth.hubRole }}).
      </p>
      <p class="text-xs text-slate-400 mt-4">
        Step 4 starter shell — ready for Member 2 to wire <code>hubApi.syncRegistrar</code>,
        <code>hubApi.uploadDropFolder</code>, <code>hubApi.getRejectLogs</code>,
        <code>hubApi.getAuditLogs</code>, and <code>hubApi.downloadReportFile</code>.
      </p>
    </div>
  </AppShell>
</template>
