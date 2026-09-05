<template>
  <div>
    <PageHeader
      :title="t('fines.title')"
      :subtitle="t('fines.subtitle')"
      :crumbs="[{ label: t('appNav.dashboard'), href: '/app' }, { label: t('fines.title') }]"
    >
      <template #action>
        <div class="rounded-xl border border-themed px-4 py-2 text-right">
          <p class="text-xs text-muted">{{ t('fines.total') }}</p>
          <p class="text-lg font-bold text-error-600 tabular-nums dark:text-error-500">
            {{ formatCurrency(total, locale) }}
          </p>
        </div>
      </template>
    </PageHeader>

    <div class="surface-card rounded-2xl border p-5">
      <Tabs v-model="tab" :tabs="tabs">
        <template #default="{ index }">
          <EmptyState v-if="listOf(TAB_STATUS[index]).length === 0" icon="banknote" :title="t('fines.empty')" />

          <div v-else class="overflow-x-auto">
            <table class="w-full min-w-[760px] text-sm">
              <thead>
                <tr class="border-b border-themed text-left text-xs uppercase tracking-wide text-muted">
                  <th class="py-3 pr-4 font-medium">{{ t('fines.colReader') }}</th>
                  <th class="py-3 pr-4 font-medium">{{ t('fines.colWork') }}</th>
                  <th class="py-3 pr-4 font-medium">{{ t('due.dueAt') }}</th>
                  <th class="py-3 pr-4 font-medium">{{ t('fines.colLate') }}</th>
                  <th class="py-3 pr-4 font-medium">{{ t('fines.colAmount') }}</th>
                  <th class="py-3 pr-4 font-medium">{{ t('fines.colStatus') }}</th>
                  <th class="py-3 text-right font-medium">{{ t('common.actions') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-themed">
                <tr
                  v-for="row in listOf(TAB_STATUS[index]).slice(0, 40)"
                  :key="row.fine.id"
                  class="hover:bg-gray-50 dark:hover:bg-gray-800/50"
                >
                  <td class="py-3 pr-4">
                    <button type="button" class="flex items-center gap-3 text-left" @click="detailId = row.fine.id">
                      <Avatar :src="row.reader.avatar" :name="row.reader.name" size="sm" />
                      <span class="min-w-0">
                        <span class="block truncate font-medium text-heading">{{ row.reader.name }}</span>
                        <span class="block truncate text-xs text-muted">{{ t(`profile.${row.reader.profile}`) }}</span>
                      </span>
                    </button>
                  </td>
                  <td class="py-3 pr-4">
                    <span class="block max-w-xs truncate text-body">{{ row.work.title }}</span>
                    <span class="block font-mono text-[11px] text-muted">{{ row.copy.tombo }}</span>
                  </td>
                  <td class="py-3 pr-4 text-body">{{ formatDate(row.loan.dueAt, locale) }}</td>
                  <td class="py-3 pr-4 text-body tabular-nums">
                    {{ t('common.daysCount', { count: row.breakdown.lateDays }, row.breakdown.lateDays) }}
                  </td>
                  <td class="py-3 pr-4">
                    <span
                      class="font-semibold tabular-nums"
                      :class="row.breakdown.amount > 0 ? 'text-error-600 dark:text-error-500' : 'text-success-600'"
                    >
                      {{ formatCurrency(row.breakdown.amount, locale) }}
                    </span>
                    <span
                      v-if="row.breakdown.capApplied"
                      class="ml-1.5 rounded-full bg-warning-50 px-1.5 py-0.5 text-[10px] font-medium text-warning-700 dark:bg-warning-500/15 dark:text-warning-500"
                    >
                      {{ t('fines.memo.cap') }}
                    </span>
                  </td>
                  <td class="py-3 pr-4"><StatusPill kind="fine" :value="row.fine.status" size="sm" /></td>
                  <td class="py-3">
                    <div class="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        class="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-gray-100 hover:text-heading dark:hover:bg-gray-800"
                        :title="t('fines.memoTitle')"
                        @click="detailId = row.fine.id"
                      >
                        <IconBase name="calculator" :size="16" />
                      </button>
                      <template v-if="row.fine.status === 'aberta'">
                        <button
                          type="button"
                          class="flex h-8 items-center gap-1.5 rounded-lg border border-themed px-2.5 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
                          @click="settle(row.fine.id)"
                        >
                          <IconBase name="check" :size="14" />
                          {{ t('fines.settle') }}
                        </button>
                        <button
                          type="button"
                          class="flex h-8 items-center rounded-lg border border-themed px-2.5 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
                          @click="openWaive(row.fine.id)"
                        >
                          {{ t('fines.waive') }}
                        </button>
                      </template>
                      <button
                        v-else
                        type="button"
                        class="flex h-8 items-center rounded-lg border border-themed px-2.5 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
                        @click="reopen(row.fine.id)"
                      >
                        {{ t('fines.reopen') }}
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
      </Tabs>
    </div>

    <!-- ---- Memória do cálculo ---- -->
    <Drawer
      :open="detail !== undefined"
      :title="t('fines.memoTitle')"
      :subtitle="detail?.work.title"
      @close="detailId = null"
    >
      <div v-if="detail" class="space-y-5">
        <div class="flex items-center gap-3">
          <Avatar :src="detail.reader.avatar" :name="detail.reader.name" size="md" />
          <div class="min-w-0">
            <p class="truncate text-sm font-semibold text-heading">{{ detail.reader.name }}</p>
            <p class="truncate text-xs text-muted">
              <span class="font-mono">{{ detail.copy.tombo }}</span> · {{ t('due.dueAt') }}
              {{ formatDate(detail.loan.dueAt, locale) }}
            </p>
          </div>
          <StatusPill kind="fine" :value="detail.fine.status" size="sm" />
        </div>

        <FineMemo :breakdown="detail.breakdown" :growing="detail.loan.returnedAt === null" />

        <div v-if="detail.fine.waivedReason" class="rounded-xl border border-themed p-4">
          <p class="text-xs uppercase tracking-wide text-muted">{{ t('fines.waiveReason') }}</p>
          <p class="mt-1 text-sm text-body">{{ detail.fine.waivedReason }}</p>
        </div>

        <p v-if="detail.fine.settledAt" class="text-xs text-muted">
          {{ t('fineStatus.paga') }} · {{ formatDate(detail.fine.settledAt, locale) }}
        </p>
      </div>
    </Drawer>

    <!-- ---- Isenção ---- -->
    <ModalBase
      :open="waiveId !== null"
      :title="t('fines.waive')"
      :subtitle="t('fines.waiveReasonHint')"
      @close="waiveId = null"
    >
      <div class="space-y-4 p-5">
        <div class="space-y-1.5">
          <label for="reason" class="block text-sm font-medium text-heading">{{ t('fines.waiveReason') }}</label>
          <textarea
            id="reason"
            v-model="reason"
            :rows="3"
            class="focus-ring w-full rounded-lg border border-themed bg-transparent px-3.5 py-2.5 text-sm text-body"
          />
        </div>
        <div class="flex justify-end gap-2 border-t border-themed pt-4">
          <button
            type="button"
            class="h-10 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            @click="waiveId = null"
          >
            {{ t('common.cancel') }}
          </button>
          <button
            type="button"
            class="h-10 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
            @click="confirmWaive"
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
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useNow } from '@/composables/useNow'
import { useLibraryStore } from '@/stores/library'
import { useUiStore } from '@/stores/ui'
import type { FineStatus } from '@/data/types'
import { fineRows, openFineTotal } from '@/data/query'
import { formatCurrency, formatDate } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader.vue'
import Tabs from '@/components/ui/Tabs.vue'
import IconBase from '@/components/ui/IconBase.vue'
import Avatar from '@/components/ui/Avatar.vue'
import Drawer from '@/components/ui/Drawer.vue'
import ModalBase from '@/components/ui/ModalBase.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import FineMemo from '@/components/lb/FineMemo.vue'
import StatusPill from '@/components/lb/StatusPill.vue'

const TAB_STATUS: FineStatus[] = ['aberta', 'paga', 'isenta']
const TAB_LABELS = ['fines.tabOpen', 'fines.tabPaid', 'fines.tabWaived']
const TAB_ICONS = ['banknote', 'check-circle', 'shield-check']

const { t, locale } = useI18n()
// O valor da multa depende da data consultada: um "agora" só para a tela toda.
const now = useNow()
usePageTitle(() => t('fines.title'))

const store = useLibraryStore()
const ui = useUiStore()

const tab = ref(0)
const detailId = ref<number | null>(null)
const waiveId = ref<number | null>(null)
const reason = ref('')

const rows = computed(() =>
  fineRows(store.fines, store.loans, store.copies, store.works, store.readers, store.rules, now.value)
)

const total = computed(() =>
  openFineTotal(store.fines, store.loans, store.copies, store.works, store.readers, store.rules, now.value)
)

const detail = computed(() =>
  detailId.value !== null ? rows.value.find((r) => r.fine.id === detailId.value) : undefined
)

function listOf(status: FineStatus) {
  return rows.value.filter((row) => row.fine.status === status)
}

const tabs = computed(() =>
  TAB_STATUS.map((status, i) => ({
    label: `${t(TAB_LABELS[i])} (${listOf(status).length})`,
    icon: TAB_ICONS[i],
  }))
)

function settle(fineId: number) {
  store.settleFine(fineId, 'paga', now.value)
  ui.notifySuccess(t('fines.settled'))
}

function reopen(fineId: number) {
  store.settleFine(fineId, 'aberta', now.value)
  ui.notifySuccess(t('fines.reopened'))
}

function openWaive(fineId: number) {
  waiveId.value = fineId
  reason.value = ''
}

function confirmWaive() {
  if (waiveId.value === null) return
  store.settleFine(waiveId.value, 'isenta', now.value, reason.value)
  waiveId.value = null
  ui.notifySuccess(t('fines.waived'))
}
</script>
