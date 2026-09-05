<template>
  <div>
    <PageHeader
      :title="t('holds.title')"
      :subtitle="t('holds.subtitle')"
      :crumbs="[{ label: t('appNav.dashboard'), href: '/app' }, { label: t('holds.title') }]"
    >
      <template #action>
        <button
          type="button"
          class="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
          @click="handleRefresh"
        >
          <IconBase name="refresh-cw" :size="17" />
          {{ t('holds.refresh') }}
        </button>
      </template>
    </PageHeader>

    <div
      v-if="ready.length > 0"
      class="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-success-200 bg-success-50 p-4 text-sm text-success-700 dark:border-success-500/30 dark:bg-success-500/10 dark:text-success-500"
    >
      <IconBase name="bookmark" :size="18" />
      <span class="font-medium">{{ t('holds.readyBanner', { count: ready.length }, ready.length) }}</span>
      <span
        v-if="expiredNow > 0"
        class="rounded-full bg-warning-100 px-2.5 py-1 text-xs font-medium text-warning-700 dark:bg-warning-500/20 dark:text-warning-500"
      >
        {{ t('holds.expiredToday') }} · {{ expiredNow }}
      </span>
    </div>

    <FilterBar :search="term" :search-placeholder="t('catalog.placeholder')" @update:search="term = $event">
      <FilterSelect :value="status" @update:value="status = $event">
        <option value="">{{ t('holds.anyStatus') }}</option>
        <option v-for="s in STATUSES" :key="s" :value="s">{{ t(`holdStatus.${s}`) }}</option>
      </FilterSelect>
    </FilterBar>

    <div v-if="groups.length === 0" class="surface-card rounded-2xl border">
      <EmptyState icon="bookmark" :title="t('holds.empty')" :description="t('holds.emptyDesc')" />
    </div>

    <div v-else class="space-y-5">
      <section v-for="group in groups" :key="group.work.id" class="surface-card rounded-2xl border">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-themed p-5">
          <div class="min-w-0">
            <RouterLink
              :to="`/app/obra/${group.work.id}`"
              class="truncate text-base font-semibold text-heading hover:text-brand-600 dark:hover:text-brand-400"
            >
              {{ t('holds.queueOf', { title: group.work.title }) }}
            </RouterLink>
            <p class="truncate text-xs text-muted">{{ group.work.authors.join(', ') }}</p>
          </div>
          <AvailabilityPill :info="group.info" size="sm" />
        </div>

        <div class="px-5">
          <HoldQueue :holds="group.holds" :readers="store.readers" :now="now" show-closed>
            <template #actions="{ hold }">
              <div v-if="hold.status === 'disponivel' || hold.status === 'fila'" class="flex items-center gap-1">
                <button
                  v-if="hold.status === 'disponivel'"
                  type="button"
                  class="flex h-8 items-center gap-1.5 rounded-lg border border-themed px-2.5 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
                  @click="pickUp(hold.id)"
                >
                  <IconBase name="check" :size="14" />
                  {{ t('holds.pickUp') }}
                </button>
                <button
                  type="button"
                  class="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-error-50 hover:text-error-500 dark:hover:bg-error-500/10"
                  :title="t('holds.cancel')"
                  @click="cancel(hold.id)"
                >
                  <IconBase name="x" :size="16" />
                </button>
              </div>
            </template>
          </HoldQueue>
        </div>
      </section>
    </div>

    <p class="mt-5 text-xs text-muted">{{ t('how.holdDesc', { days: store.rules.holdValidDays }) }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useNow } from '@/composables/useNow'
import { useLibraryStore } from '@/stores/library'
import { useUiStore } from '@/stores/ui'
import type { Hold, HoldStatus } from '@/data/types'
import { availabilityOf, holdExpired, refreshAllHolds, workById } from '@/data/query'
import PageHeader from '@/components/app/PageHeader.vue'
import FilterBar from '@/components/ui/FilterBar.vue'
import FilterSelect from '@/components/ui/FilterSelect.vue'
import IconBase from '@/components/ui/IconBase.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import HoldQueue from '@/components/lb/HoldQueue.vue'
import AvailabilityPill from '@/components/lb/AvailabilityPill.vue'

const STATUSES: HoldStatus[] = ['fila', 'disponivel', 'retirada', 'expirada', 'cancelada']

const { t } = useI18n()
const now = useNow()
usePageTitle(() => t('holds.title'))

const store = useLibraryStore()
const ui = useUiStore()

const term = ref('')
const status = ref('')

const ready = computed(() => store.holds.filter((h) => h.status === 'disponivel'))
const expiredNow = computed(() => ready.value.filter((h) => holdExpired(h, now.value)).length)

// Uma fila por obra: agrupar aqui deixa a posição visível como o que ela é,
// um índice na ordem de chegada, e não um número gravado na reserva.
const groups = computed(() => {
  const byWork = new Map<number, Hold[]>()
  for (const hold of store.holds) {
    if (status.value && hold.status !== status.value) continue
    const work = workById(store.works, hold.workId)
    if (!work) continue
    if (term.value.trim() && !work.title.toLowerCase().includes(term.value.trim().toLowerCase())) continue
    byWork.set(hold.workId, [...(byWork.get(hold.workId) ?? []), hold])
  }

  return Array.from(byWork.entries())
    .map(([workId, list]) => ({
      work: workById(store.works, workId)!,
      holds: list,
      info: availabilityOf(store.copies, store.loans, workId),
    }))
    .sort((a, b) => {
      const openA = a.holds.filter((h) => h.status === 'fila' || h.status === 'disponivel').length
      const openB = b.holds.filter((h) => h.status === 'fila' || h.status === 'disponivel').length
      return openB - openA
    })
})

function handleRefresh() {
  // O `now` da página entra como parâmetro: a mesma passada, repetida com a
  // mesma data, produz sempre a mesma fila.
  const preview = refreshAllHolds(store.holds, now.value, store.rules)
  store.refreshHolds(now.value)
  if (preview.expired.length || preview.promoted) ui.notifySuccess(t('holds.refreshDone'))
  else ui.notify(t('holds.refreshNothing'), 'info')
}

function pickUp(holdId: number) {
  store.pickUpHold(holdId, now.value)
  ui.notifySuccess(t('holds.pickedUp'))
}

function cancel(holdId: number) {
  store.cancelHold(holdId)
  ui.notifySuccess(t('holds.canceled'))
}
</script>
