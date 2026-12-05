import { computed, ref } from 'vue'
import { hubApi } from '@/services/hubApi'

const students = ref([])
const rejectLogs = ref([])
const auditLogs = ref([])
const deadlineInfo = ref(null)
const workingDays = ref(10)
const loading = ref(false)
const loadedOnce = ref(false)

export function useAdminSummary() {
  async function refreshSummary() {
    loading.value = true
    const [studentsRes, rejectsRes, auditsRes, deadlineRes] = await Promise.allSettled([
      hubApi.getStudents(),
      hubApi.getRejectLogs(),
      hubApi.getAuditLogs(),
      hubApi.getDeadline(workingDays.value),
    ])

    if (studentsRes.status === 'fulfilled') {
      students.value = Array.isArray(studentsRes.value?.results) ? studentsRes.value.results : []
    }
    if (rejectsRes.status === 'fulfilled') {
      rejectLogs.value = Array.isArray(rejectsRes.value?.results) ? rejectsRes.value.results : []
    }
    if (auditsRes.status === 'fulfilled') {
      auditLogs.value = Array.isArray(auditsRes.value?.results) ? auditsRes.value.results : []
    }
    if (deadlineRes.status === 'fulfilled') {
      deadlineInfo.value = deadlineRes.value || null
    }

    loadedOnce.value = true
    loading.value = false
  }

  const totalStudents = computed(() => students.value.length)
  const completedStudents = computed(
    () => students.value.filter((s) => s.status?.toLowerCase() === 'completed').length,
  )
  const completionPercent = computed(() => {
    if (!totalStudents.value) return 0
    return Math.round((completedStudents.value / totalStudents.value) * 100)
  })
  const totalRejected = computed(() => rejectLogs.value.length)

  const recentAlerts = computed(() => {
    const rejects = rejectLogs.value.slice(0, 5).map((r) => ({
      id: `reject-${r.id}`,
      kind: 'reject',
      title: `${(r.source || 'import').toUpperCase()} row rejected`,
      detail: r.reject_reason || r.record_identifier || r.batch_file,
      timestamp: r.created_at,
    }))

    const audits = auditLogs.value.slice(0, 6).map((a) => ({
      id: `audit-${a.id}`,
      kind: 'audit',
      title: `${a.action || 'update'} · ${a.entity_type || 'clearance'} #${a.entity_id ?? ''}`,
      detail: `By ${a.actor_id || a.actor_type || 'system'}`,
      timestamp: a.created_at,
    }))

    return [...rejects, ...audits]
      .sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0))
      .slice(0, 7)
  })

  async function updateDeadline(days) {
    workingDays.value = days
    const data = await hubApi.getDeadline(days)
    deadlineInfo.value = data
    return data
  }

  return {
    students,
    rejectLogs,
    auditLogs,
    deadlineInfo,
    workingDays,
    loading,
    loadedOnce,
    totalStudents,
    completedStudents,
    completionPercent,
    totalRejected,
    recentAlerts,
    refreshSummary,
    updateDeadline,
  }
}
