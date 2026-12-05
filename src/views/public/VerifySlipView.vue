<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  AlertCircle,
  Camera,
  Check,
  ImageUp,
  Loader2,
  Printer,
  Search,
  ShieldAlert,
  X,
} from 'lucide-vue-next'
import ClearanceMark from '@/components/ClearanceMark.vue'
import { useAuthStore } from '@/stores/auth'
import { extractApiError } from '@/services/api'
import { hubApi } from '@/services/hubApi'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const tokenInput = ref(extractToken(typeof route.params.token === 'string' ? route.params.token : ''))
const tokenInputEl = ref(null)
const loading = ref(false)
const result = ref(null)
const errorMsg = ref('')

// Progressive QR camera/image scanning via native BarcodeDetector when available
const qrScanSupported = ref(false)
const cameraSupported = ref(false)
const scannerOpen = ref(false)
const scannerError = ref('')
const videoEl = ref(null)
const fileInputEl = ref(null)

let mediaStream = null
let scanFrame = 0
let qrDetector = null

const sortedItems = computed(() => {
  const items = result.value?.clearance?.items
  if (!Array.isArray(items)) return []
  return [...items].sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0))
})

const clearedCount = computed(() =>
  sortedItems.value.filter((item) => item.status?.toLowerCase() === 'cleared').length,
)

const progressPercent = computed(() => {
  if (!sortedItems.value.length) return 0
  return Math.round((clearedCount.value / sortedItems.value.length) * 100)
})

const overallStatus = computed(() => result.value?.clearance?.status?.toLowerCase() || 'pending')
const isCompleted = computed(() => overallStatus.value === 'completed')
const hasItemHold = computed(() =>
  sortedItems.value.some((item) => item.status?.toLowerCase() === 'has_issue'),
)

const overallBadge = computed(() => {
  if (isCompleted.value) return { label: 'Cleared', tone: 'cleared', title: 'Authentic clearance slip' }
  if (overallStatus.value === 'rejected') {
    return { label: 'Rejected', tone: 'hold', title: 'Authentic slip — clearance rejected' }
  }
  if (hasItemHold.value) {
    return { label: 'On hold', tone: 'hold', title: 'Authentic slip — office hold on record' }
  }
  if (overallStatus.value === 'pending') {
    return { label: 'Pending', tone: 'progress', title: 'Authentic slip — pending review' }
  }
  return { label: 'In progress', tone: 'progress', title: 'Authentic slip — clearance incomplete' }
})

