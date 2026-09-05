<template>
  <div v-if="!work">
    <PageHeader :title="t('workAdmin.notFound')" />
    <EmptyState icon="book" :title="t('workAdmin.notFound')">
      <template #action>
        <RouterLink
          to="/app/acervo"
          class="rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          {{ t('collection.title') }}
        </RouterLink>
      </template>
    </EmptyState>
  </div>

  <div v-else>
    <PageHeader
      :title="work.title"
      :subtitle="work.authors.join(', ')"
      :crumbs="[
        { label: t('appNav.dashboard'), href: '/app' },
        { label: t('collection.title'), href: '/app/acervo' },
        { label: work.title },
      ]"
    />

    <div class="surface-card rounded-2xl border p-5">
      <Tabs v-model="tab" :tabs="tabs">
        <template #default="{ index }">
          <!-- ---- Ficha ---- -->
          <div v-if="index === 0" class="grid gap-6 lg:grid-cols-[220px_1fr]">
            <div>
              <WorkCover :work="work" size="md" />
              <div class="mt-3"><AvailabilityPill :info="info!" detailed /></div>
              <p class="mt-2 text-xs text-muted">{{ t('availability.derived') }}</p>
              <RouterLink
                :to="`/obra/${work.slug}`"
                class="mt-4 flex h-10 items-center justify-center gap-2 rounded-lg border border-themed text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                <IconBase name="external-link" :size="15" />
                {{ t('appNav.viewSite') }}
              </RouterLink>
            </div>

            <div class="min-w-0">
              <h2 class="text-lg font-semibold text-heading">{{ work.title }}</h2>
              <p class="text-sm text-muted">{{ work.subtitle }}</p>
              <p class="mt-2 text-sm font-medium text-body">{{ work.authors.join(' · ') }}</p>

              <div class="mt-4 flex flex-wrap gap-2">
                <template v-for="sid in work.subjectIds" :key="sid">
                  <span
                    v-if="subjectOf(sid)"
                    class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
                    :style="{ backgroundColor: `${subjectOf(sid)!.color}1f`, color: subjectOf(sid)!.color }"
                  >
                    <IconBase :name="subjectOf(sid)!.icon" :size="13" />
                    {{ subjectOf(sid)!.name }}
                  </span>
                </template>
              </div>

              <dl class="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-themed pt-5 sm:grid-cols-3">
                <div v-for="fact in facts" :key="fact.label">
                  <dt class="text-xs uppercase tracking-wide text-muted">{{ fact.label }}</dt>
                  <dd class="mt-1 text-sm font-medium text-heading">{{ fact.value }}</dd>
                </div>
              </dl>

              <div class="mt-6 border-t border-themed pt-5">
                <p class="text-xs uppercase tracking-wide text-muted">{{ t('work.synopsis') }}</p>
                <p class="mt-2 text-sm leading-relaxed text-body">{{ work.synopsis }}</p>
              </div>
            </div>
          </div>

          <!-- ---- Exemplares ---- -->
          <div v-else-if="index === 1">
            <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p class="text-sm text-muted">{{ t('work.copiesDesc') }}</p>
              </div>
              <button
                type="button"
                class="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
                @click="addCopy"
              >
                <IconBase name="plus" :size="16" />
                {{ t('workAdmin.addCopy') }}
              </button>
            </div>

            <div class="space-y-2">
              <CopyRow
                v-for="copy in workCopies"
                :key="copy.id"
                :copy="copy"
                :loans="store.loans"
                :readers="store.readers"
              >
                <template #actions>
                  <div class="flex items-center gap-1">
                    <button
                      type="button"
                      class="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-gray-100 hover:text-heading dark:hover:bg-gray-800"
                      :title="t('workAdmin.writeOff')"
                      @click="openWriteOff(copy)"
                    >
                      <IconBase name="wrench" :size="16" />
                    </button>
                    <button
                      type="button"
                      class="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-error-50 hover:text-error-500 dark:hover:bg-error-500/10"
                      :title="t('common.remove')"
                      @click="dropCopy(copy)"
                    >
                      <IconBase name="trash" :size="16" />
                    </button>
                  </div>
                </template>
              </CopyRow>
            </div>
          </div>

          <!-- ---- Histórico ---- -->
          <EmptyState v-else-if="history.length === 0" icon="clock" :title="t('workAdmin.historyEmpty')" />

          <div v-else class="overflow-x-auto">
            <table class="w-full min-w-[720px] text-sm">
              <thead>
                <tr class="border-b border-themed text-left text-xs uppercase tracking-wide text-muted">
                  <th class="py-3 pr-4 font-medium">{{ t('common.copy') }}</th>
                  <th class="py-3 pr-4 font-medium">{{ t('workAdmin.colReader') }}</th>
                  <th class="py-3 pr-4 font-medium">{{ t('workAdmin.colLent') }}</th>
                  <th class="py-3 pr-4 font-medium">{{ t('workAdmin.colDue') }}</th>
                  <th class="py-3 pr-4 font-medium">{{ t('workAdmin.colReturned') }}</th>
                  <th class="py-3 pr-4 font-medium">{{ t('common.status') }}</th>
                  <th class="py-3 font-medium">{{ t('workAdmin.colBy') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-themed">
                <tr v-for="row in historyRows" :key="row.loan.id">
                  <td class="py-3 pr-4 font-mono text-xs text-body">{{ row.copy?.tombo ?? '—' }}</td>
                  <td class="py-3 pr-4 text-body">{{ row.reader?.name ?? '—' }}</td>
                  <td class="py-3 pr-4 text-body">{{ formatDate(row.loan.lentAt, locale) }}</td>
                  <td class="py-3 pr-4 text-body">{{ formatDate(row.loan.dueAt, locale) }}</td>
                  <td class="py-3 pr-4 text-body">
                    {{ row.loan.returnedAt ? formatDate(row.loan.returnedAt, locale) : '—' }}
                  </td>
                  <td class="py-3 pr-4"><StatusPill kind="loan" :value="row.status" size="sm" /></td>
                  <td class="py-3 text-xs text-muted">{{ row.loan.lentBy }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
      </Tabs>
    </div>

    <ModalBase
      :open="writeOff !== null"
      :title="t('workAdmin.writeOffTitle')"
      :subtitle="writeOff ? t('workAdmin.writeOffDesc', { tombo: writeOff.tombo }) : ''"
      @close="writeOff = null"
    >
      <div class="space-y-4 p-5">
        <div class="space-y-2">
          <label
            v-for="state in STATES"
            :key="state"
            class="flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition"
            :class="nextState === state ? 'border-brand-500 bg-brand-25 dark:bg-brand-500/10' : 'border-themed'"
          >
            <input
              type="radio"
              name="state"
              :checked="nextState === state"
              class="h-4 w-4 accent-brand-500"
              @change="nextState = state"
            />
            <StatusPill kind="copy" :value="state" size="sm" />
          </label>
        </div>

        <div v-if="nextState !== 'acervo'" class="space-y-1.5">
          <label for="note" class="block text-sm font-medium text-heading">{{ t('workAdmin.noteLabel') }}</label>
          <textarea
            id="note"
            v-model="note"
            :rows="2"
            class="focus-ring w-full rounded-lg border border-themed bg-transparent px-3.5 py-2.5 text-sm text-body"
          />
        </div>

        <div class="flex justify-end gap-2 border-t border-themed pt-4">
          <button
            type="button"
            class="h-10 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            @click="writeOff = null"
          >
            {{ t('common.cancel') }}
          </button>
          <button
            type="button"
            class="h-10 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
            @click="confirmWriteOff"
          >
            {{ t('common.confirm') }}
          </button>
        </div>
      </div>
    </ModalBase>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useNow } from '@/composables/useNow'
import { useLibraryStore } from '@/stores/library'
import { useUiStore } from '@/stores/ui'
import type { Copy, CopyState } from '@/data/types'
import {
  availabilityOf,
  copiesOfWork,
  loansOfWork,
  loanStatus,
  readerById,
  subjectById,
  workById,
} from '@/data/query'
import { formatCurrency, formatDate, formatNumber } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader.vue'
import Tabs from '@/components/ui/Tabs.vue'
import IconBase from '@/components/ui/IconBase.vue'
import ModalBase from '@/components/ui/ModalBase.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import WorkCover from '@/components/lb/WorkCover.vue'
import AvailabilityPill from '@/components/lb/AvailabilityPill.vue'
import CopyRow from '@/components/lb/CopyRow.vue'
import StatusPill from '@/components/lb/StatusPill.vue'

const STATES: CopyState[] = ['acervo', 'manutencao', 'extraviado']

const route = useRoute()
const { t, locale } = useI18n()
const now = useNow()

const store = useLibraryStore()
const ui = useUiStore()

const work = computed(() => workById(store.works, Number(route.params.id)))
usePageTitle(() => work.value?.title ?? '')

const tab = ref(0)
const writeOff = ref<Copy | null>(null)
const nextState = ref<CopyState>('manutencao')
const note = ref('')

const info = computed(() => (work.value ? availabilityOf(store.copies, store.loans, work.value.id) : null))
const workCopies = computed(() => (work.value ? copiesOfWork(store.copies, work.value.id) : []))
const history = computed(() => (work.value ? loansOfWork(store.loans, store.copies, work.value.id) : []))

const historyRows = computed(() =>
  history.value.slice(0, 30).map((loan) => ({
    loan,
    copy: store.copies.find((c) => c.id === loan.copyId),
    reader: readerById(store.readers, loan.readerId),
    status: loanStatus(loan, now.value),
  }))
)

const tabs = computed(() => [
  { label: t('workAdmin.tabRecord'), icon: 'file-text' },
  { label: `${t('workAdmin.tabCopies')} (${workCopies.value.length})`, icon: 'layers' },
  { label: t('workAdmin.tabHistory'), icon: 'clock' },
])

const facts = computed(() =>
  work.value && info.value
    ? [
        { label: t('work.isbn'), value: work.value.isbn },
        { label: t('work.publisher'), value: work.value.publisher },
        { label: t('work.year'), value: String(work.value.year) },
        { label: t('work.edition'), value: work.value.edition },
        { label: t('work.language'), value: work.value.language },
        { label: t('work.pages'), value: formatNumber(work.value.pages, locale.value) },
        { label: t('work.replacementValue'), value: formatCurrency(work.value.replacementValue, locale.value) },
        { label: t('work.acquiredAt'), value: formatDate(work.value.addedAt, locale.value) },
        { label: t('common.copy'), value: formatNumber(info.value.total, locale.value) },
      ]
    : []
)

function subjectOf(id: number) {
  return subjectById(store.subjects, id)
}

function addCopy() {
  if (!work.value) return
  const created = store.saveCopy({
    workId: work.value.id,
    shelf: workCopies.value[0]?.shelf ?? '',
    state: 'acervo',
  })
  ui.notifySuccess(`${t('workAdmin.copySaved')} — ${created.tombo}`)
}

function openWriteOff(copy: Copy) {
  writeOff.value = copy
  nextState.value = copy.state === 'acervo' ? 'manutencao' : 'acervo'
  note.value = copy.note ?? ''
}

function dropCopy(copy: Copy) {
  store.removeCopy(copy.id)
  ui.notifySuccess(t('workAdmin.copyRemoved'))
}

function confirmWriteOff() {
  if (!writeOff.value) return
  store.setCopyState(writeOff.value.id, nextState.value, nextState.value === 'acervo' ? '' : note.value)
  writeOff.value = null
  note.value = ''
  ui.notifySuccess(t('workAdmin.stateChanged'))
}
</script>
