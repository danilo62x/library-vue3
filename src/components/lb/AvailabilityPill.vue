<template>
  <span class="inline-flex flex-wrap items-center gap-1.5">
    <span :class="`inline-flex items-center gap-1.5 rounded-full font-medium ${pad} ${tone}`">
      <span :class="`h-1.5 w-1.5 rounded-full ${free ? 'bg-success-500' : 'bg-gray-400'}`" />
      {{ free ? t('availability.available', { count: info.available }, info.available) : t('availability.none') }}
    </span>

    <span
      v-if="detailed && info.onLoan > 0"
      :class="`inline-flex items-center gap-1 rounded-full bg-warning-50 font-medium text-warning-700 dark:bg-warning-500/15 dark:text-warning-500 ${pad}`"
    >
      <IconBase name="clock" :size="12" />
      {{ t('availability.onLoan', { count: info.onLoan }, info.onLoan) }}
    </span>
    <span
      v-if="detailed && info.maintenance > 0"
      :class="`inline-flex items-center gap-1 rounded-full bg-blue-light-50 font-medium text-blue-light-700 dark:bg-blue-light-500/15 dark:text-blue-light-500 ${pad}`"
    >
      <IconBase name="wrench" :size="12" />
      {{ t('availability.maintenance', { count: info.maintenance }, info.maintenance) }}
    </span>
    <span
      v-if="detailed && info.lost > 0"
      :class="`inline-flex items-center gap-1 rounded-full bg-error-50 font-medium text-error-600 dark:bg-error-500/15 dark:text-error-500 ${pad}`"
    >
      <IconBase name="alert-circle" :size="12" />
      {{ t('availability.lost', { count: info.lost }, info.lost) }}
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { AvailabilityInfo } from '@/data/types'
import IconBase from '@/components/ui/IconBase.vue'

/**
 * O selo de disponibilidade.
 *
 * Recebe a contagem já derivada por `availabilityOf` — nunca um campo gravado
 * na obra. Verde quando existe exemplar em `acervo` sem empréstimo ativo,
 * cinza quando não existe.
 */
const props = withDefaults(
  defineProps<{
    info: AvailabilityInfo
    size?: 'sm' | 'md'
    /** Mostra também emprestados, manutenção e extravio. */
    detailed?: boolean
  }>(),
  { size: 'md', detailed: false }
)

const { t } = useI18n()

const free = computed(() => props.info.available > 0)
const pad = computed(() => (props.size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'))
const tone = computed(() =>
  free.value
    ? 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500'
    : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'
)
</script>
