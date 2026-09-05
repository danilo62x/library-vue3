<template>
  <div class="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
    <header class="mb-8">
      <h1 class="text-2xl font-bold text-heading sm:text-title-sm">{{ t('shelf.title') }}</h1>
      <p class="mt-1 text-sm text-muted">{{ t('shelf.subtitle') }}</p>

      <div v-if="me" class="surface-card mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border p-4">
        <StatusPill kind="profile" :value="me.profile" />
        <p class="text-sm text-body">
          {{
            t('shelf.profileRule', {
              profile: t(`profile.${me.profile}`),
              days: term.days,
              items: term.maxItems,
              renewals: term.maxRenewals,
            })
          }}
        </p>
      </div>
    </header>

    <div class="grid gap-8 lg:grid-cols-[1fr_340px]">
      <div class="min-w-0 space-y-10">
        <!-- ---- Empréstimos ativos ---- -->
        <section>
          <h2 class="mb-4 flex items-center gap-2 text-base font-semibold text-heading">
            <IconBase name="book" :size="18" class-name="text-brand-500" />
            {{ t('shelf.activeLoans') }}
            <span class="text-sm font-normal text-muted">({{ active.length }})</span>
          </h2>

          <EmptyState
            v-if="active.length === 0"
            icon="book"
            :title="t('shelf.activeEmpty')"
            :description="t('shelf.activeEmptyDesc')"
          >
            <template #action>
              <RouterLink
                to="/acervo"
                class="rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-600"
              >
                {{ t('nav.catalog') }}
              </RouterLink>
            </template>
          </EmptyState>

          <div v-else class="space-y-3">
            <template v-for="row in activeRows" :key="row.loan.id">
              <LoanRow :loan="row.loan" :copy="row.copy" :work="row.work" :now="now">
                <template v-if="extraOf(row)" #extra>
                  <p
                    v-if="row.check.reason === 'fila' && !row.check.ok"
                    class="flex items-center gap-1.5 text-xs text-warning-600 dark:text-warning-500"
                  >
                    <IconBase name="alert-circle" :size="13" />
                    {{ t('circulation.renewRefusedQueue', { count: row.check.waiting ?? 0 }, row.check.waiting ?? 0) }}
                  </p>
                  <p v-else-if="row.check.reason === 'limite' && !row.check.ok" class="text-xs text-muted">
                    {{ t('circulation.renewRefusedLimit', { used: row.check.used, max: row.check.max }) }}
                  </p>
                  <p v-else-if="row.loan.renewals > 0" class="text-xs text-muted">
                    {{ t('common.renewalsCount', { count: row.loan.renewals }, row.loan.renewals) }}
                  </p>
                </template>
                <template #actions>
                  <button
                    type="button"
                    :disabled="!row.check.ok"
                    class="flex h-9 items-center gap-1.5 rounded-lg border border-themed px-3 text-sm font-medium text-body transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-gray-800"
                    @click="handleRenew(row.loan.id)"
                  >
                    <IconBase name="undo" :size="15" />
                    {{ t('shelf.renew') }}
                  </button>
                </template>
              </LoanRow>
            </template>
          </div>
        </section>

        <!-- ---- Reservas ---- -->
        <section>
          <h2 class="mb-4 flex items-center gap-2 text-base font-semibold text-heading">
            <IconBase name="bookmark" :size="18" class-name="text-brand-500" />
            {{ t('shelf.myHolds') }}
            <span class="text-sm font-normal text-muted">({{ openHolds.length }})</span>
          </h2>

          <p v-if="openHolds.length === 0" class="surface-card rounded-xl border px-4 py-8 text-center text-sm text-muted">
            {{ t('shelf.holdsEmpty') }}
          </p>

          <div v-else class="space-y-3">
            <div v-for="row in holdRows" :key="row.hold.id" class="surface-card flex items-center gap-4 rounded-xl border p-4">
              <img
                :src="lbImage(row.work.coverSeed, 80, 120)"
                alt=""
                :width="40"
                :height="60"
                loading="lazy"
                class="h-15 w-10 shrink-0 rounded object-cover"
              />
              <div class="min-w-0 flex-1">
                <RouterLink
                  :to="`/obra/${row.work.slug}`"
                  class="truncate text-sm font-semibold text-heading hover:text-brand-600 dark:hover:text-brand-400"
                >
                  {{ row.work.title }}
                </RouterLink>
                <p class="mt-0.5 text-xs text-muted">
                  <template v-if="row.hold.status === 'disponivel' && row.hold.expiresAt">
                    {{ t('shelf.readyUntil', { date: formatDate(row.hold.expiresAt, locale) }) }} ·
                    {{ t('shelf.expiresIn', { count: row.left }, row.left) }}
                  </template>
                  <template v-else>{{ t('shelf.position', { count: row.position }, row.position) }}</template>
                </p>
              </div>
              <StatusPill kind="hold" :value="row.hold.status" size="sm" />
              <button
                type="button"
                class="flex h-9 items-center rounded-lg border border-themed px-3 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
                @click="cancel(row.hold.id)"
              >
                {{ t('shelf.cancelHold') }}
              </button>
            </div>
          </div>
        </section>

        <!-- ---- Histórico ---- -->
        <section>
          <h2 class="mb-4 flex items-center gap-2 text-base font-semibold text-heading">
            <IconBase name="clock" :size="18" class-name="text-brand-500" />
            {{ t('shelf.history') }}
          </h2>

          <p v-if="history.length === 0" class="surface-card rounded-xl border px-4 py-8 text-center text-sm text-muted">
            {{ t('shelf.historyEmpty') }}
          </p>

          <div v-else class="space-y-3">
            <LoanRow
              v-for="row in historyRows"
              :key="row.loan.id"
              :loan="row.loan"
              :copy="row.copy"
              :work="row.work"
              :now="now"
            />
          </div>
        </section>
      </div>

      <!-- ---- Multas ---- -->
      <aside class="space-y-4">
        <div class="surface-card rounded-2xl border p-5">
          <h2 class="flex items-center gap-2 text-base font-semibold text-heading">
            <IconBase name="banknote" :size="18" class-name="text-error-500" />
            {{ t('shelf.openFines') }}
          </h2>

          <div class="mt-3 flex items-baseline justify-between gap-3 rounded-xl bg-gray-50 px-4 py-3 dark:bg-gray-900/50">
            <span class="text-sm text-muted">{{ t('shelf.debt') }}</span>
            <span
              class="text-xl font-bold tabular-nums"
              :class="debt > 0 ? 'text-error-600 dark:text-error-500' : 'text-success-600'"
            >
              {{ formatCurrency(debt, locale) }}
            </span>
          </div>

          <p v-if="myFines.length === 0" class="mt-4 text-center text-sm text-muted">{{ t('shelf.finesEmpty') }}</p>

          <div v-else class="mt-4 space-y-4">
            <div v-for="row in myFines" :key="row.fine.id" class="rounded-xl border border-themed p-4">
              <p class="truncate text-sm font-semibold text-heading">{{ row.work?.title ?? '—' }}</p>
              <p class="mb-3 mt-0.5 text-xs text-muted">
                {{ t('due.dueAt') }} {{ formatDate(row.loan.dueAt, locale) }}
              </p>
              <FineMemo :breakdown="row.breakdown" :growing="row.loan.returnedAt === null" compact />
            </div>
          </div>
        </div>

        <RouterLink
          to="/como-funciona"
          class="surface-card flex items-center gap-3 rounded-2xl border p-4 transition hover:shadow-theme-md"
        >
          <span
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-500 dark:bg-brand-500/15"
          >
            <IconBase name="help" :size="20" />
          </span>
          <div class="min-w-0">
            <p class="text-sm font-semibold text-heading">{{ t('how.title') }}</p>
            <p class="truncate text-xs text-muted">{{ t('how.subtitle') }}</p>
          </div>
        </RouterLink>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useNow } from '@/composables/useNow'
