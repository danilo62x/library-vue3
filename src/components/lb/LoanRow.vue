<template>
  <div class="surface-card flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center">
    <img
      :src="lbImage(work.coverSeed, 80, 120)"
      alt=""
      :width="40"
      :height="60"
      loading="lazy"
      class="h-15 w-10 shrink-0 rounded object-cover"
    />

    <div class="min-w-0 flex-1">
      <RouterLink
        v-if="linkWork"
        :to="`/obra/${work.slug}`"
        class="hover:text-brand-600 dark:hover:text-brand-400"
      >
        <p class="truncate text-sm font-semibold text-heading">{{ work.title }}</p>
      </RouterLink>
      <p v-else class="truncate text-sm font-semibold text-heading">{{ work.title }}</p>

      <p class="mt-0.5 truncate text-xs text-muted">
        <span class="font-mono">{{ copy.tombo }}</span>
        <template v-if="reader"> · {{ reader.name }}</template>
        ·
        {{ t('due.lentAt') }} {{ formatDate(loan.lentAt, locale) }}
      </p>
      <div v-if="$slots.extra" class="mt-2"><slot name="extra" /></div>
    </div>

    <div class="flex shrink-0 flex-wrap items-center gap-3">
      <div class="text-right">
        <p class="text-[11px] uppercase tracking-wide text-muted">{{ t('due.dueAt') }}</p>
        <p class="text-sm font-medium text-heading">{{ formatDate(loan.dueAt, locale) }}</p>
      </div>
      <DueBadge :loan="loan" :now="now" size="sm" />
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { Copy, Loan, Reader, Work } from '@/data/types'
import { formatDate } from '@/lib/format'
import { lbImage } from '@/data/mock'
import DueBadge from './DueBadge.vue'

/** Linha de empréstimo: obra, exemplar, prazo e ação. */
withDefaults(
  defineProps<{
    loan: Loan
    copy: Copy
    work: Work
    reader?: Reader
    now: number
    /** Link para a ficha pública da obra. */
    linkWork?: boolean
  }>(),
  { linkWork: true }
)

const { t, locale } = useI18n()
</script>
