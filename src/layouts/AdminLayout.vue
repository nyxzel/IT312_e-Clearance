<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  PopoverContent,
  PopoverPortal,
  PopoverRoot,
  PopoverTrigger,
} from 'reka-ui'
import {
  AlertTriangle,
  ArrowUpDown,
  BarChart3,
  Bell,
  Download,
  FileWarning,
  LayoutGrid,
  LogOut,
  Menu,
  Moon,
  PanelLeft,
  QrCode,
  RefreshCw,
  Sun,
  Upload,
  Users,
  X,
} from 'lucide-vue-next'
import ClearanceMark from '@/components/ClearanceMark.vue'
import { useAdminSummary } from '@/composables/useAdminSummary'
import { useAuthStore } from '@/stores/auth'

const THEME_KEY = 'dnsc_admin_theme'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const {
  totalStudents,
  completedStudents,
  completionPercent,
  totalRejected,
  deadlineInfo,
  recentAlerts,
  loading: summaryLoading,
  refreshSummary,
} = useAdminSummary()

const sidebarCollapsed = ref(false)
const mobileMenuOpen = ref(false)
const alertsOpen = ref(false)
const isDark = ref(false)

const pageTitle = computed(() => route.meta?.title || 'Overview')

const userInitials = computed(() => {
  const parts = (auth.fullName || auth.user?.username || 'AD').trim().split(/\s+/)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return (parts[0]?.slice(0, 2) || 'AD').toUpperCase()
})

const navGroups = computed(() => [
  {
    label: 'CLEARANCE',
    items: [
      { to: '/admin', name: 'admin-dashboard', label: 'Overview', icon: LayoutGrid },
      {
        to: '/admin/clearances',
        name: 'admin-clearances',
        label: 'Clearances',
        icon: Users,
        badge: totalStudents.value || null,
      },
    ],
  },
  {
    label: 'INTEGRATIONS',
    items: [
      { to: '/admin/integrations', name: 'admin-integrations', label: 'Sync & Uploads', icon: ArrowUpDown },
      {
        to: '/admin/logs',
        name: 'admin-logs',
        label: 'Logs & Rejects',
        icon: FileWarning,
        badge: totalRejected.value || null,
        badgeTone: 'warn',
      },
    ],
  },
  {
    label: 'GOVERNANCE',
    items: [
      { to: '/admin/reports', name: 'admin-reports', label: 'Reports', icon: BarChart3 },
      { to: '/verify', name: 'verify-slip', label: 'Verify QR Slip', icon: QrCode },
    ],
  },
])

function applyThemeClass(dark) {
  isDark.value = dark
  document.documentElement.classList.toggle('dark', dark)
}

function toggleTheme() {
  const next = !isDark.value
  applyThemeClass(next)
  try {
    localStorage.setItem(THEME_KEY, next ? 'dark' : 'light')
  } catch {
    // Ignore storage quota errors
  }
}

function formatRelativeTime(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleString('en-PH', { dateStyle: 'short', timeStyle: 'short' })
}

async function handleLogout() {
  await auth.logout()
  router.push({ name: 'login' })
}

function handleKeydown(event) {
  if (event.key === 'Escape') {
    mobileMenuOpen.value = false
  }
}

onMounted(() => {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'dark') applyThemeClass(true)
  } catch {
    // Default to light mode
  }
  refreshSummary()
  document.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', handleKeydown)
  document.documentElement.classList.remove('dark')
})
</script>

