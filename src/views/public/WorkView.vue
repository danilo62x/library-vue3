<template>
  <div v-if="!work || !info" class="mx-auto max-w-3xl px-4 py-20">
    <EmptyState icon="book" :title="t('work.notFound')" :description="t('work.notFoundDesc')">
      <template #action>
        <RouterLink
          to="/acervo"
          class="rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          {{ t('work.backToCatalog') }}
        </RouterLink>
      </template>
    </EmptyState>
  </div>

  <div v-else class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <Breadcrumb
      :items="[
        { label: t('nav.home'), href: '/' },
        { label: t('nav.catalog'), href: '/acervo' },
        { label: work.title },
      ]"
    />

    <div class="mt-6 grid gap-8 lg:grid-cols-[300px_1fr]">
      <!-- ---- Capa e ação ---- -->
      <div>
        <div class="surface-card rounded-2xl border p-4">
          <WorkCover :work="work" size="lg" />

          <div class="mt-4">
            <AvailabilityPill :info="info" detailed />
            <p class="mt-2 text-xs text-muted">{{ t('availability.derived') }}</p>
          </div>

          <p
            v-if="info.available > 0"
            class="mt-4 flex items-center gap-2 rounded-lg bg-success-50 px-3 py-2 text-sm font-medium text-success-700 dark:bg-success-500/10 dark:text-success-500"
          >
            <IconBase name="check-circle" :size="16" />
            {{ t('work.available') }}
          </p>
          <p
            v-else
            class="mt-4 flex items-center gap-2 rounded-lg bg-gray-100 px-3 py-2 text-sm font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300"
          >
            <IconBase name="clock" :size="16" />
            {{ t('work.unavailable') }}
          </p>

          <p v-if="waiting > 0" class="mt-2 text-xs text-muted">
            {{ t('work.waiting', { count: waiting }, waiting) }}
          </p>

          <button
            type="button"
            :disabled="alreadyIn"
            class="focus-ring mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
            @click="reserve"
          >
            <IconBase name="bookmark" :size="16" />
            {{ alreadyIn ? t('work.reserved') : t('work.reserve') }}
          </button>

          <p v-if="alreadyIn && myPosition > 0" class="mt-2 text-center text-xs text-brand-600 dark:text-brand-400">
            {{ t('shelf.position', { count: myPosition }, myPosition) }}
          </p>

          <dl class="mt-5 space-y-2 border-t border-themed pt-4 text-sm">
            <div class="flex items-baseline justify-between gap-3">
              <dt class="text-muted">{{ t('work.replacementValue') }}</dt>
              <dd class="font-medium text-heading">{{ formatCurrency(work.replacementValue, locale) }}</dd>
            </div>
            <p class="text-xs text-muted">{{ t('work.replacementHint') }}</p>
          </dl>
        </div>
      </div>

      <!-- ---- Ficha ---- -->
      <div class="min-w-0">
        <h1 class="text-2xl font-bold text-heading sm:text-title-sm">{{ work.title }}</h1>
        <p class="mt-1 text-base text-muted">{{ work.subtitle }}</p>
        <p class="mt-3 text-sm font-medium text-body">{{ work.authors.join(' · ') }}</p>

        <div class="mt-4 flex flex-wrap gap-2">
          <template v-for="id in work.subjectIds" :key="id">
            <RouterLink
              v-if="subjectOf(id)"
              :to="`/acervo?assunto=${subjectOf(id)!.slug}`"
              class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition hover:opacity-80"
              :style="{ backgroundColor: `${subjectOf(id)!.color}1f`, color: subjectOf(id)!.color }"
            >
              <IconBase :name="subjectOf(id)!.icon" :size="13" />
              {{ subjectOf(id)!.name }}
            </RouterLink>
          </template>
        </div>

        <section class="mt-8">
          <h2 class="text-base font-semibold text-heading">{{ t('work.synopsis') }}</h2>
          <p class="mt-2 text-sm leading-relaxed text-body">{{ work.synopsis }}</p>
        </section>

        <dl class="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-themed pt-6 sm:grid-cols-3">
          <div v-for="fact in facts" :key="fact.label">
            <dt class="text-xs uppercase tracking-wide text-muted">{{ fact.label }}</dt>
            <dd class="mt-1 text-sm font-medium text-heading">{{ fact.value }}</dd>
          </div>
        </dl>

        <!-- ---- Exemplares ---- -->
        <section class="mt-10">
          <h2 class="text-base font-semibold text-heading">{{ t('work.copies') }}</h2>
          <p class="mt-1 text-sm text-muted">{{ t('work.copiesDesc') }}</p>

          <div class="mt-4 space-y-2">
            <CopyRow v-for="copy in workCopies" :key="copy.id" :copy="copy" :loans="store.loans" />
          </div>
        </section>

        <!-- ---- Fila ---- -->
        <section v-if="queue.length > 0" class="mt-10">
          <h2 class="text-base font-semibold text-heading">{{ t('holds.title') }}</h2>
          <p class="mt-1 text-sm text-muted">{{ t('how.holdDesc', { days: store.rules.holdValidDays }) }}</p>
          <div class="surface-card mt-4 rounded-xl border px-4">
            <HoldQueue :holds="workHolds" :readers="store.readers" :now="now" />
          </div>
        </section>
      </div>
    </div>

    <!-- ---- Relacionadas ---- -->
    <section v-if="related.length > 0" class="mt-14 border-t border-themed pt-10">
      <h2 class="mb-5 text-xl font-bold text-heading">{{ t('work.related') }}</h2>
      <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <WorkCard
          v-for="item in related"
          :key="item.id"
          :work="item"
          :copies="store.copies"
          :loans="store.loans"
          :subjects="store.subjects"
        />
      </div>
    </section>

    <p class="mt-10 text-xs text-muted">{{ t('work.acquiredAt') }} {{ formatDate(work.addedAt, locale) }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useNow } from '@/composables/useNow'
