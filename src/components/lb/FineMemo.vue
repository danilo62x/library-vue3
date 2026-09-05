<template>
  <div :class="compact ? '' : 'surface-card rounded-xl border p-4'">
    <div v-if="!compact" class="mb-3">
      <p class="flex items-center gap-2 text-sm font-semibold text-heading">
        <IconBase name="calculator" :size="16" class-name="text-brand-500" />
        {{ t('fines.memoTitle') }}
      </p>
      <p class="mt-0.5 text-xs text-muted">{{ t('fines.memoDesc') }}</p>
    </div>

    <dl class="space-y-1.5 text-sm">
      <div
        v-for="(line, i) in lines"
        :key="`${line.key}-${i}`"
        class="flex items-baseline justify-between gap-3"
        :class="line.highlight ? 'rounded-lg bg-warning-50 px-2 py-1 dark:bg-warning-500/10' : ''"
      >
        <dt :class="line.highlight ? 'text-xs font-medium text-warning-700 dark:text-warning-500' : 'text-muted'">
          {{ line.text }}
        </dt>
        <dd v-if="line.value" class="font-medium text-body tabular-nums">{{ line.value }}</dd>
      </div>
    </dl>

    <div class="mt-3 flex items-baseline justify-between gap-3 border-t border-themed pt-3">
      <span class="text-sm font-semibold text-heading">{{ t('fines.colAmount') }}</span>
      <span
        class="text-lg font-bold tabular-nums"
        :class="breakdown.amount > 0 ? 'text-error-600 dark:text-error-500' : 'text-success-600'"
      >
        {{ formatCurrency(breakdown.amount, locale) }}
      </span>
    </div>

    <p
      v-if="growing && breakdown.amount > 0 && !breakdown.capApplied"
      class="mt-2 flex items-center gap-1.5 text-xs text-warning-600 dark:text-warning-500"
    >
      <IconBase name="clock" :size="13" />
      {{ t('fines.growing') }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { FineBreakdown } from '@/data/types'
import { formatCurrency } from '@/lib/format'
import IconBase from '@/components/ui/IconBase.vue'

/**
 * A memória do cálculo da multa.
 *
 * O componente não faz conta nenhuma: recebe o `FineBreakdown` de `fineFor` e
 * escreve, linha a linha, como se chegou ao valor — dias corridos, valor por
 * dia, subtotal, o teto do valor de reposição e, quando é o caso, a isenção
 * do perfil. É o que separa "a multa é 18,00" de "a multa é 18,00 porque".
 */
const props = withDefaults(
  defineProps<{
    breakdown: FineBreakdown
    /** Aviso de que a multa ainda está crescendo (exemplar não voltou). */
    growing?: boolean
    compact?: boolean
  }>(),
  { growing: false, compact: false }
)

const { t, locale } = useI18n()

const lines = computed(() =>
  props.breakdown.steps.map((step) => {
    const highlight = step.key === 'capApplied' || step.key === 'exempt'
    switch (step.key) {
      case 'days':
        return { key: step.key, text: t('fines.memo.days'), value: step.value, highlight }
      case 'perDay':
        return {
          key: step.key,
          text: t('fines.memo.perDay'),
          value: formatCurrency(Number(step.value), locale.value),
          highlight,
        }
      case 'subtotal':
        return {
          key: step.key,
          text: t('fines.memo.subtotal'),
          value: formatCurrency(Number(step.value), locale.value),
          highlight,
        }
      case 'cap':
        return {
          key: step.key,
          text: t('fines.memo.cap'),
          value: formatCurrency(Number(step.value), locale.value),
          highlight,
        }
      case 'capApplied':
        return {
          key: step.key,
          text: t('fines.memo.capApplied', { value: formatCurrency(Number(step.value), locale.value) }),
          value: '',
          highlight,
        }
      default:
        return {
          key: step.key,
          text: t('fines.memo.exempt', { value: t(`profile.${step.value}`) }),
          value: '',
          highlight,
        }
    }
  })
)
</script>
