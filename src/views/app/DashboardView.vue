<template>
  <div>
    <PageHeader :title="t('dashboard.title')" :subtitle="t('dashboard.subtitle')">
      <template #action>
        <RouterLink
          to="/app/circulacao"
          class="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          <IconBase name="barcode" :size="17" />
          {{ t('dashboard.goCirculation') }}
        </RouterLink>
      </template>
    </PageHeader>

    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        :label="t('dashboard.loansToday')"
        :value="formatNumber(kpis.loansToday, locale)"
        icon="book-open"
        accent="brand"
      >
        <template #footer>{{ t('dashboard.activeLoans') }}: {{ formatNumber(kpis.activeLoans, locale) }}</template>
      </KpiCard>
      <KpiCard
        :label="t('dashboard.returnsToday')"
        :value="formatNumber(kpis.returnsToday, locale)"
        icon="undo"
        accent="success"
      >
        <template #footer>{{ t('dashboard.readyHolds') }}: {{ formatNumber(kpis.readyHolds, locale) }}</template>
      </KpiCard>
      <KpiCard
        :label="t('dashboard.overdue')"
        :value="formatNumber(kpis.overdue, locale)"
        icon="alert-circle"
        accent="error"
      >
        <template #footer>{{ t('dashboard.usage') }}: {{ formatPercent(usage, locale) }}</template>
      </KpiCard>
      <KpiCard
        :label="t('dashboard.openFines')"
        :value="formatCurrency(kpis.openFines, locale)"
        icon="banknote"
        accent="warning"
      >
        <template #footer>{{ t('fines.memoDesc') }}</template>
      </KpiCard>
    </div>

    <div class="mt-6 grid gap-6 xl:grid-cols-3">
      <!-- ---- Circulação por dia ---- -->
      <section class="surface-card rounded-2xl border p-5 xl:col-span-2">
        <div class="mb-4">
          <h2 class="text-base font-semibold text-heading">{{ t('dashboard.circulation') }}</h2>
          <p class="mt-0.5 text-sm text-muted">{{ t('dashboard.circulationDesc') }}</p>
        </div>
        <ApexChart type="area" :series="chartSeries" :options="chartOptions" :height="300" />
      </section>

      <!-- ---- Mais emprestadas ---- -->
      <section class="surface-card rounded-2xl border p-5">
        <h2 class="mb-4 text-base font-semibold text-heading">{{ t('dashboard.topWorks') }}</h2>
        <ul class="space-y-3">
          <li v-for="(row, i) in top" :key="row.work.id" class="flex items-center gap-3">
            <span
              class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-xs font-bold text-brand-700 dark:bg-brand-500/15 dark:text-brand-400"
            >
              {{ i + 1 }}
            </span>
            <div class="min-w-0 flex-1">
              <RouterLink
                :to="`/app/obra/${row.work.id}`"
                class="block truncate text-sm font-medium text-heading hover:text-brand-600 dark:hover:text-brand-400"
              >
                {{ row.work.title }}
              </RouterLink>
              <p class="truncate text-xs text-muted">{{ row.work.authors.join(', ') }}</p>
            </div>
            <span class="shrink-0 text-sm font-semibold text-heading tabular-nums">
              {{ formatNumber(row.count, locale) }}
            </span>
          </li>
        </ul>
      </section>
    </div>

    <!-- ---- Atrasos críticos ---- -->
    <section class="surface-card mt-6 rounded-2xl border">
      <div class="flex flex-wrap items-end justify-between gap-3 border-b border-themed p-5">
        <div>
          <h2 class="text-base font-semibold text-heading">{{ t('dashboard.criticalOverdue') }}</h2>
          <p class="mt-0.5 text-sm text-muted">{{ t('dashboard.criticalDesc') }}</p>
        </div>
        <RouterLink
          to="/app/multas"
          class="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400"
        >
          {{ t('appNav.fines') }}
          <IconBase name="arrow-right" :size="16" />
        </RouterLink>
      </div>

      <EmptyState v-if="criticalRows.length === 0" icon="check-circle" :title="t('dashboard.noOverdue')" />

      <ul v-else class="divide-y divide-themed">
        <li v-for="row in criticalRows" :key="row.loan.id" class="flex flex-wrap items-center gap-3 p-4 sm:px-5">
          <Avatar :src="row.reader.avatar" :name="row.reader.name" size="sm" />
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-medium text-heading">{{ row.work.title }}</p>
            <p class="truncate text-xs text-muted">
              {{ row.reader.name }} · <span class="font-mono">{{ row.copy.tombo }}</span> · {{ t('due.dueAt') }}
              {{ formatDate(row.loan.dueAt, locale) }}
            </p>
          </div>
          <span class="text-sm font-semibold text-error-600 tabular-nums dark:text-error-500">
            {{ t('due.late', { count: row.lateDays }, row.lateDays) }}
          </span>
          <DueBadge :loan="row.loan" :now="now" size="sm" />
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useNow } from '@/composables/useNow'
import { useLibraryStore } from '@/stores/library'
import {
  circulationByDay,
  collectionUsage,
  copyById,
  dashboardKpis,
  lateDaysOf,
  mostBorrowed,
  overdueLoans,
  readerById,
  workById,
} from '@/data/query'
import { formatCurrency, formatDate, formatDayMonth, formatNumber, formatPercent } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader.vue'
import ApexChart from '@/components/ui/ApexChart.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import IconBase from '@/components/ui/IconBase.vue'
import Avatar from '@/components/ui/Avatar.vue'
import KpiCard from '@/components/lb/KpiCard.vue'
import DueBadge from '@/components/lb/DueBadge.vue'

const { t, locale } = useI18n()
// O "agora" da página inteira: um valor só, passado para todas as derivações.
const now = useNow()
usePageTitle(() => t('dashboard.title'))

const store = useLibraryStore()

const kpis = computed(() =>
  dashboardKpis(
    store.loans,
    store.copies,
    store.works,
    store.readers,
    store.fines,
    store.holds,
    store.rules,
    now.value
  )
)

const series = computed(() => circulationByDay(store.loans, 14, now.value))
const top = computed(() => mostBorrowed(store.works, store.loans, store.copies, 5))
const usage = computed(() => collectionUsage(store.copies, store.loans))

const criticalRows = computed(() =>
  overdueLoans(store.loans, now.value)
    .slice(0, 6)
    .flatMap((loan) => {
      const copy = copyById(store.copies, loan.copyId)
      const work = copy ? workById(store.works, copy.workId) : undefined
      const reader = readerById(store.readers, loan.readerId)
      if (!copy || !work || !reader) return []
      return [{ loan, copy, work, reader, lateDays: lateDaysOf(loan, now.value) }]
    })
)

const chartOptions = computed(() => ({
  chart: { stacked: false },
  xaxis: {
    categories: series.value.map((p) => formatDayMonth(p.date, locale.value)),
    axisBorder: { show: false },
  },
  yaxis: { labels: { formatter: (v: number) => String(Math.round(v)) } },
  colors: ['#7a5af8', '#12b76a'],
  stroke: { curve: 'smooth' as const, width: 2 },
  fill: { type: 'gradient', gradient: { opacityFrom: 0.3, opacityTo: 0 } },
  legend: { position: 'top' as const, horizontalAlign: 'right' as const },
}))

const chartSeries = computed(() => [
  { name: t('dashboard.loansSeries'), data: series.value.map((p) => p.loans) },
  { name: t('dashboard.returnsSeries'), data: series.value.map((p) => p.returns) },
])
</script>
