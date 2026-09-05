<template>
  <div>
    <PageHeader
      :title="t('circulation.title')"
      :subtitle="t('circulation.subtitle')"
      :crumbs="[{ label: t('appNav.dashboard'), href: '/app' }, { label: t('circulation.title') }]"
    />

    <div class="surface-card rounded-2xl border p-5">
      <Tabs :tabs="tabs" :model-value="tab" @update:model-value="onTab">
        <template #default="{ index }">
          <!-- ---- Emprestar ---- -->
          <div v-if="index === 0" class="grid gap-6 lg:grid-cols-2">
            <div class="space-y-5">
              <div>
                <p class="mb-2 text-sm font-semibold text-heading">{{ t('circulation.pickReader') }}</p>
                <ReaderPicker
                  :readers="store.readers"
                  :loans="store.loans"
                  :rules="store.rules"
                  :model-value="reader"
                  @update:model-value="onReader"
                />
              </div>

              <div>
                <p class="mb-2 text-sm font-semibold text-heading">{{ t('circulation.pickCopy') }}</p>
                <CirculationScanner :copies="store.copies" :suggest-from="freeCopies" @read="onLendCopy" />
              </div>

              <div v-if="lendCopy">
                <p class="mb-2 text-xs uppercase tracking-wide text-muted">{{ t('circulation.selectedCopy') }}</p>
                <CopyRow :copy="lendCopy" :loans="store.loans" :readers="store.readers" />
                <p class="mt-2 text-sm text-muted">{{ workOf(lendCopy.workId)?.title }}</p>
              </div>

              <button
                type="button"
                :disabled="!reader || !lendCopy"
                class="focus-ring flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
                @click="confirmLend"
              >
                <IconBase name="check" :size="17" />
                {{ t('circulation.confirmLend') }}
              </button>
            </div>

            <div class="space-y-4">
              <!-- A regra de prazo aparece ANTES de confirmar: o balcão vê qual perfil
                   mandou no vencimento, não só a data resultante. -->
              <div v-if="reader && preview" class="surface-card rounded-xl border p-5">
                <p class="flex items-center gap-2 text-sm font-semibold text-heading">
                  <IconBase name="calendar" :size="16" class-name="text-brand-500" />
                  {{ t('circulation.ruleApplied') }}
                </p>
                <p class="mt-2 text-sm text-body">
                  {{
                    t('circulation.ruleAppliedDesc', {
                      profile: t(`profile.${reader.profile}`),
                      days: preview.days,
                      date: formatDate(preview.dueAt, locale),
                    })
                  }}
                </p>
                <p
                  v-if="preview.skippedSunday"
                  class="mt-2 flex items-start gap-2 rounded-lg bg-warning-50 px-3 py-2 text-xs text-warning-700 dark:bg-warning-500/10 dark:text-warning-500"
                >
                  <IconBase name="info" :size="14" class-name="mt-0.5" />
                  {{ t('circulation.ruleSunday') }}
                </p>
                <div class="mt-4 flex flex-wrap items-center gap-3 border-t border-themed pt-3 text-sm">
                  <StatusPill kind="profile" :value="reader.profile" size="sm" />
                  <span class="text-muted">
                    {{ t('circulation.inHand', { items: inHand, max: preview.maxItems }) }}
                  </span>
                </div>
              </div>

              <Notice
                v-if="lendResult"
                :tone="lendResult.ok ? 'success' : 'error'"
                :icon="lendResult.ok ? 'check-circle' : 'alert-circle'"
                :title="lendResult.message"
              >
                <p v-if="lendResult.ok && lendResult.sunday">{{ t('circulation.ruleSunday') }}</p>
              </Notice>
            </div>
          </div>

          <!-- ---- Devolver ---- -->
          <div v-else-if="index === 1" class="grid gap-6 lg:grid-cols-2">
            <div class="space-y-5">
              <div>
                <p class="mb-1 text-sm font-semibold text-heading">{{ t('circulation.returnTitle') }}</p>
                <p class="mb-3 text-sm text-muted">{{ t('circulation.returnDesc') }}</p>
                <CirculationScanner :copies="store.copies" :suggest-from="outCopies" @read="pickReturn" />
              </div>

              <Notice v-if="returnError" tone="error" icon="alert-circle" :title="returnError" />

              <div v-if="returnLoan && returnPreview" class="surface-card rounded-xl border p-5">
                <p class="text-sm font-semibold text-heading">{{ returnWork?.title }}</p>
                <p class="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                  <span class="font-mono">{{ returnLoan.copy.tombo }}</span>
                  <span>·</span>
                  <span>{{ returnHolder?.name }}</span>
                </p>
                <div class="mt-3 flex flex-wrap items-center gap-3">
                  <DueBadge :loan="returnLoan.loan" :now="now" size="sm" />
                  <span class="text-xs text-muted">
                    {{ t('due.dueAt') }} {{ formatDate(returnLoan.loan.dueAt, locale) }}
                  </span>
                </div>

                <div v-if="returnPreview.lateDays > 0" class="mt-4">
                  <FineMemo :breakdown="returnPreview" growing compact />
                </div>

                <button
                  type="button"
                  class="focus-ring mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600"
                  @click="confirmReturn"
                >
                  <IconBase name="undo" :size="17" />
                  {{ t('circulation.returnConfirm') }}
                </button>
              </div>
            </div>

            <div class="space-y-4">
              <template v-if="returnDone">
                <Notice tone="success" icon="check-circle" :title="t('circulation.returnDone')">
                  <p>{{ returnDone.title }}</p>
                </Notice>

                <div v-if="returnDone.fine.lateDays > 0">
                  <FineMemo :breakdown="returnDone.fine" />
                  <p class="mt-2 text-sm text-error-600 dark:text-error-500">
                    {{ t('circulation.returnFine', { amount: formatCurrency(returnDone.fine.amount, locale) }) }}
                  </p>
                </div>
                <Notice v-else tone="info" icon="check" :title="t('circulation.returnNoFine')" />

                <!-- A devolução move a fila: quem estava esperando é chamado, quem
                     perdeu o prazo cede a vez. -->
                <Notice
                  v-if="returnDone.promotedName"
                  tone="success"
                  icon="bookmark"
                  :title="t('circulation.returnPromoted', { name: returnDone.promotedName })"
                />
                <Notice
                  v-if="returnDone.expired > 0"
                  tone="warning"
                  icon="clock"
                  :title="t('circulation.returnExpired', { count: returnDone.expired }, returnDone.expired)"
                />
              </template>
            </div>
          </div>

          <!-- ---- Renovar ---- -->
          <div v-else class="grid gap-6 lg:grid-cols-2">
            <div>
              <p class="mb-1 text-sm font-semibold text-heading">{{ t('circulation.renewTitle') }}</p>
              <p class="mb-3 text-sm text-muted">{{ t('circulation.renewDesc') }}</p>

              <EmptyState v-if="openRows.length === 0" icon="book" :title="t('circulation.noActiveLoans')" />

              <ul v-else class="max-h-125 divide-y divide-themed overflow-y-auto rounded-xl border border-themed">
                <li v-for="row in openRows" :key="row.loan.id">
                  <button
                    type="button"
                    class="flex w-full items-center gap-3 px-4 py-3 text-left transition"
                    :class="
                      renewLoanId === row.loan.id
                        ? 'bg-brand-25 dark:bg-brand-500/10'
                        : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                    "
                    @click="pickRenew(row.loan.id)"
                  >
                    <Avatar :src="row.holder.avatar" :name="row.holder.name" size="sm" />
                    <div class="min-w-0 flex-1">
                      <p class="truncate text-sm font-medium text-heading">{{ row.work.title }}</p>
                      <p class="truncate text-xs text-muted">
                        {{ row.holder.name }} · <span class="font-mono">{{ row.copy.tombo }}</span>
                      </p>
                    </div>
                    <span
                      v-if="row.waiting > 0"
                      class="shrink-0 rounded-full bg-warning-50 px-2 py-0.5 text-[11px] font-medium text-warning-700 dark:bg-warning-500/15 dark:text-warning-500"
                    >
                      {{ t('work.waiting', { count: row.waiting }, row.waiting) }}
                    </span>
                    <DueBadge :loan="row.loan" :now="now" size="sm" />
                  </button>
                </li>
              </ul>
            </div>

            <div class="space-y-4">
              <div v-if="renewCheck && renewTarget" class="surface-card rounded-xl border p-5">
                <p class="text-sm font-semibold text-heading">{{ renewTarget.work.title }}</p>
                <p class="mt-0.5 text-xs text-muted">
                  {{ t('circulation.loanOf', { name: renewTarget.holder.name }) }}
                </p>

                <div class="mt-4">
                  <Notice
                    v-if="renewCheck.ok"
                    tone="success"
                    icon="check-circle"
                    :title="t('circulation.renewAllowed', { used: renewCheck.used, max: renewCheck.max })"
                  >
                    <p>{{ t('due.dueAt') }}: {{ formatDate(renewCheck.nextDueAt!, locale) }}</p>
                  </Notice>
                  <Notice v-else tone="error" icon="alert-circle" :title="t('circulation.renewRefused')">
                    <p>
                      <template v-if="renewCheck.reason === 'fila'">
                        {{
                          t(
                            'circulation.renewRefusedQueue',
                            { count: renewCheck.waiting ?? 0 },
                            renewCheck.waiting ?? 0
                          )
                        }}
                      </template>
                      <template v-else-if="renewCheck.reason === 'limite'">
                        {{ t('circulation.renewRefusedLimit', { used: renewCheck.used, max: renewCheck.max }) }}
                      </template>
                      <template v-else>
                        {{ t('circulation.renewRefusedLate', { days: renewCheck.lateDays ?? 0 }) }}
                      </template>
                    </p>
                  </Notice>
                </div>

                <button
                  type="button"
                  :disabled="!renewCheck.ok"
                  class="focus-ring mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
                  @click="confirmRenew"
                >
                  <IconBase name="undo" :size="17" />
                  {{ t('circulation.renewConfirm') }}
                </button>
              </div>

              <Notice
                v-if="renewResult"
                :tone="renewResult.ok ? 'success' : 'error'"
                :icon="renewResult.ok ? 'check-circle' : 'alert-circle'"
                :title="renewResult.message"
              />
            </div>
          </div>
        </template>
      </Tabs>
    </div>

    <!-- A contagem sai da mesma derivação que a ficha pública usa. -->
    <p class="mt-4 text-xs text-muted">
      {{ t('common.availableCount', { count: freeCopies.length }, freeCopies.length) }} ·
      {{ t('availability.derived') }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useNow } from '@/composables/useNow'