<template>
  <div class="admin-shell" :class="{ 'is-collapsed': sidebarCollapsed }">
    <!-- Mobile Backdrop -->
    <div
      v-if="mobileMenuOpen"
      class="mobile-backdrop"
      @click="mobileMenuOpen = false"
    ></div>

    <!-- Left Sidebar -->
    <aside class="sidebar" :class="{ 'is-open': mobileMenuOpen }" aria-label="Admin navigation">
      <div class="sidebar-top">
        <RouterLink to="/" class="workspace-brand" @click="mobileMenuOpen = false">
          <span class="brand-badge">
            <ClearanceMark class="brand-mark" core-fill="var(--adm-btn-bg)" />
          </span>
          <span v-if="!sidebarCollapsed" class="brand-copy">
            <strong>DNSC e-Clearance</strong>
            <small>Admin workspace</small>
          </span>
        </RouterLink>

        <button
          type="button"
          @click="sidebarCollapsed = !sidebarCollapsed"
          :aria-label="sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
          class="collapse-btn desktop-only"
        >
          <PanelLeft :size="15" />
        </button>

        <button
          type="button"
          @click="mobileMenuOpen = false"
          aria-label="Close navigation"
          class="collapse-btn mobile-only"
        >
          <X :size="16" />
        </button>
      </div>

      <nav class="sidebar-nav">
        <div v-for="group in navGroups" :key="group.label" class="nav-group">
          <p v-if="!sidebarCollapsed" class="group-label">{{ group.label }}</p>
          <RouterLink
            v-for="item in group.items"
            :key="item.name"
            :to="item.to"
            class="nav-item"
            :class="{ active: route.name === item.name }"
            :title="sidebarCollapsed ? item.label : undefined"
            @click="mobileMenuOpen = false"
          >
            <component :is="item.icon" :size="16" class="nav-icon" />
            <span v-if="!sidebarCollapsed" class="nav-label">{{ item.label }}</span>
            <span
              v-if="!sidebarCollapsed && item.badge"
              class="nav-badge"
              :class="item.badgeTone"
            >
              {{ item.badge }}
            </span>
          </RouterLink>
        </div>
      </nav>

      <div class="sidebar-footer">
        <div v-if="!sidebarCollapsed" class="progress-widget">
          <div class="widget-head">
            <span>Clearance rate</span>
            <strong>{{ completionPercent }}%</strong>
          </div>
          <div class="widget-track">
            <span :style="{ width: `${completionPercent}%` }"></span>
          </div>
          <p class="widget-sub">
            {{ completedStudents }} of {{ totalStudents }} cleared
            <template v-if="deadlineInfo?.deadline_date">
              &middot; Due {{ deadlineInfo.deadline_date }}
            </template>
          </p>
        </div>

        <div class="user-strip">
          <span class="user-avatar" :title="auth.fullName">{{ userInitials }}</span>
          <div v-if="!sidebarCollapsed" class="user-meta">
            <strong>{{ auth.fullName }}</strong>
            <small>Administrator</small>
          </div>
          <button
            type="button"
            @click="handleLogout"
            aria-label="Sign out"
            title="Sign out"
            class="logout-btn"
          >
            <LogOut :size="14" />
          </button>
        </div>
      </div>
    </aside>

    <!-- Dashboard-01 Inset Surface -->
    <div class="inset-wrapper">
      <div class="workspace-inset">
        <header class="topbar">
          <div class="topbar-left">
            <button
              type="button"
              @click="mobileMenuOpen = true"
              aria-label="Open menu"
              class="mobile-menu-btn mobile-only"
            >
              <Menu :size="18" />
            </button>

            <nav class="breadcrumb" aria-label="Breadcrumb">
              <span class="crumb-prefix">Workspace</span>
              <span class="crumb-sep crumb-prefix">/</span>
              <strong>{{ pageTitle }}</strong>
            </nav>
          </div>

          <div class="topbar-actions">
            <RouterLink to="/admin/reports" class="btn-outline" title="Export reports" aria-label="Export reports">
              <Download :size="14" />
              <span class="btn-label">Export</span>
            </RouterLink>

            <RouterLink to="/admin/integrations" class="btn-solid" title="Sync and import" aria-label="Sync and import">
              <Upload :size="14" />
              <span class="btn-label">Sync &amp; Import</span>
            </RouterLink>

            <!-- Light / Dark Theme Toggle -->
            <button
              type="button"
              @click="toggleTheme"
              :aria-label="isDark ? 'Switch to light theme' : 'Switch to dark theme'"
              :title="isDark ? 'Light mode' : 'Dark mode'"
              class="icon-btn"
            >
              <Sun v-if="isDark" :size="15" />
              <Moon v-else :size="15" />
            </button>

            <!-- Accessible Reka-UI Popover for Live RejectLog + AuditLog Alerts -->
            <PopoverRoot v-model:open="alertsOpen">
              <PopoverTrigger as-child>
                <button
                  type="button"
                  aria-label="Recent audit and reject alerts"
                  class="icon-btn"
                >
                  <Bell :size="15" />
                  <span
                    v-if="totalRejected > 0 || recentAlerts.length > 0"
                    class="bell-dot"
                    :class="{ warn: totalRejected > 0 }"
                  ></span>
                </button>
              </PopoverTrigger>

              <PopoverPortal>
                <PopoverContent
                  :side-offset="8"
                  align="end"
                  class="alerts-popover"
                >
                  <div class="popover-head">
                    <div>
                      <strong>Recent Alerts</strong>
                      <small>Audit &amp; reject feed</small>
                    </div>
                    <button
                      type="button"
                      @click="refreshSummary"
                      :disabled="summaryLoading"
                      class="popover-refresh"
                      aria-label="Refresh alerts"
                    >
                      <RefreshCw :size="13" :class="{ 'animate-spin': summaryLoading }" />
                    </button>
                  </div>

                  <ul v-if="recentAlerts.length" class="alerts-list">
                    <li v-for="alert in recentAlerts" :key="alert.id" class="alert-row">
                      <span class="alert-dot" :class="alert.kind">
                        <AlertTriangle v-if="alert.kind === 'reject'" :size="12" />
                      </span>
                      <div class="alert-copy">
                        <strong>{{ alert.title }}</strong>
                        <p>{{ alert.detail }}</p>
                        <small v-if="alert.timestamp">{{ formatRelativeTime(alert.timestamp) }}</small>
                      </div>
                    </li>
                  </ul>
                  <p v-else class="alerts-empty">No recent alerts recorded.</p>

                  <RouterLink
                    to="/admin/logs"
                    class="popover-footer"
                    @click="alertsOpen = false"
                  >
                    View all logs &rarr;
                  </RouterLink>
                </PopoverContent>
              </PopoverPortal>
            </PopoverRoot>
          </div>
        </header>

        <main class="page-content">
          <div class="content-container">
            <RouterView v-slot="{ Component }">
              <Transition name="page-fade" mode="out-in">
                <component :is="Component" />
              </Transition>
            </RouterView>
          </div>
        </main>
      </div>
    </div>
  </div>