function extractToken(raw) {
  const trimmed = String(raw || '').trim()
  if (!trimmed) return ''

  // Accept pasted /verify/<token>, /verify-slip/<token>, or full verification URLs
  const pathMatch = trimmed.match(/\/(?:verify-slip|verify)\/([^/?#]+)\/?$/i)
  if (pathMatch?.[1]) {
    try {
      return decodeURIComponent(pathMatch[1])
    } catch {
      return pathMatch[1]
    }
  }

  return trimmed
}

function formatDate(isoStr) {
  if (!isoStr) return '—'
  return new Date(isoStr).toLocaleString('en-PH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function formatMoney(val) {
  const num = Number(val || 0)
  if (!num) return '—'
  return `Php ${num.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function itemPill(status) {
  const normalized = status?.toLowerCase()
  if (normalized === 'cleared') return { label: 'Cleared', tone: 'cleared' }
  if (normalized === 'has_issue') return { label: 'On hold', tone: 'hold' }
  return { label: 'Pending', tone: 'pending' }
}

async function verifyNow(updateUrl = true) {
  const cleaned = extractToken(tokenInput.value)
  if (!cleaned) return
  tokenInput.value = cleaned

  if (updateUrl && route.params.token !== cleaned) {
    router.replace({ name: 'verify-slip', params: { token: cleaned } })
  }

  stopCameraScan()
  loading.value = true
  errorMsg.value = ''
  result.value = null

  try {
    const data = await hubApi.verifySlip(cleaned)
    if (!data?.valid || !data?.clearance) {
      errorMsg.value = data?.error || 'Invalid, unsigned, or tampered clearance slip token.'
      return
    }
    result.value = data
  } catch (err) {
    errorMsg.value = extractApiError(err, 'Invalid, unsigned, or tampered clearance slip token.')
  } finally {
    loading.value = false
  }
}

function clearLookup() {
  stopCameraScan()
  tokenInput.value = ''
  result.value = null
  errorMsg.value = ''
  if (route.params.token) {
    router.replace({ name: 'verify-slip' })
  }
  tokenInputEl.value?.focus()
}

function stopCameraScan() {
  if (scanFrame) {
    window.cancelAnimationFrame(scanFrame)
    scanFrame = 0
  }
  if (mediaStream) {
    mediaStream.getTracks().forEach((track) => track.stop())
    mediaStream = null
  }
  if (videoEl.value) {
    videoEl.value.srcObject = null
  }
  scannerOpen.value = false
}

async function startCameraScan() {
  if (!qrDetector || !cameraSupported.value) return
  scannerError.value = ''
  scannerOpen.value = true

  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    })
    if (!videoEl.value) {
      stopCameraScan()
      return
    }
    videoEl.value.srcObject = mediaStream
    await videoEl.value.play()

    const scanTick = async () => {
      if (!scannerOpen.value || !videoEl.value) return
      try {
        if (videoEl.value.readyState >= 2) {
          const codes = await qrDetector.detect(videoEl.value)
          const rawValue = codes?.[0]?.rawValue
          if (rawValue) {
            tokenInput.value = extractToken(rawValue)
            await verifyNow(true)
            return
          }
        }
      } catch {
        // Ignore transient decode misses between frames
      }
      scanFrame = window.requestAnimationFrame(scanTick)
    }

    scanFrame = window.requestAnimationFrame(scanTick)
  } catch {
    stopCameraScan()
    scannerError.value = 'Camera access was declined or unavailable. Paste the token or upload a QR image instead.'
  }
}

function triggerQrUpload() {
  scannerError.value = ''
  fileInputEl.value?.click()
}

async function handleQrImageUpload(event) {
  const file = event.target?.files?.[0]
  if (event.target) event.target.value = ''
  if (!file || !qrDetector) return

  scannerError.value = ''
  let bitmap = null
  try {
    bitmap = await createImageBitmap(file)
    const codes = await qrDetector.detect(bitmap)
    const rawValue = codes?.[0]?.rawValue
    if (!rawValue) {
      scannerError.value = 'No readable QR code found in that image.'
      return
    }
    tokenInput.value = extractToken(rawValue)
    await verifyNow(true)
  } catch {
    scannerError.value = 'Unable to read that image. Please paste the slip token directly.'
  } finally {
    bitmap?.close?.()
  }
}

function printSummary() {
  window.print()
}

watch(
  () => route.params.token,
  (nextToken) => {
    if (typeof nextToken === 'string' && nextToken.trim()) {
      const cleaned = extractToken(nextToken)
      if (cleaned !== tokenInput.value || !result.value) {
        tokenInput.value = cleaned
        verifyNow(false)
      }
    } else if (!nextToken) {
      tokenInput.value = ''
      result.value = null
      errorMsg.value = ''
    }
  },
)

onMounted(async () => {
  if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
    try {
      const formats = await window.BarcodeDetector.getSupportedFormats()
      if (formats.includes('qr_code')) {
        qrDetector = new window.BarcodeDetector({ formats: ['qr_code'] })
        qrScanSupported.value = true
        cameraSupported.value = Boolean(navigator.mediaDevices?.getUserMedia)
      }
    } catch {
      qrScanSupported.value = false
    }
  }

  if (tokenInput.value.trim()) {
    verifyNow(false)
  }
})

onBeforeUnmount(() => {
  stopCameraScan()
})
</script>

<template>
  <div class="verify-page">
    <!-- Minimal Portal Header -->
    <header class="verify-header print-hidden">
      <div class="header-inner">
        <RouterLink to="/" class="wordmark" aria-label="DNSC e-Clearance home">
          <span class="wordmark-badge">
            <ClearanceMark class="wordmark-mark" />
          </span>
          <span class="wordmark-text">
            DNSC <span>e-Clearance</span>
          </span>
        </RouterLink>

        <nav class="header-nav" aria-label="Verification navigation">
          <RouterLink to="/" class="nav-link">Home</RouterLink>
          <RouterLink
            v-if="auth.isAuthenticated && auth.hubRole"
            :to="auth.roleHomeRoute()"
            class="nav-pill"
          >
            Dashboard
          </RouterLink>
          <RouterLink v-else to="/login" class="nav-pill">Sign in</RouterLink>
        </nav>
      </div>
    </header>

    <main class="verify-main">
      <section class="lookup-section print-hidden">
        <h1 class="page-title">Verify clearance slip</h1>
        <p class="page-subtitle">
          Enter a signed clearance token or verification link to confirm authenticity and office sign-offs.
        </p>

        <form @submit.prevent="verifyNow(true)" class="lookup-bar">
          <div class="input-wrap">
            <Search :size="15" class="input-icon" aria-hidden="true" />
            <input
              ref="tokenInputEl"
              v-model="tokenInput"
              type="text"
              required
              autocomplete="off"
              spellcheck="false"
              placeholder="2023-59928.uuid.signature or /verify/... URL"
              class="token-input"
              aria-label="Clearance slip signed token or URL"
            />
            <button
              v-if="tokenInput"
              type="button"
              @click="clearLookup"
              aria-label="Clear input"
              class="icon-action"
            >
              <X :size="14" />
            </button>
          </div>

          <div class="lookup-actions">
            <template v-if="qrScanSupported">
              <button
                v-if="cameraSupported"
                type="button"
                @click="scannerOpen ? stopCameraScan() : startCameraScan()"
                :aria-label="scannerOpen ? 'Close QR camera' : 'Scan QR with camera'"
                title="Scan QR with camera"
                class="scan-button"
              >
                <Camera :size="15" />
              </button>
              <button
                type="button"
                @click="triggerQrUpload"
                aria-label="Upload QR image"
                title="Upload QR image"
                class="scan-button"
              >
                <ImageUp :size="15" />
              </button>
              <input
                ref="fileInputEl"
                type="file"
                accept="image/*"
                class="hidden"
                @change="handleQrImageUpload"
              />
            </template>

            <button type="submit" :disabled="loading" class="verify-submit">
              <Loader2 v-if="loading" :size="15" class="animate-spin" />
              <span>{{ loading ? 'Verifying...' : 'Verify' }}</span>
            </button>
          </div>
        </form>

        <p v-if="scannerError" role="status" class="scanner-note">
          {{ scannerError }}
        </p>

        <!-- Inline Camera QR Preview -->
        <div v-if="scannerOpen" class="scanner-box">
          <video ref="videoEl" playsinline muted class="scanner-video"></video>
          <div class="scanner-bar">
            <span>Point camera at student's clearance QR code</span>
            <button type="button" @click="stopCameraScan" class="scanner-close">Cancel</button>
          </div>
        </div>

        <p v-if="!result && !errorMsg && !loading && !scannerOpen" class="idle-hint">
          Checks HMAC-SHA256 slip signatures directly against current DNSC office records.
        </p>
      </section>

      <!-- Rejected / Tampered Token Card -->
      <section v-if="errorMsg" role="alert" class="rejected-card">
        <span class="rejected-icon">
          <ShieldAlert :size="18" />
        </span>
        <div class="rejected-copy">
          <h2>Verification rejected</h2>
          <p>{{ errorMsg }}</p>
        </div>
        <button type="button" @click="clearLookup" class="retry-button print-hidden">
          Try another
        </button>
      </section>

      <!-- Authentic Verification Result -->
      <article v-if="result?.valid && result.clearance" class="result-card">
        <header class="result-banner" :class="overallBadge.tone">
          <div class="banner-left">
            <span class="banner-icon" :class="overallBadge.tone">
              <Check v-if="isCompleted" :size="16" />
              <AlertCircle v-else :size="16" />
            </span>
            <div>
              <h2>{{ overallBadge.title }}</h2>
              <p>
                HMAC-SHA256 valid
                <template v-if="result.verified_at">
                  &middot; Completed {{ formatDate(result.verified_at) }}
                </template>
              </p>
            </div>
          </div>

          <div class="banner-right">
            <span class="status-pill" :class="overallBadge.tone">
              {{ overallBadge.label }}
            </span>
            <button
              type="button"
              @click="printSummary"
              aria-label="Print verification summary"
              title="Print verification summary"
              class="print-button print-hidden"
            >
              <Printer :size="14" />
            </button>
          </div>
        </header>

        <!-- Student Summary -->
        <div class="student-grid">
          <div>
            <span class="meta-label">Student</span>
            <strong class="meta-value">{{ result.clearance.student_name }}</strong>
          </div>
          <div>
            <span class="meta-label">Student ID</span>
            <strong class="meta-value mono">{{ result.clearance.student_id }}</strong>
          </div>
          <div>
            <span class="meta-label">Program</span>
            <strong class="meta-value">
              {{ result.clearance.program || '—' }}
              <template v-if="result.clearance.year_level">
                &middot; Year {{ result.clearance.year_level }}
              </template>
            </strong>
          </div>
          <div>
            <span class="meta-label">Enrollment</span>
            <strong class="meta-value">{{ result.clearance.student_status || '—' }}</strong>
          </div>
        </div>

        <!-- Progress Strip -->
        <div class="progress-section">
          <div class="progress-head">
            <span>Office sign-offs</span>
            <strong>{{ clearedCount }} of {{ sortedItems.length }} cleared</strong>
          </div>
          <div class="progress-track">
            <span :style="{ width: `${progressPercent}%` }"></span>
          </div>
        </div>

        <!-- Per-Office Sign-Off List -->
        <ul class="office-list">
          <li v-for="item in sortedItems" :key="item.id" class="office-row">
            <div class="office-main">
              <span class="office-dot" :class="itemPill(item.status).tone">
                <Check v-if="itemPill(item.status).tone === 'cleared'" :size="13" />
                <span v-else></span>
              </span>
              <div class="office-copy">
                <span class="office-name">{{ item.office_name }}</span>
                <small class="office-detail">
                  <template v-if="item.remarks">{{ item.remarks }}</template>
                  <template v-else-if="itemPill(item.status).tone === 'cleared'">Signed off</template>
                  <template v-else>Awaiting office update</template>
                  <template v-if="item.cleared_at">
                    &middot; {{ formatDate(item.cleared_at) }}
                  </template>
                </small>
              </div>
            </div>

            <div class="office-meta">
              <span
                v-if="Number(item.amount_due || 0) > 0"
                class="office-amount"
              >
                {{ formatMoney(item.amount_due) }}
              </span>
              <span class="status-pill" :class="itemPill(item.status).tone">
                {{ itemPill(item.status).label }}
              </span>
            </div>
          </li>
        </ul>

        <footer class="result-footer">
          <span><span class="live-dot" aria-hidden="true"></span>Verified against DNSC e-Clearance registry</span>
          <span class="token-ref mono">{{ result.clearance.student_id }}</span>
        </footer>
      </article>
    </main>
  </div>
</template>

<style scoped>
.verify-page {
  min-height: 100vh;
  background: var(--landing-canvas);
  color: var(--landing-ink);
  font-family: var(--landing-font);
}

/* Header */
.verify-header {
  position: sticky;
  top: 0;
  z-index: 20;
  border-bottom: 1px solid #ececec;
  background: color-mix(in srgb, var(--landing-canvas) 88%, transparent);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.header-inner {
  width: min(920px, calc(100% - 40px));
  height: 68px;
  margin-inline: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.wordmark {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--landing-ink);
  text-decoration: none;
}

.wordmark-badge {
  display: grid;
  width: 29px;
  height: 29px;
  place-items: center;
  border-radius: 9px;
  color: #fff;
  background: var(--landing-ink);
}

.wordmark-mark {
  width: 22px;
  height: 22px;
}

.wordmark-text {
  font-size: 14px;
  font-weight: 700;
  letter-spacing: -0.04em;
}

.wordmark-text span {
  color: #777;
  font-weight: 500;
}

.header-nav {
  display: flex;
  align-items: center;
  gap: 20px;
}

.nav-link {
  color: #666;
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
  transition: color 0.15s ease;
}

.nav-link:hover {
  color: var(--landing-ink);
}

.nav-pill {
  display: inline-flex;
  align-items: center;
  padding: 8px 15px;
  border-radius: 999px;
  background: var(--landing-ink);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
  transition: opacity 0.15s ease;
}

.nav-pill:hover {
  opacity: 0.88;
}

/* Main */
.verify-main {
  width: min(740px, calc(100% - 40px));
  margin-inline: auto;
  padding: clamp(36px, 5vw, 64px) 0 80px;
  display: grid;
  gap: 24px;
}

.page-title {
  margin: 0;
  font-size: clamp(26px, 3.6vw, 34px);
  font-weight: 600;
  letter-spacing: -0.05em;
  line-height: 1.12;
}

.page-subtitle {
  margin: 8px 0 0;
  color: #707070;
  font-size: 13.5px;
  line-height: 1.6;
}

.lookup-bar {
  margin-top: 22px;
  padding: 6px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  border: 1px solid #e2e2e2;
  border-radius: 10px;
  background: var(--landing-surface);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.03);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.lookup-bar:focus-within {
  border-color: var(--landing-ink);
  box-shadow: 0 0 0 2px rgba(26, 26, 26, 0.06);
}

.input-wrap {
  position: relative;
  flex: 1 1 260px;
  min-width: 0;
  display: flex;
  align-items: center;
}

.input-icon {
  position: absolute;
  left: 11px;
  color: #a3a3a3;
  pointer-events: none;
}

.token-input {
  width: 100%;
  height: 38px;
  padding: 0 32px 0 34px;
  border: 0;
  background: transparent;
  color: var(--landing-ink);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12.5px;
}

.token-input::placeholder {
  color: #a3a3a3;
  font-family: var(--landing-font);
}

.token-input:focus {
  outline: none;
}

.icon-action {
  position: absolute;
  right: 6px;
  display: grid;
  width: 24px;
  height: 24px;
  place-items: center;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: #878787;
  cursor: pointer;
}

.icon-action:hover {
  color: var(--landing-ink);
  background: #f3f3f3;
}

.lookup-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
}

.scan-button {
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  border: 1px solid #e8e8e8;
  border-radius: 7px;
  background: var(--landing-canvas);
  color: #555;
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease;
}

.scan-button:hover {
  border-color: #d0d0d0;
  color: var(--landing-ink);
}

.verify-submit {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 38px;
  padding: 0 18px;
  border: 0;
  border-radius: 7px;
  background: var(--landing-ink);
  color: #fff;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.15s ease;
}

.verify-submit:hover:not(:disabled) {
  opacity: 0.88;
}

.verify-submit:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.scanner-note {
  margin: 10px 0 0;
  color: #991b1b;
  font-size: 12px;
}

.scanner-box {
  margin-top: 14px;
  overflow: hidden;
  border: 1px solid #e4e4e4;
  border-radius: 10px;
  background: #111;
}

.scanner-video {
  display: block;
  width: 100%;
  max-height: 280px;
  object-fit: cover;
}

.scanner-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  background: var(--landing-surface);
  border-top: 1px solid #ececec;
  font-size: 12px;
  color: #666;
}

.scanner-close {
  border: 0;
  background: transparent;
  color: var(--landing-ink);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.idle-hint {
  margin: 14px 0 0;
  color: var(--landing-muted);
  font-size: 12px;
}

/* Rejected Card */
.rejected-card {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 18px 20px;
  border: 1px solid #f2cccc;
  border-radius: 11px;
  background: var(--landing-surface);
}

.rejected-icon {
  display: grid;
  flex: 0 0 34px;
  width: 34px;
  height: 34px;
  place-items: center;
  border-radius: 50%;
  background: #fef2f2;
  color: #b91c1c;
}

.rejected-copy {
  flex: 1;
  min-width: 0;
}

.rejected-copy h2 {
  margin: 0;
  font-size: 14px;
  font-weight: 650;
  color: var(--landing-ink);
}

.rejected-copy p {
  margin: 4px 0 0;
  font-size: 12.5px;
  color: #7f1d1d;
  line-height: 1.5;
}

.retry-button {
  flex: none;
  padding: 7px 12px;
  border: 1px solid #e5e5e5;
  border-radius: 7px;
  background: var(--landing-canvas);
  color: var(--landing-ink);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.retry-button:hover {
  background: #f0f0f0;
}

/* Verified Result Card */
.result-card {
  overflow: hidden;
  border: 1px solid #e6e6e6;
  border-radius: 12px;
  background: var(--landing-surface);
  box-shadow: 0 14px 36px -14px rgba(0, 0, 0, 0.06), 0 1px 4px rgba(0, 0, 0, 0.03);
}

.result-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 22px;
  border-bottom: 1px solid #ececec;
}

.result-banner.cleared {
  background: #f6faf6;
}

.result-banner.progress,
.result-banner.hold {
  background: #fcf9f2;
}

.banner-left {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.banner-icon {
  display: grid;
  flex: 0 0 32px;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: 50%;
}

.banner-icon.cleared {
  background: var(--landing-green-tint);
  color: var(--landing-green-ink);
}

.banner-icon.progress,
.banner-icon.hold {
  background: #f8e8cd;
  color: #95570a;
}

.banner-left h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 650;
  letter-spacing: -0.02em;
  color: var(--landing-ink);
}

.banner-left p {
  margin: 3px 0 0;
  font-size: 11.5px;
  color: #666;
}

.banner-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.print-button {
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border: 1px solid #e5e5e5;
  border-radius: 7px;
  background: var(--landing-surface);
  color: #666;
  cursor: pointer;
  transition: color 0.15s ease, border-color 0.15s ease;
}

.print-button:hover {
  color: var(--landing-ink);
  border-color: #cfcfcf;
}

/* Student Metadata Grid */
.student-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px 20px;
  padding: 18px 22px;
  border-bottom: 1px solid #f0f0f0;
}

.meta-label {
  display: block;
  color: var(--landing-muted);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.meta-value {
  display: block;
  margin-top: 4px;
  color: var(--landing-ink);
  font-size: 13px;
  font-weight: 600;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-variant-numeric: tabular-nums;
}

/* Progress Strip */
.progress-section {
  padding: 16px 22px 10px;
}

.progress-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11.5px;
  color: #707070;
}

.progress-head strong {
  color: var(--landing-ink);
  font-weight: 650;
}

.progress-track {
  height: 4px;
  margin-top: 8px;
  overflow: hidden;
  border-radius: 4px;
  background: #ededed;
}

.progress-track span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--landing-green);
  transition: width 0.35s ease;
}

/* Office Sign-Off Rows */
.office-list {
  margin: 0;
  padding: 6px 22px 10px;
  list-style: none;
}

.office-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px 16px;
  padding: 14px 0;
  border-bottom: 1px solid #f2f2f2;
}

.office-row:last-child {
  border-bottom: 0;
}

.office-main {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1 1 0;
  min-width: 0;
}

.office-dot {
  display: grid;
  flex: 0 0 25px;
  width: 25px;
  height: 25px;
  place-items: center;
  border-radius: 50%;
}

.office-dot.cleared {
  background: var(--landing-green-tint);
  color: var(--landing-green-ink);
}

.office-dot.hold {
  border: 1px solid #f3c4c4;
  background: #fef2f2;
}

.office-dot.hold span {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #b91c1c;
}

.office-dot.pending {
  border: 1px solid #dedede;
}

.office-dot.pending span {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #a4a4a4;
}

.office-copy {
  min-width: 0;
}

.office-name {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: var(--landing-ink);
}

.office-detail {
  display: block;
  margin-top: 2px;
  color: #808080;
  font-size: 11px;
  line-height: 1.45;
}

.office-meta {
  display: flex;
  flex: none;
  align-items: center;
  gap: 10px;
  margin-left: auto;
}

.office-amount {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
  font-weight: 600;
  color: #444;
  font-variant-numeric: tabular-nums;
}

.status-pill {
  padding: 5px 9px;
  border-radius: 5px;
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
}

.status-pill.cleared {
  color: var(--landing-green-ink);
  background: var(--landing-green-tint);
}

.status-pill.hold {
  color: #991b1b;
  background: #fef2f2;
}

.status-pill.progress {
  color: #95570a;
  background: #f8e8cd;
}

.status-pill.pending {
  color: #6e6e6e;
  background: #f2f2f2;
}

.result-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 22px;
  border-top: 1px solid #f0f0f0;
  background: #fafafa;
  color: var(--landing-muted);
  font-size: 10.5px;
}

.live-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  margin-right: 7px;
  border-radius: 50%;
  background: var(--landing-green);
  vertical-align: middle;
}

@media (min-width: 640px) {
  .student-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

@media (max-width: 520px) {
  .lookup-actions {
    width: 100%;
    justify-content: flex-end;
  }

  .verify-submit {
    flex: 1;
  }

  .rejected-card {
    flex-wrap: wrap;
  }

  .office-row {
    align-items: flex-start;
  }

  .office-meta {
    flex-direction: column;
    align-items: flex-end;
    gap: 4px;
  }
}

@media print {
  .print-hidden {
    display: none !important;
  }

  .verify-page {
    background: #fff;
  }

  .verify-main {
    width: 100%;
    padding: 0;
  }

  .result-card {
    box-shadow: none;
    border-color: #d4d4d4;
  }
}
</style>