import { useLibraryStore } from '@/stores/library'
import { useUiStore } from '@/stores/ui'
import type { Copy, FineBreakdown, Loan, Reader } from '@/data/types'
import {
  activeLoanOfCopy,
  activeLoans,
  activeLoansOfReader,
  canRenew,
  copyById,
  dueDateFor,
  fineFor,
  readerById,
  waitingCount,
  workById,
} from '@/data/query'
import { formatCurrency, formatDate } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader.vue'
import Tabs from '@/components/ui/Tabs.vue'
import Notice from '@/components/ui/Notice.vue'
import IconBase from '@/components/ui/IconBase.vue'
import Avatar from '@/components/ui/Avatar.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import CirculationScanner from '@/components/lb/CirculationScanner.vue'
import ReaderPicker from '@/components/lb/ReaderPicker.vue'
import StatusPill from '@/components/lb/StatusPill.vue'
import DueBadge from '@/components/lb/DueBadge.vue'
import FineMemo from '@/components/lb/FineMemo.vue'
import CopyRow from '@/components/lb/CopyRow.vue'

const { t, locale } = useI18n()
// Um "agora" por render, compartilhado por prazo, multa e fila.
const now = useNow()
usePageTitle(() => t('circulation.title'))

const store = useLibraryStore()
const ui = useUiStore()

