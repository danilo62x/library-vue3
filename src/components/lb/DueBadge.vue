<template>
  <span
    v-if="loan.returnedAt !== null"
    :class="`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-gray-100 font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300 ${pad}`"
  >
    <IconBase name="check" :size="12" :stroke-width="2.4" />
    {{ t('due.returned', { date: formatDate(loan.returnedAt, locale) }) }}
  </span>

  <span
    v-else-if="late > 0"
    :class="`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-error-50 font-medium text-error-600 dark:bg-error-500/15 dark:text-error-500 ${pad}`"
  >
    <IconBase name="alert-circle" :size="12" :stroke-width="2.4" />
    {{ t('due.late', { count: late }, late) }}
  </span>

  <span v-else :class="`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-medium ${pad} ${tone}`">
    <IconBase name="clock" :size="12" :stroke-width="2.4" />
    {{ left === 0 ? t('due.today') : t('due.left', { count: left }, left) }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Loan } from '@/data/types'
import { daysLeft, lateDaysOf } from '@/data/query'
import { formatDate } from '@/lib/format'
import IconBase from '@/components/ui/IconBase.vue'

/**
 * Semáforo do prazo.
 *
 * Verde com mais de três dias, âmbar de zero a três, vermelho em atraso — e
 * cinza quando o exemplar já voltou. Tudo derivado do vencimento e do `now`
 * recebido, nunca de um campo de situação gravado no empréstimo.
 */
const props = withDefaults(
  defineProps<{
    loan: Loan
    /** O "agora" da página, resolvido uma vez lá em cima. */
    now: number
    size?: 'sm' | 'md'
  }>(),
  { size: 'md' }
)

const { t, locale } = useI18n()

const pad = computed(() => (props.size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'))
const late = computed(() => lateDaysOf(props.loan, props.now))
const left = computed(() => daysLeft(props.loan, props.now))
const tone = computed(() =>
  left.value <= 3
    ? 'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-500'
    : 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500'
)
</script>
