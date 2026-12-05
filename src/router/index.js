import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const LandingView = () => import('@/views/public/LandingView.vue')
const LoginView = () => import('@/views/public/LoginView.vue')
const VerifySlipView = () => import('@/views/public/VerifySlipView.vue')

const StudentDashboardView = () => import('@/views/student/StudentDashboardView.vue')
const StaffDashboardView = () => import('@/views/staff/StaffDashboardView.vue')

const AdminLayout = () => import('@/layouts/AdminLayout.vue')
const AdminOverviewView = () => import('@/views/admin/AdminOverviewView.vue')
const AdminClearancesView = () => import('@/views/admin/AdminClearancesView.vue')
const AdminIntegrationsView = () => import('@/views/admin/AdminIntegrationsView.vue')
const AdminLogsView = () => import('@/views/admin/AdminLogsView.vue')
const AdminReportsView = () => import('@/views/admin/AdminReportsView.vue')

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: LandingView,
      meta: { public: true },
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: { guestOnly: true, title: 'Sign in' },
    },
    {
      path: '/verify/:token?',
      name: 'verify-slip',
      component: VerifySlipView,
      meta: { public: true, title: 'Verify Slip' },
    },
    {
      path: '/student',
      name: 'student-dashboard',
      component: StudentDashboardView,
      meta: { requiresAuth: true, roles: ['student'], title: 'Student Portal' },
    },
    {
      path: '/staff',
      name: 'staff-dashboard',
      component: StaffDashboardView,
      meta: { requiresAuth: true, roles: ['staff'], title: 'Staff Portal' },
    },
    {
      path: '/admin',
      component: AdminLayout,
      meta: { requiresAuth: true, roles: ['admin'] },
      children: [
        {
          path: '',
          name: 'admin-dashboard',
          component: AdminOverviewView,
          meta: { title: 'Overview' },
        },
        {
          path: 'clearances',
          name: 'admin-clearances',
          component: AdminClearancesView,
          meta: { title: 'Clearances' },
        },
        {
          path: 'integrations',
          name: 'admin-integrations',
          component: AdminIntegrationsView,
          meta: { title: 'Sync & Imports' },
        },
        {
          path: 'logs',
          name: 'admin-logs',
          component: AdminLogsView,
          meta: { title: 'Logs & Rejects' },
        },
        {
          path: 'reports',
          name: 'admin-reports',
          component: AdminReportsView,
          meta: { title: 'Reports' },
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await auth.initAuth()

  if (to.meta.public) return true

  if (to.meta.guestOnly) {
    if (auth.isAuthenticated && auth.hubRole) return auth.roleHomeRoute()
    return true
  }

  if (to.meta.requiresAuth) {
    if (!auth.isAuthenticated) {
      return { name: 'login', query: { redirect: to.fullPath } }
    }
    if (to.meta.roles && !to.meta.roles.includes(auth.hubRole)) {
      return auth.roleHomeRoute()
    }
  }

  return true
})

const BASE_TITLE = 'e-Clearance'

router.afterEach((to) => {
  const pageTitle = to.meta?.title
  document.title = pageTitle ? `${pageTitle} · ${BASE_TITLE}` : BASE_TITLE
})

export default router
