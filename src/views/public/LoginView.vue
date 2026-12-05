<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Eye, EyeOff, Loader2 } from 'lucide-vue-next'
import ClearanceMark from '@/components/ClearanceMark.vue'
import ClearancePreviewCard from '@/components/ClearancePreviewCard.vue'
import { useDotFieldSpotlight } from '@/composables/useDotFieldSpotlight'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const username = ref('')
const password = ref('')
const showPassword = ref(false)
const showcasePanelRef = ref(null)
const showcaseCanvasRef = ref(null)

useDotFieldSpotlight(showcasePanelRef, showcaseCanvasRef, {
  step: 26,
  baseStrokeAlpha: 0.08,
  baseFillAlpha: 0.09,
})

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
  <div class="login-page">
    <!-- Left Column: Quiet Minimalist Auth Surface -->
    <section class="auth-panel">
      <div class="auth-top">
        <RouterLink to="/" class="back-link">
          <ArrowLeft :size="14" class="back-arrow" />
          <span>Home</span>
        </RouterLink>
      </div>

      <main class="auth-center">
        <div class="auth-card">
          <RouterLink to="/" class="brand-badge" aria-label="DNSC e-Clearance home">
            <ClearanceMark class="brand-mark" />
          </RouterLink>

          <h1 class="auth-title">Sign in</h1>
          <p class="auth-subtitle">Enter your Student ID or staff credentials.</p>

          <p
            v-if="route.query.expired === '1' && !auth.error"
            class="notice-expired"
          >
            Your session expired. Please sign in again.
          </p>

          <form @submit.prevent="handleSubmit" class="auth-form">
            <div class="field-group">
              <label for="username" class="field-label">Username or Student ID</label>
              <input
                id="username"
                v-model="username"
                type="text"
                required
                autocomplete="username"
                placeholder="2023-59928"
                class="field-input"
              />
            </div>

            <div class="field-group">
              <label for="password" class="field-label">Password</label>
              <div class="password-wrap">
                <input
                  id="password"
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  required
                  autocomplete="current-password"
                  placeholder="Enter your password"
                  class="field-input field-input-password"
                />
                <button
                  type="button"
                  @click="showPassword = !showPassword"
                  :aria-label="showPassword ? 'Hide password' : 'Show password'"
                  class="password-toggle"
                >
                  <EyeOff v-if="showPassword" :size="15" />
                  <Eye v-else :size="15" />
                </button>
              </div>
            </div>

            <p v-if="auth.error" role="alert" class="notice-error">
              {{ auth.error }}
            </p>

            <button type="submit" :disabled="auth.loading" class="submit-button">
              <Loader2 v-if="auth.loading" :size="15" class="animate-spin" />
              <span>{{ auth.loading ? 'Signing in...' : 'Continue' }}</span>
            </button>
          </form>

          <div class="verify-row">
            <span>Checking a clearance slip?</span>
            <RouterLink to="/verify" class="verify-link">Verify QR &rarr;</RouterLink>
          </div>
        </div>
      </main>
    </section>

    <!-- Right Column: Breathing Showcase & Spotlight Canvas -->
    <aside ref="showcasePanelRef" class="showcase-panel" aria-label="Clearance overview">
      <canvas ref="showcaseCanvasRef" class="showcase-canvas" aria-hidden="true"></canvas>

      <div class="showcase-frame">
        <ClearancePreviewCard
          class="showcase-card"
          footnote="All four DNSC offices synced in one view"
        />
        <p class="showcase-caption">DNSC e-Clearance Portal &middot; 1S 2026&ndash;2027</p>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  background: var(--landing-surface);
  color: var(--landing-ink);
  font-family: var(--landing-font);
}

.auth-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 100vh;
  padding: 28px clamp(24px, 4vw, 44px);
  background: var(--landing-surface);
}

.auth-top {
  display: flex;
  align-items: center;
}

.back-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--landing-muted);
  font-size: 12px;
  font-weight: 500;
  text-decoration: none;
  transition: color 0.15s ease;
}

.back-link:hover {
  color: var(--landing-ink);
}

.back-arrow {
  transition: transform 0.15s ease;
}

.back-link:hover .back-arrow {
  transform: translateX(-2px);
}

.auth-center {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  padding-block: 32px 56px;
}

.auth-card {
  width: 100%;
  max-width: 340px;
  min-width: 0;
}