import { useLibraryStore } from '@/stores/library'
import { useUiStore } from '@/stores/ui'
import { VISITOR_READER_ID, lbImage } from '@/data/mock'
import {
  canRenew,
  copyById,
  fineFor,
  holdDaysLeft,
  holdsOfReader,
  loansOfReader,
  positionOf,
  readerDebt,
  readerById,
  workById,
} from '@/data/query'
import type { Copy, Loan, RenewCheck, Work } from '@/data/types'
import { formatCurrency, formatDate } from '@/lib/format'
import IconBase from '@/components/ui/IconBase.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import LoanRow from '@/components/lb/LoanRow.vue'
import StatusPill from '@/components/lb/StatusPill.vue'
import FineMemo from '@/components/lb/FineMemo.vue'

interface ActiveRow {
  loan: Loan
  copy: Copy
  work: Work
  check: RenewCheck
}

const { t, locale } = useI18n()
const now = useNow()
usePageTitle(() => t('shelf.title'))

const store = useLibraryStore()
const ui = useUiStore()

const me = computed(() => readerById(store.readers, VISITOR_READER_ID))
const term = computed(() => (me.value ? store.rules.term[me.value.profile] : store.rules.term.aluno))

const myLoans = computed(() => loansOfReader(store.loans, VISITOR_READER_ID))
const active = computed(() => myLoans.value.filter((l) => l.returnedAt === null))
const history = computed(() => myLoans.value.filter((l) => l.returnedAt !== null).slice(0, 8))

