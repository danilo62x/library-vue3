<template>
  <aside
    :style="{ width: ui.sidebarCollapsed ? '90px' : '280px' }"
    class="surface-sidebar fixed left-0 top-0 z-50 flex h-screen flex-col overflow-y-hidden border-r px-4 transition-[transform,width] duration-300 lg:static lg:translate-x-0"
    :class="ui.sidebarMobileOpen ? 'translate-x-0' : '-translate-x-full'"
  >
    <div class="flex items-center pb-6 pt-7" :class="ui.sidebarCollapsed ? 'justify-center' : 'justify-between'">
      <RouterLink to="/app" class="flex items-center gap-2.5">
        <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-white shadow-theme-sm">
          <IconBase name="library" :size="18" />
        </span>
        <span v-if="!ui.sidebarCollapsed" data-brand-text class="text-lg font-semibold">{{ t('brand') }}</span>
      </RouterLink>
      <button
        v-if="!ui.sidebarCollapsed"
        type="button"
        class="is-sidebar-inactive hidden h-8 w-8 items-center justify-center rounded-lg border border-themed lg:flex"
        :title="t('appNav.collapse')"
        @click="ui.toggleSidebar()"
      >
        <IconBase name="chevron-right" :size="14" class-name="rotate-180" />
      </button>
    </div>

    <div class="no-scrollbar flex flex-col gap-5 overflow-y-auto pb-4">
      <nav v-for="section in SECTIONS" :key="section.titleKey">
        <h3 v-if="!ui.sidebarCollapsed" class="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider">
          {{ t(section.titleKey) }}
        </h3>
        <ul class="flex flex-col gap-1">
          <li v-for="item in section.items" :key="item.to">
            <RouterLink
              :to="item.to"
              :class="navLinkClass(isActive(item))"
              :title="ui.sidebarCollapsed ? t(item.labelKey) : undefined"
              @click="ui.toggleSidebarMobile(false)"
            >
              <IconBase :name="item.icon" :size="20" />
              <span v-if="!ui.sidebarCollapsed" class="min-w-0 flex-1 truncate">{{ t(item.labelKey) }}</span>
              <span
                v-if="!ui.sidebarCollapsed && item.to === '/app/multas' && overdue > 0"
                class="rounded-full bg-error-500 px-2 py-0.5 text-[11px] font-semibold text-white"
              >
                {{ overdue }}
              </span>
              <span
                v-if="!ui.sidebarCollapsed && item.to === '/app/reservas' && ready > 0"
                class="rounded-full bg-success-500 px-2 py-0.5 text-[11px] font-semibold text-white"
              >
                {{ ready }}
              </span>
            </RouterLink>
          </li>
        </ul>
      </nav>
    </div>

    <div class="mt-auto space-y-3 border-t border-themed py-4">
      <div v-if="!ui.sidebarCollapsed" class="rounded-xl bg-brand-50 p-4 dark:bg-brand-500/10">
        <p class="text-xs font-medium text-muted">{{ t('appNav.readyTitle') }}</p>
        <p class="mt-0.5 text-sm font-semibold text-heading">{{ t('appNav.readyDesc', { count: ready }, ready) }}</p>
        <RouterLink
          to="/app/reservas"
          class="mt-3 flex h-9 w-full items-center justify-center rounded-lg bg-brand-500 text-xs font-medium text-white transition hover:bg-brand-600"
        >
          {{ t('appNav.openCirculation') }}
        </RouterLink>
      </div>
      <button
        type="button"
        :class="navLinkClass(false)"
        :title="ui.sidebarCollapsed ? t('appNav.logout') : undefined"
        @click="onLogout"
      >
        <IconBase name="logout" :size="20" />
        <span v-if="!ui.sidebarCollapsed">{{ t('appNav.logout') }}</span>
      </button>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useUiStore } from '@/stores/ui'
import { useAuthStore } from '@/stores/auth'
import { useLibraryStore } from '@/stores/library'
import { useNow } from '@/composables/useNow'
import { overdueLoans } from '@/data/query'
import IconBase from '@/components/ui/IconBase.vue'

interface NavItem {
  to: string
  labelKey: string
  icon: string
  end?: boolean
}

const SECTIONS: { titleKey: string; items: NavItem[] }[] = [
  {
    titleKey: 'appNav.counterSection',
    items: [
      { to: '/app', labelKey: 'appNav.dashboard', icon: 'dashboard', end: true },
      { to: '/app/circulacao', labelKey: 'appNav.circulation', icon: 'barcode' },
      { to: '/app/reservas', labelKey: 'appNav.holds', icon: 'bookmark' },
      { to: '/app/multas', labelKey: 'appNav.fines', icon: 'banknote' },
    ],
  },
  {
    titleKey: 'appNav.collectionSection',
    items: [
      { to: '/app/acervo', labelKey: 'appNav.collection', icon: 'book' },
      { to: '/app/leitores', labelKey: 'appNav.readers', icon: 'users' },
      { to: '/app/relatorios', labelKey: 'appNav.reports', icon: 'bar-chart' },
    ],
  },
  {
    titleKey: 'appNav.accountSection',
    items: [{ to: '/app/configuracoes', labelKey: 'appNav.settings', icon: 'settings' }],
  },
]

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const ui = useUiStore()
const auth = useAuthStore()
const store = useLibraryStore()
const now = useNow()

const overdue = computed(() => overdueLoans(store.loans, now.value).length)
const ready = computed(() => store.holds.filter((h) => h.status === 'disponivel').length)

function isActive(item: NavItem) {
  return item.end ? route.path === item.to : route.path.startsWith(item.to)
}

function navLinkClass(active: boolean) {
  return [
    'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
    ui.sidebarCollapsed ? 'justify-center' : '',
    active ? 'is-sidebar-active' : 'is-sidebar-inactive',
  ]
}

function onLogout() {
  auth.logout()
  router.push('/login')
}
</script>