</template>

<style scoped>
.admin-shell {
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  background: var(--adm-shell);
  color: var(--adm-ink);
  font-family: var(--landing-font);
  transition: background 0.2s ease, color 0.2s ease;
}

/* Sidebar */
.sidebar {
  position: fixed;
  z-index: 40;
  inset: 0 auto 0 0;
  width: 242px;
  display: flex;
  flex-direction: column;
  background: var(--adm-shell);
  transform: translateX(-100%);
  transition: transform 0.22s var(--ease-emerge), width 0.22s var(--ease-emerge);
}

.sidebar.is-open {
  transform: translateX(0);
  border-right: 1px solid var(--adm-border);
}

.mobile-backdrop {
  position: fixed;
  z-index: 35;
  inset: 0;
  background: rgba(0, 0, 0, 0.35);
  backdrop-filter: blur(2px);
}

.sidebar-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  height: 60px;
  padding: 0 14px;
}

.workspace-brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  color: var(--adm-ink);
  text-decoration: none;
}

.brand-badge {
  display: grid;
  flex: none;
  width: 28px;
  height: 28px;
  place-items: center;
  border-radius: 8px;
  background: var(--adm-btn-bg);
  color: var(--adm-btn-ink);
}

.brand-mark {
  width: 20px;
  height: 20px;
}

.brand-copy {
  display: grid;
  min-width: 0;
  line-height: 1.2;
}

.brand-copy strong {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: -0.03em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.brand-copy small {
  color: var(--adm-muted);
  font-size: 10.5px;
}

.collapse-btn {
  display: grid;
  flex: none;
  width: 28px;
  height: 28px;
  place-items: center;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--adm-muted);
  cursor: pointer;
}

.collapse-btn:hover {
  background: var(--adm-surface-hover);
  color: var(--adm-ink);
}

.sidebar-nav {
  flex: 1;
  overflow-y: auto;
  padding: 10px 10px 16px;
  display: grid;
  align-content: start;
  gap: 18px;
}

.nav-group {
  display: grid;
  gap: 2px;
}

.group-label {
  margin: 0 0 6px;
  padding: 0 10px;
  color: var(--adm-muted);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  height: 36px;
  padding: 0 10px;
  border-radius: 8px;
  color: var(--adm-muted);
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;
  transition: background 0.16s ease, color 0.16s ease;
}

.nav-item:hover {
  background: var(--adm-surface-hover);
  color: var(--adm-ink);
}

.nav-item.active {
  background: var(--adm-surface);
  color: var(--adm-ink);
  font-weight: 600;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06), 0 0 0 1px var(--adm-border);
}

.nav-item.active .nav-icon {
  color: var(--accent-primary);
}

.nav-icon {
  flex: none;
}