import { useLibraryStore } from '@/stores/library'
import { useUiStore } from '@/stores/ui'
import { VISITOR_READER_ID } from '@/data/mock'
import {
  availabilityOf,
  copiesOfWork,
  holdQueue,
  positionOf,
  relatedWorks,
  subjectById,
  waitingCount,
  workBySlug,
} from '@/data/query'
import { formatCurrency, formatDate, formatNumber } from '@/lib/format'
import IconBase from '@/components/ui/IconBase.vue'
import Breadcrumb from '@/components/ui/Breadcrumb.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import WorkCover from '@/components/lb/WorkCover.vue'
import WorkCard from '@/components/lb/WorkCard.vue'
import AvailabilityPill from '@/components/lb/AvailabilityPill.vue'
import CopyRow from '@/components/lb/CopyRow.vue'
import HoldQueue from '@/components/lb/HoldQueue.vue'

const route = useRoute()
const { t, locale } = useI18n()
const now = useNow()

const store = useLibraryStore()
const ui = useUiStore()

const slug = computed(() => (route.params.slug as string) ?? '')
const work = computed(() => workBySlug(store.works, slug.value))
usePageTitle(() => work.value?.title ?? '')

const info = computed(() => (work.value ? availabilityOf(store.copies, store.loans, work.value.id) : null))
const workCopies = computed(() => (work.value ? copiesOfWork(store.copies, work.value.id) : []))
const workHolds = computed(() => (work.value ? store.holds.filter((h) => h.workId === work.value!.id) : []))
const related = computed(() => (work.value ? relatedWorks(store.works, work.value, 6) : []))

const waiting = computed(() => (work.value ? waitingCount(store.holds, work.value.id) : 0))
const myPosition = computed(() =>
  work.value ? positionOf(store.holds, work.value.id, VISITOR_READER_ID) : 0
)
const alreadyIn = computed(() =>
  workHolds.value.some(
    (h) => h.readerId === VISITOR_READER_ID && (h.status === 'fila' || h.status === 'disponivel')
  )
)
const queue = computed(() => (work.value ? holdQueue(store.holds, work.value.id) : []))

const facts = computed(() =>
  work.value
    ? [
        { label: t('work.isbn'), value: work.value.isbn },
        { label: t('work.publisher'), value: work.value.publisher },
        { label: t('work.year'), value: String(work.value.year) },
        { label: t('work.edition'), value: work.value.edition },
        { label: t('work.language'), value: work.value.language },
        { label: t('work.pages'), value: formatNumber(work.value.pages, locale.value) },
      ]
    : []
)

function subjectOf(id: number) {
  return subjectById(store.subjects, id)
}

function reserve() {
  if (!work.value) return
  const hold = store.createHold(work.value.id, VISITOR_READER_ID, now.value)
  if (!hold) {
    ui.notifyWarning(t('work.reserved'))
    return
  }
  ui.notifySuccess(hold.status === 'disponivel' ? t('work.reserveReady') : t('work.reserveDone'))
}
</script>