const tab = ref(0)

const tabs = computed(() => [
  { label: t('circulation.tabLend'), icon: 'book-open' },
  { label: t('circulation.tabReturn'), icon: 'undo' },
  { label: t('circulation.tabRenew'), icon: 'refresh-cw' },
])

function onTab(index: number) {
  tab.value = index
  lendResult.value = null
  returnError.value = ''
  renewResult.value = null
}

function workOf(workId: number) {
  return workById(store.works, workId)
}

// ---- Emprestar --------------------------------------------------------
const reader = ref<Reader | null>(null)
const lendCopy = ref<Copy | null>(null)
const lendResult = ref<{ ok: boolean; message: string; sunday?: boolean } | null>(null)

const freeCopies = computed(() => {
  const busy = new Set(activeLoans(store.loans).map((l) => l.copyId))
  return store.copies.filter((c) => c.state === 'acervo' && !busy.has(c.id))
})

// Prévia da regra de prazo, antes de confirmar: é o que a tela mostra.
const preview = computed(() =>
  reader.value ? dueDateFor(reader.value.profile, now.value, store.rules) : null
)
const inHand = computed(() =>
  reader.value ? activeLoansOfReader(store.loans, reader.value.id).length : 0
)

function onReader(value: Reader | null) {
  reader.value = value
  lendResult.value = null
}

function onLendCopy(copy: Copy) {
  lendCopy.value = copy
  lendResult.value = null
}

