import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const LandingView = () => import('@/views/LandingView.vue')
const LoginView = () => import('@/views/LoginView.vue')
const StudentDashboardView = () => import('@/views/StudentDashboardView.vue')
const StaffDashboardView = () => import('@/views/StaffDashboardView.vue')
const AdminDashboardView = () => import('@/views/AdminDashboardView.vue')
const VerifySlipView = () => import('@/views/VerifySlipView.vue')

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'landing',
      component: LandingView,
      meta: { public: true },
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: { guestOnly: true },
    },
    {
      path: '/verify/:token?',
      name: 'verify-slip',
      component: VerifySlipView,
      meta: { public: true },
    },
    {
      path: '/student',
      name: 'student-dashboard',
      component: StudentDashboardView,
      meta: { requiresAuth: true, roles: ['student'] },
    },
    {
      path: '/staff',
      name: 'staff-dashboard',
      component: StaffDashboardView,
      meta: { requiresAuth: true, roles: ['staff'] },
    },
    {
      path: '/admin',
      name: 'admin-dashboard',
      component: AdminDashboardView,
      meta: { requiresAuth: true, roles: ['admin'] },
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

export default router