.brand-badge {
  display: inline-grid;
  width: 34px;
  height: 34px;
  place-items: center;
  margin-bottom: 24px;
  border-radius: 9px;
  color: #fff;
  background: var(--landing-ink);
  text-decoration: none;
  transition: opacity 0.15s ease;
}

.brand-badge:hover {
  opacity: 0.88;
}

.brand-mark {
  width: 24px;
  height: 24px;
}

.auth-title {
  margin: 0;
  color: var(--landing-ink);
  font-size: 26px;
  font-weight: 600;
  letter-spacing: -0.04em;
  line-height: 1.15;
}

.auth-subtitle {
  margin: 8px 0 0;
  color: #737373;
  font-size: 13px;
  line-height: 1.5;
}

.notice-expired {
  margin: 20px 0 0;
  padding: 10px 12px;
  border: 1px solid var(--landing-line);
  border-radius: 7px;
  background: var(--landing-surface-soft);
  color: #404040;
  font-size: 12px;
  line-height: 1.5;
}

.auth-form {
  margin-top: 28px;
  display: grid;
  gap: 16px;
}

.field-group {
  display: grid;
  gap: 6px;
  min-width: 0;
}

.field-label {
  color: #404040;
  font-size: 12px;
  font-weight: 500;
}

.field-input {
  width: 100%;
  height: 40px;
  padding: 0 12px;
  border: 1px solid #e5e5e5;
  border-radius: 7px;
  background: var(--landing-surface);
  color: var(--landing-ink);
  font-family: inherit;
  font-size: 13px;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.field-input::placeholder {
  color: #a3a3a3;
}

.field-input:hover {
  border-color: #d4d4d4;
}

.field-input:focus {
  outline: none;
  border-color: var(--landing-ink);
  box-shadow: 0 0 0 2px rgba(26, 26, 26, 0.06);
}

.password-wrap {
  position: relative;
}

.field-input-password {
  padding-right: 38px;
}

.password-toggle {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  display: grid;
  width: 26px;
  height: 26px;
  place-items: center;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: #a3a3a3;
  cursor: pointer;
  transition: color 0.15s ease;
}

.password-toggle:hover {
  color: var(--landing-ink);
}

.notice-error {
  margin: 0;
  padding: 10px 12px;
  border: 1px solid #fecaca;
  border-radius: 7px;
  background: #fef2f2;
  color: #991b1b;
  font-size: 12px;
  line-height: 1.5;
}

.submit-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 42px;
  margin-top: 4px;
  padding: 0 16px;
  border: 0;
  border-radius: 7px;
  background: var(--landing-ink);
  color: #fff;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.15s ease, transform 0.1s ease;
}

.submit-button:hover:not(:disabled) {
  opacity: 0.88;
}

.submit-button:active:not(:disabled) {
  transform: scale(0.99);
}

.submit-button:focus-visible {
  outline: 2px solid var(--landing-ink);
  outline-offset: 2px;
}

.submit-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.verify-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 28px;
  padding-top: 20px;
  border-top: 1px solid #f0f0f0;
  font-size: 12px;
  color: var(--landing-muted);
}

.verify-link {
  color: var(--landing-ink);
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  transition: opacity 0.15s ease;
}

.verify-link:hover {
  opacity: 0.7;
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* Right Column: Uncrowded Showcase */
.showcase-panel {
  display: none;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  min-width: 0;
  border-left: 1px solid #ececec;
  background: var(--landing-surface-soft);
  padding: clamp(40px, 5vw, 72px);
}

.showcase-canvas {
  position: absolute;
  z-index: -1;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.showcase-frame {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 400px;
  min-width: 0;
  margin: auto;
  display: grid;
  gap: 18px;
  justify-items: center;
}

.showcase-frame .showcase-card {
  max-width: 400px;
  border-color: #e6e6e6;
  box-shadow: 0 14px 36px -14px rgba(0, 0, 0, 0.08), 0 1px 4px rgba(0, 0, 0, 0.03);
}

.showcase-caption {
  margin: 0;
  color: var(--landing-muted);
  font-size: 11px;
  font-weight: 500;
  letter-spacing: -0.01em;
}

@media (min-width: 1024px) {
  .login-page {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }

  .showcase-panel {
    display: flex;
    align-items: center;
    justify-content: center;
  }
}

@media (prefers-reduced-motion: reduce) {
  .back-arrow,
  .brand-badge,
  .submit-button {
    transition: none;
  }
}
</style>