function confirmLend() {
  if (!reader.value || !lendCopy.value) return
  const result = store.lend(lendCopy.value.id, reader.value.id, now.value, 'Balcão')

  if (!result.ok) {
    const message =
      result.reason === 'limite-itens'
        ? t('circulation.lendRefusedLimit', { inHand: result.inHand, max: result.maxItems })
        : result.reason === 'suspenso'
          ? t('circulation.lendRefusedSuspended')
          : result.reason === 'exemplar-ocupado'
            ? t('circulation.lendRefusedBusy')
            : result.reason === 'reservado'
              ? t('circulation.lendRefusedHold', { name: result.holderName })
              : t('circulation.lendRefusedNoCopy')
    lendResult.value = { ok: false, message }
    ui.notifyError(message)
    return
  }

  const message = t('circulation.lendDone', { date: formatDate(result.applied!.dueAt, locale.value) })
  lendResult.value = { ok: true, message, sunday: result.applied!.skippedSunday }
  ui.notifySuccess(message)
  lendCopy.value = null
}

// ---- Devolver ---------------------------------------------------------
const returnLoan = ref<{ loan: Loan; copy: Copy } | null>(null)
const returnError = ref('')
const returnDone = ref<{
  fine: FineBreakdown
  promotedName: string | null
  expired: number
  title: string
} | null>(null)

const outCopies = computed(() => {
  const busy = new Set(activeLoans(store.loans).map((l) => l.copyId))
  return store.copies.filter((c) => busy.has(c.id))
})

const returnWork = computed(() => (returnLoan.value ? workById(store.works, returnLoan.value.copy.workId) : undefined))
const returnHolder = computed(() =>
  returnLoan.value ? readerById(store.readers, returnLoan.value.loan.readerId) : undefined
)
const returnPreview = computed(() =>
  returnLoan.value
    ? fineFor(
        store.loans,
        store.copies,
        store.works,
        store.readers,
        store.rules,
        returnLoan.value.loan.id,
        now.value
      )
    : null
)

function pickReturn(copy: Copy) {
  returnDone.value = null
  const loan = activeLoanOfCopy(store.loans, copy.id)
  if (!loan) {
    returnError.value = t('circulation.returnNoLoan', { tombo: copy.tombo })
    returnLoan.value = null
    return
  }
  returnError.value = ''
  returnLoan.value = { loan, copy }
}

function confirmReturn() {
  if (!returnLoan.value) return
  const target = returnLoan.value
  const result = store.returnCopy(target.loan.id, now.value)
  if (!result.ok || !result.fine) return

  const work = workById(store.works, target.copy.workId)
  const promoted = result.promoted ? readerById(store.readers, result.promoted.readerId) : null

  returnDone.value = {
    fine: result.fine,
    promotedName: promoted?.name ?? null,
    expired: result.expired?.length ?? 0,
    title: work?.title ?? '',
  }
  returnLoan.value = null
  ui.notifySuccess(t('circulation.returnDone'))
}

// ---- Renovar ----------------------------------------------------------
const renewLoanId = ref<number | null>(null)
const renewResult = ref<{ ok: boolean; message: string } | null>(null)

const openRows = computed(() =>
  activeLoans(store.loans)
    .slice()
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
    .slice(0, 40)
    .flatMap((loan) => {
      const copy = copyById(store.copies, loan.copyId)
      const work = copy ? workById(store.works, copy.workId) : undefined
      const holder = readerById(store.readers, loan.readerId)
      if (!copy || !work || !holder) return []
      return [{ loan, copy, work, holder, waiting: waitingCount(store.holds, work.id) }]
    })
)

const renewCheck = computed(() =>
  renewLoanId.value
    ? canRenew(
        store.loans,
        store.holds,
        store.copies,
        store.readers,
        store.rules,
        renewLoanId.value,
        now.value
      )
    : null
)

const renewTarget = computed(() => {
  if (!renewLoanId.value) return null
  const loan = store.loans.find((l) => l.id === renewLoanId.value)
  const copy = loan ? copyById(store.copies, loan.copyId) : undefined
  const work = copy ? workById(store.works, copy.workId) : undefined
  const holder = loan ? readerById(store.readers, loan.readerId) : undefined
  if (!loan || !work || !holder) return null
  return { loan, work, holder }
})

function pickRenew(loanId: number) {
  renewLoanId.value = loanId
  renewResult.value = null
}

function confirmRenew() {
  if (!renewLoanId.value) return
  const result = store.renew(renewLoanId.value, now.value)
  if (result.ok && result.dueAt) {
    const message = t('circulation.renewDone', { date: formatDate(result.dueAt, locale.value) })
    renewResult.value = { ok: true, message }
    ui.notifySuccess(message)
    return
  }
  const message =
    result.reason === 'fila'
      ? t('circulation.renewRefusedQueue', { count: result.waiting ?? 0 }, result.waiting ?? 0)
      : result.reason === 'limite'
        ? t('circulation.renewRefusedLimit', { used: result.used, max: result.max })
        : t('circulation.renewRefusedLate', { days: result.lateDays ?? 0 })
  renewResult.value = { ok: false, message }
  ui.notifyError(message)
}
</script>
