<script setup>
import { onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

function onSessionExpired() {
  auth.clearSession()
  if (router.currentRoute.value.name !== 'login' && !router.currentRoute.value.meta?.public) {
    router.push({ name: 'login', query: { expired: '1' } })
  }
}

onMounted(() => window.addEventListener('hub:session-expired', onSessionExpired))
onUnmounted(() => window.removeEventListener('hub:session-expired', onSessionExpired))
</script>

<template>
  <RouterView />
</template>