.nav-label {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.nav-badge {
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--adm-border-subtle);
  color: var(--adm-ink);
  font-size: 10.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.nav-item.active .nav-badge:not(.warn) {
  background: var(--accent-tint);
  color: var(--accent-ink);
}

.nav-badge.warn {
  background: var(--adm-pill-warn-bg);
  color: var(--adm-pill-warn-ink);
}

.sidebar-footer {
  padding: 12px;
  display: grid;
  gap: 12px;
}

.progress-widget {
  padding: 11px 12px;
  border: 1px solid var(--adm-border);
  border-radius: 9px;
  background: var(--adm-surface);
}

.widget-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11.5px;
  color: var(--adm-muted);
}

.widget-head strong {
  color: var(--accent-ink);
  font-weight: 700;
}

.widget-track {
  height: 5px;
  margin-top: 8px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--adm-border);
}

.widget-track span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--accent-primary);
  transition: width 0.55s var(--ease-emerge);
}

.widget-sub {
  margin: 7px 0 0;
  color: var(--adm-muted);
  font-size: 10.5px;
}

.user-strip {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 4px 2px;
}

.user-avatar {
  display: grid;
  flex: none;
  width: 30px;
  height: 30px;
  place-items: center;
  border-radius: 50%;
  background: var(--accent-tint);
  color: var(--accent-ink);
  border: 1px solid var(--accent-border);
  font-size: 11px;
  font-weight: 700;
}

.user-meta {
  flex: 1;
  min-width: 0;
  display: grid;
  line-height: 1.25;
}

.user-meta strong {
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-meta small {
  color: var(--adm-muted);
  font-size: 10.5px;
}

.logout-btn {
  display: grid;
  flex: none;
  width: 28px;
  height: 28px;
  place-items: center;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--adm-muted);
  cursor: pointer;
}

.logout-btn:hover {
  background: var(--adm-surface-hover);
  color: var(--adm-ink);
}