const myHolds = computed(() => holdsOfReader(store.holds, VISITOR_READER_ID))
const openHolds = computed(() => myHolds.value.filter((h) => h.status === 'fila' || h.status === 'disponivel'))

const activeRows = computed<ActiveRow[]>(() =>
  active.value.flatMap((loan) => {
    const copy = copyById(store.copies, loan.copyId)
    const work = copy ? workById(store.works, copy.workId) : undefined
    if (!copy || !work) return []
    const check = canRenew(store.loans, store.holds, store.copies, store.readers, store.rules, loan.id, now.value)
    return [{ loan, copy, work, check }]
  })
)

const historyRows = computed(() =>
  history.value.flatMap((loan) => {
    const copy = copyById(store.copies, loan.copyId)
    const work = copy ? workById(store.works, copy.workId) : undefined
    return copy && work ? [{ loan, copy, work }] : []
  })
)

const holdRows = computed(() =>
  openHolds.value.flatMap((hold) => {
    const work = workById(store.works, hold.workId)
    if (!work) return []
    return [
      {
        hold,
        work,
        position: positionOf(store.holds, hold.workId, VISITOR_READER_ID),
        left: holdDaysLeft(hold, now.value),
      },
    ]
  })
)

const myFines = computed(() =>
  store.fines
    .filter((f) => f.status === 'aberta' && myLoans.value.some((l) => l.id === f.loanId))
    .map((fine) => {
      const loan = myLoans.value.find((l) => l.id === fine.loanId)!
      const copy = copyById(store.copies, loan.copyId)
      return {
        fine,
        loan,
        work: copy ? workById(store.works, copy.workId) : undefined,
        breakdown: fineFor(
          store.loans,
          store.copies,
          store.works,
          store.readers,
          store.rules,
          fine.loanId,
          now.value
        ),
      }
    })
)

const debt = computed(() =>
  readerDebt(
    store.loans,
    store.copies,
    store.works,
    store.readers,
    store.fines,
    store.rules,
    VISITOR_READER_ID,
    now.value
  )
)

/** A linha só ganha a área extra quando há algo a dizer sobre a renovação. */
function extraOf(row: ActiveRow) {
  return (!row.check.ok && (row.check.reason === 'fila' || row.check.reason === 'limite')) || row.loan.renewals > 0
}

function handleRenew(loanId: number) {
  const result = store.renew(loanId, now.value)
  if (result.ok && result.dueAt) {
    ui.notifySuccess(t('shelf.renewed', { date: formatDate(result.dueAt, locale.value) }))
    return
  }
  if (result.reason === 'fila') {
    ui.notifyError(t('circulation.renewRefusedQueue', { count: result.waiting ?? 0 }, result.waiting ?? 0))
  } else if (result.reason === 'limite') {
    ui.notifyError(t('circulation.renewRefusedLimit', { used: result.used, max: result.max }))
  } else {
    ui.notifyError(t('circulation.renewRefusedLate', { days: result.lateDays ?? 0 }))
  }
}

function cancel(holdId: number) {
  store.cancelHold(holdId)
  ui.notifySuccess(t('shelf.cancelDone'))
}
</script>
