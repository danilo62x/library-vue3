<template>
  <RouterLink
    v-if="view === 'list'"
    :to="`/obra/${work.slug}`"
    class="surface-card group flex gap-4 rounded-xl border p-4 transition hover:shadow-theme-md"
  >
    <div class="w-16 shrink-0 sm:w-20">
      <WorkCover :work="work" size="sm" />
    </div>
    <div class="min-w-0 flex-1">
      <p
        class="truncate text-sm font-semibold text-heading group-hover:text-brand-600 dark:group-hover:text-brand-400"
      >
        {{ work.title }}
      </p>
      <p class="truncate text-xs text-muted">{{ work.authors.join(', ') }}</p>
      <p class="mt-1 text-xs text-muted">{{ work.publisher }} · {{ work.year }} · {{ work.edition }}</p>
      <div class="mt-2.5 flex flex-wrap items-center gap-2">
        <AvailabilityPill :info="info" size="sm" />
        <span
          v-if="subject"
          class="rounded-full px-2 py-0.5 text-[11px] font-medium"
          :style="{ backgroundColor: `${subject.color}1f`, color: subject.color }"
        >
          {{ subject.name }}
        </span>
      </div>
    </div>
    <div class="hidden shrink-0 flex-col items-end justify-center text-right sm:flex">
      <span class="text-xs text-muted">{{ t('common.copiesCount', { count: info.total }, info.total) }}</span>
      <span v-if="footer" class="mt-1 text-xs font-medium text-heading">{{ footer }}</span>
    </div>
  </RouterLink>

  <RouterLink
    v-else
    :to="`/obra/${work.slug}`"
    class="surface-card group flex flex-col overflow-hidden rounded-xl border transition hover:shadow-theme-md"
  >
    <div class="relative isolate p-3 pb-0">
      <WorkCover :work="work" size="md" />
    </div>
    <div class="flex flex-1 flex-col p-4 pt-3">
      <p
        class="line-clamp-2 text-sm font-semibold text-heading group-hover:text-brand-600 dark:group-hover:text-brand-400"
      >
        {{ work.title }}
      </p>
      <p class="mt-1 truncate text-xs text-muted">{{ work.authors.join(', ') }}</p>
      <div class="mt-auto pt-3">
        <AvailabilityPill :info="info" size="sm" />
        <p v-if="footer" class="mt-2 text-[11px] text-muted">{{ footer }}</p>
      </div>
    </div>
  </RouterLink>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Copy, Loan, Subject, Work } from '@/data/types'
import { availabilityOf, subjectById } from '@/data/query'
import WorkCover from './WorkCover.vue'
import AvailabilityPill from './AvailabilityPill.vue'

/**
 * Card da obra na vitrine e na busca.
 *
 * A disponibilidade vem de `availabilityOf`, calculada aqui a partir de
 * `copies` e `loans` — o card não recebe nem guarda um "disponível".
 */
const props = withDefaults(
  defineProps<{
    work: Work
    copies: Copy[]
    loans: Loan[]
    subjects: Subject[]
    view?: 'grid' | 'list'
    /** Rodapé opcional — a home usa para "N empréstimos". */
    footer?: string
  }>(),
  { view: 'grid' }
)

const { t } = useI18n()

const info = computed(() => availabilityOf(props.copies, props.loans, props.work.id))
const subject = computed(() => subjectById(props.subjects, props.work.subjectIds[0]))
</script>