/* Dashboard-01 Inset Surface */
.inset-wrapper {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.workspace-inset {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: var(--adm-surface);
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  height: 56px;
  padding: 0 clamp(16px, 3vw, 28px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-bottom: 1px solid var(--adm-border-subtle);
  background: var(--adm-surface);
}

.topbar-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.mobile-menu-btn {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border: 1px solid var(--adm-border);
  border-radius: 8px;
  background: var(--adm-surface);
  color: var(--adm-ink);
  cursor: pointer;
}

.breadcrumb {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: var(--adm-muted);
}

.breadcrumb strong {
  color: var(--adm-ink);
  font-weight: 600;
}

.crumb-sep {
  opacity: 0.45;
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-outline,
.btn-solid {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 12px;
  border-radius: 8px;
  font-size: 12.5px;
  font-weight: 600;
  text-decoration: none;
  transition: background 0.15s ease, transform 0.12s ease;
}

.btn-outline {
  border: 1px solid var(--adm-border);
  background: var(--adm-surface);
  color: var(--adm-ink);
}

.btn-outline:hover {
  background: var(--adm-surface-muted);
}

.btn-solid {
  border: 1px solid var(--adm-btn-bg);
  background: var(--adm-btn-bg);
  color: var(--adm-btn-ink);
}

.btn-solid:hover {
  background: var(--adm-btn-hover);
}

.btn-solid:active {
  transform: scale(0.98);
}

.icon-btn {
  position: relative;
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border: 1px solid var(--adm-border);
  border-radius: 8px;
  background: var(--adm-surface);
  color: var(--adm-ink);
  cursor: pointer;
  transition: background 0.15s ease;
}

.icon-btn:hover {
  background: var(--adm-surface-muted);
}

.bell-dot {
  position: absolute;
  top: 7px;
  right: 7px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent-primary);
}

.bell-dot.warn {
  background: #dc2626;
}

.page-content {
  flex: 1;
  min-width: 0;
  padding: 24px clamp(16px, 3vw, 28px) 48px;
}

.content-container {
  max-width: 1180px;
  min-width: 0;
  margin-inline: auto;
}

/* Route Transition */
.page-fade-enter-active,
.page-fade-leave-active {
  transition: opacity 0.16s ease, transform 0.16s var(--ease-emerge);
}

.page-fade-enter-from {
  opacity: 0;
  transform: translateY(5px);
}

.page-fade-leave-to {
  opacity: 0;
}

.desktop-only {
  display: none;
}

@media (min-width: 1024px) {
  .admin-shell {
    grid-template-columns: 242px minmax(0, 1fr);
    transition: grid-template-columns 0.22s var(--ease-emerge);
  }

  .admin-shell.is-collapsed {
    grid-template-columns: 68px minmax(0, 1fr);
  }

  .sidebar {
    position: sticky;
    top: 0;
    height: 100vh;
    width: auto;
    transform: none;
  }

  .inset-wrapper {
    padding: 8px 8px 8px 0;
  }

  .workspace-inset {
    border: 1px solid var(--adm-border);
    border-radius: 14px;
    overflow: clip;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
  }

  .admin-shell.is-collapsed .sidebar-top {
    justify-content: center;
    padding: 0 8px;
  }

  .admin-shell.is-collapsed .workspace-brand {
    display: none;
  }

  .admin-shell.is-collapsed .nav-item {
    justify-content: center;
    padding: 0;
  }

  .admin-shell.is-collapsed .nav-item.active::before {
    display: none;
  }

  .admin-shell.is-collapsed .user-strip {
    flex-direction: column;
    gap: 8px;
  }

  .mobile-only,
  .mobile-backdrop {
    display: none !important;
  }

  .desktop-only {
    display: grid;
  }
}

@media (max-width: 520px) {
  .btn-label,
  .crumb-prefix {
    display: none;
  }

  .topbar-actions {
    gap: 6px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .page-fade-enter-active,
  .page-fade-leave-active,
  .widget-track span {
    transition: none !important;
  }
}
</style>

<style>
/* Portaled Reka-UI PopoverContent styles */
.alerts-popover {
  z-index: 55;
  width: min(350px, calc(100vw - 32px));
  border: 1px solid var(--adm-border);
  border-radius: 12px;
  background: var(--adm-surface);
  color: var(--adm-ink);
  font-family: var(--landing-font);
  box-shadow: 0 18px 44px -12px rgba(0, 0, 0, 0.22);
  overflow: hidden;
  animation: popover-emerge 0.18s var(--ease-emerge) both;
}

@keyframes popover-emerge {
  from {
    opacity: 0;
    transform: translateY(-4px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.alerts-popover .popover-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  border-bottom: 1px solid var(--adm-border-subtle);
}

.alerts-popover .popover-head strong {
  display: block;
  font-size: 13px;
  font-weight: 650;
}

.alerts-popover .popover-head small {
  color: var(--adm-muted);
  font-size: 11px;
}

.alerts-popover .popover-refresh {
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--adm-muted);
  cursor: pointer;
}

.alerts-popover .popover-refresh:hover {
  background: var(--adm-surface-hover);
  color: var(--adm-ink);
}

.alerts-popover .alerts-list {
  margin: 0;
  padding: 0;
  max-height: 300px;
  overflow-y: auto;
  list-style: none;
}

.alerts-popover .alert-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 11px 14px;
  border-bottom: 1px solid var(--adm-border-subtle);
}

.alerts-popover .alert-dot {
  margin-top: 3px;
  flex: none;
  display: grid;
  width: 18px;
  height: 18px;
  place-items: center;
  border-radius: 50%;
  background: var(--accent-tint);
  color: var(--accent-ink);
}

.alerts-popover .alert-dot.reject {
  background: var(--adm-pill-warn-bg);
  color: var(--adm-pill-warn-ink);
}

.alerts-popover .alert-dot.audit::after {
  content: "";
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent-primary);
}

.alerts-popover .alert-copy {
  min-width: 0;
}

.alerts-popover .alert-copy strong {
  display: block;
  font-size: 12px;
  font-weight: 600;
}

.alerts-popover .alert-copy p {
  margin: 2px 0 0;
  font-size: 11.5px;
  color: var(--adm-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.alerts-popover .alert-copy small {
  display: block;
  margin-top: 2px;
  font-size: 10px;
  color: var(--adm-muted);
}

.alerts-popover .alerts-empty {
  margin: 0;
  padding: 20px 14px;
  text-align: center;
  font-size: 12px;
  color: var(--adm-muted);
}

.alerts-popover .popover-footer {
  display: block;
  padding: 10px 14px;
  border-top: 1px solid var(--adm-border-subtle);
  background: var(--adm-surface-muted);
  color: var(--accent-ink);
  font-size: 12px;
  font-weight: 600;
  text-align: center;
  text-decoration: none;
}

.alerts-popover .popover-footer:hover {
  background: var(--accent-tint);
}
</style>
