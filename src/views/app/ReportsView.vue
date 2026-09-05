<template>
  <div>
    <PageHeader
      :title="t('reports.title')"
      :subtitle="t('reports.subtitle')"
      :crumbs="[{ label: t('appNav.dashboard'), href: '/app' }, { label: t('reports.title') }]"
    />

    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        :label="t('reports.totalLoans')"
        :value="formatNumber(store.loans.length, locale)"
        icon="book-open"
        accent="brand"
      />
      <KpiCard
        :label="t('reports.returnRate')"
        :value="formatPercent(onTimeRate, locale)"
        icon="check-circle"
        accent="success"
      />
      <KpiCard
        :label="t('reports.averageDelay')"
        :value="t('common.daysCount', { count: delay }, delay)"
        icon="clock"
        accent="warning"
        :hint="t('reports.averageDelayDesc')"
      />
      <KpiCard
        :label="t('home.stats.copies')"
        :value="formatNumber(store.copies.length, locale)"
        icon="layers"
        accent="info"
      />
    </div>

    <div class="mt-6 grid gap-6 xl:grid-cols-2">
      <!-- ---- Por mês ---- -->
      <section class="surface-card rounded-2xl border p-5">
        <div class="mb-4">
          <h2 class="text-base font-semibold text-heading">{{ t('reports.byMonth') }}</h2>
          <p class="mt-0.5 text-sm text-muted">{{ t('reports.byMonthDesc') }}</p>
        </div>
        <ApexChart type="bar" :height="280" :series="monthSeries" :options="monthOptions" />
      </section>

      <!-- ---- Por perfil ---- -->
      <section class="surface-card rounded-2xl border p-5">
        <div class="mb-4">
          <h2 class="text-base font-semibold text-heading">{{ t('reports.byProfile') }}</h2>
          <p class="mt-0.5 text-sm text-muted">{{ t('how.termsDesc') }}</p>
        </div>
        <ApexChart type="donut" :height="280" :series="profileSeries" :options="profileOptions" />
      </section>
    </div>

    <!-- ---- Por assunto ---- -->
    <section class="surface-card mt-6 rounded-2xl border p-5">
      <div class="mb-4">
        <h2 class="text-base font-semibold text-heading">{{ t('reports.bySubject') }}</h2>
        <p class="mt-0.5 text-sm text-muted">{{ t('reports.bySubjectDesc') }}</p>
      </div>
      <ApexChart type="bar" :height="320" :series="subjectSeries" :options="subjectOptions" />
    </section>

    <!-- ---- Acervo parado ---- -->
    <section class="surface-card mt-6 rounded-2xl border">
      <div class="border-b border-themed p-5">
        <h2 class="text-base font-semibold text-heading">{{ t('reports.idle') }}</h2>
        <p class="mt-0.5 text-sm text-muted">{{ t('reports.idleDesc') }}</p>
      </div>

      <EmptyState v-if="idleRows.length === 0" icon="check-circle" :title="t('reports.idleEmpty')" />

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[640px] text-sm">
          <thead>
            <tr class="border-b border-themed text-left text-xs uppercase tracking-wide text-muted">
              <th class="px-5 py-3 font-medium">{{ t('common.work') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('common.subject') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('reports.idleColLast') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('reports.idleColDays') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-themed">
            <tr v-for="row in idleRows" :key="row.work.id" class="hover:bg-gray-50 dark:hover:bg-gray-800/50">
              <td class="px-5 py-3">
                <RouterLink
                  :to="`/app/obra/${row.work.id}`"
                  class="block max-w-sm truncate font-medium text-heading hover:text-brand-600 dark:hover:text-brand-400"
                >
                  {{ row.work.title }}
                </RouterLink>
                <span class="block max-w-sm truncate text-xs text-muted">{{ row.work.authors.join(', ') }}</span>
              </td>
              <td class="px-5 py-3">
                <span
                  v-if="row.subject"
                  class="rounded-full px-2 py-0.5 text-[11px] font-medium"
                  :style="{ backgroundColor: `${row.subject.color}1f`, color: row.subject.color }"
                >
                  {{ row.subject.name }}
                </span>
              </td>
              <td class="px-5 py-3 text-body">
                {{ row.lastLoanAt ? formatDate(row.lastLoanAt, locale) : t('common.never') }}
              </td>
              <td class="px-5 py-3 font-medium text-warning-700 tabular-nums dark:text-warning-500">
                {{ t('common.daysCount', { count: row.idleDays }, row.idleDays) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useNow } from '@/composables/useNow'
import { useLibraryStore } from '@/stores/library'
import type { ReaderProfile } from '@/data/types'
import {
  averageDelay,
  circulationByMonth,
  circulationByProfile,
  circulationBySubject,
  idleWorks,
  lateDaysOf,
} from '@/data/query'
import { formatDate, formatNumber, formatPercent } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader.vue'
import ApexChart from '@/components/ui/ApexChart.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import KpiCard from '@/components/lb/KpiCard.vue'

const PROFILES: ReaderProfile[] = ['aluno', 'professor', 'comunidade']

const { t, locale } = useI18n()
const now = useNow()
usePageTitle(() => t('reports.title'))

const store = useLibraryStore()

const byMonth = computed(() => circulationByMonth(store.loans, 12, now.value))
const bySubject = computed(() =>
  circulationBySubject(store.loans, store.copies, store.works, store.subjects)
)
const byProfile = computed(() => circulationByProfile(store.loans, store.readers))
const delay = computed(() => averageDelay(store.loans, now.value))

const idleRows = computed(() =>
  idleWorks(store.works, store.loans, store.copies, 90, now.value, 10).map((row) => ({
    ...row,
    subject: store.subjects.find((s) => s.id === row.work.subjectIds[0]),
  }))
)

const returned = computed(() => store.loans.filter((l) => l.returnedAt !== null))
const onTimeRate = computed(() => {
  const list = returned.value
  if (!list.length) return 0
  return list.filter((l) => lateDaysOf(l, now.value) === 0).length / list.length
})

const monthLabels = computed(() =>
  byMonth.value.map((point) =>
    new Intl.DateTimeFormat(
      locale.value === 'pt-BR' ? 'pt-BR' : locale.value === 'es' ? 'es-ES' : 'en-US',
      { month: 'short' }
    ).format(new Date(point.label))
  )
)

const monthSeries = computed(() => [
  { name: t('dashboard.loansSeries'), data: byMonth.value.map((p) => p.loans) },
])
const monthOptions = computed(() => ({
  xaxis: { categories: monthLabels.value },
  colors: ['#7a5af8'],
  plotOptions: { bar: { borderRadius: 4, columnWidth: '55%' } },
}))

const profileSeries = computed(() => PROFILES.map((p) => byProfile.value[p]))
const profileOptions = computed(() => ({
  labels: PROFILES.map((p) => t(`profile.${p}`)),
  colors: ['#7a5af8', '#0ba5ec', '#98a2b3'],
  legend: { position: 'bottom' as const },
}))

const subjectSeries = computed(() => [
  { name: t('dashboard.loansSeries'), data: bySubject.value.map((row) => row.count) },
])
const subjectOptions = computed(() => ({
  xaxis: { categories: bySubject.value.map((row) => row.subject.name) },
  colors: bySubject.value.map((row) => row.subject.color),
  plotOptions: { bar: { horizontal: true, borderRadius: 4, distributed: true } },
  legend: { show: false },
}))
</script>
