import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { extractApiError, tokenStorage } from '@/services/api'
import { hubApi } from '@/services/hubApi'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const initialized = ref(false)
  const loading = ref(false)
  const error = ref('')

  const isAuthenticated = computed(() => Boolean(user.value && tokenStorage.getAccess()))
  const hubRole = computed(() => user.value?.hub_role || null) // 'admin' | 'staff' | 'student'
  const assignedOffices = computed(() => user.value?.assigned_offices ?? null)
  const studentId = computed(() => user.value?.student_id || null)
  const fullName = computed(() => {
    if (!user.value) return ''
    const combined = `${user.value.first_name || ''} ${user.value.last_name || ''}`.trim()
    return combined || user.value.username
  })

  function roleHomeRoute() {
    if (hubRole.value === 'admin') return '/admin'
    if (hubRole.value === 'staff') return '/staff'
    if (hubRole.value === 'student') return '/student'
    return '/login'
  }

  async function fetchMe() {
    const profile = await hubApi.getHubMe()
    user.value = profile
    return profile
  }

  async function initAuth() {
    if (initialized.value) return
    initialized.value = true
    if (!tokenStorage.getAccess()) return
    try {
      await fetchMe()
    } catch {
      tokenStorage.clear()
      user.value = null
    }
  }

  async function login(username, password) {
    loading.value = true
    error.value = ''
    try {
      const tokens = await hubApi.login(username.trim(), password)
      tokenStorage.setTokens(tokens.access, tokens.refresh)
      await fetchMe()
      return true
    } catch (err) {
      tokenStorage.clear()
      user.value = null
      error.value = extractApiError(err, 'Invalid username or password.')
      return false
    } finally {
      loading.value = false
    }
  }

  async function logout() {
    const refresh = tokenStorage.getRefresh()
    try {
      if (refresh) await hubApi.logout(refresh)
    } catch {
      // Clear client tokens even if refresh token already expired/blacklisted
    } finally {
      tokenStorage.clear()
      user.value = null
    }
  }

  function clearSession() {
    tokenStorage.clear()
    user.value = null
  }

  return {
    user,
    initialized,
    loading,
    error,
    isAuthenticated,
    hubRole,
    assignedOffices,
    studentId,
    fullName,
    roleHomeRoute,
    initAuth,
    fetchMe,
    login,
    logout,
    clearSession,
  }
})
