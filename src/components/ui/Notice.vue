<template>
  <div :class="`rounded-xl border p-4 ${TONE[tone]}`">
    <p class="flex items-center gap-2 text-sm font-semibold">
      <IconBase :name="icon" :size="17" />
      {{ title }}
    </p>
    <div v-if="$slots.default" class="mt-2 text-sm"><slot /></div>
  </div>
</template>

<script setup lang="ts">
import IconBase from './IconBase.vue'

/** Caixa de aviso reaproveitada pelas três abas da circulação. */
defineProps<{
  tone: 'success' | 'error' | 'warning' | 'info'
  icon: string
  title: string
}>()

const TONE: Record<string, string> = {
  success:
    'border-success-200 bg-success-50 text-success-700 dark:border-success-500/30 dark:bg-success-500/10 dark:text-success-500',
  error:
    'border-error-200 bg-error-50 text-error-600 dark:border-error-500/30 dark:bg-error-500/10 dark:text-error-500',
  warning:
    'border-warning-200 bg-warning-50 text-warning-700 dark:border-warning-500/30 dark:bg-warning-500/10 dark:text-warning-500',
  info: 'border-blue-light-200 bg-blue-light-50 text-blue-light-700 dark:border-blue-light-500/30 dark:bg-blue-light-500/10 dark:text-blue-light-500',
}
</script>
