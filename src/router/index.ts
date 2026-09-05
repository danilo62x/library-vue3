import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // Site público
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/public/HomeView.vue'),
      meta: { layout: 'public' },
    },
    {
      path: '/acervo',
      name: 'catalog',
      component: () => import('@/views/public/CatalogView.vue'),
      meta: { layout: 'public' },
    },
    {
      path: '/obra/:slug',
      name: 'work',
      component: () => import('@/views/public/WorkView.vue'),
      meta: { layout: 'public' },
    },
    {
      path: '/minha-estante',
      name: 'my-shelf',
      component: () => import('@/views/public/MyShelfView.vue'),
      meta: { layout: 'public' },
    },
    {
      path: '/como-funciona',
      name: 'how-it-works',
      component: () => import('@/views/public/HowItWorksView.vue'),
      meta: { layout: 'public' },
    },

    // Autenticação (layout em branco)
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/public/LoginView.vue'),
      meta: { layout: 'blank' },
    },
    {
      path: '/registro',
      name: 'register',
      component: () => import('@/views/public/RegisterView.vue'),
      meta: { layout: 'blank' },
    },

    // Área do bibliotecário (guardada, layout com sidebar)
    {
      path: '/app',
      name: 'dashboard',
      component: () => import('@/views/app/DashboardView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/circulacao',
      name: 'circulation',
      component: () => import('@/views/app/CirculationView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/acervo',
      name: 'collection',
      component: () => import('@/views/app/CollectionView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/obra/:id',
      name: 'work-admin',
      component: () => import('@/views/app/WorkAdminView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/leitores',
      name: 'readers',
      component: () => import('@/views/app/ReadersView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/reservas',
      name: 'holds',
      component: () => import('@/views/app/HoldsView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/multas',
      name: 'fines',
      component: () => import('@/views/app/FinesView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/relatorios',
      name: 'reports',
      component: () => import('@/views/app/ReportsView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/configuracoes',
      name: 'settings',
      component: () => import('@/views/app/SettingsView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },

    // 404 (layout em branco)
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/app/NotFoundView.vue'),
      meta: { layout: 'blank' },
    },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

// Equivalente ao RequireAuth do React: manda para /login?redirect=…
router.beforeEach((to, _from, next) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    next({ name: 'login', query: { redirect: to.path } })
  } else {
    next()
  }
})

export default router
