<template>
  <component
    :is="onSelect ? 'button' : 'div'"
    :type="onSelect ? 'button' : undefined"
    :class="[
      'flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition',
      selected ? 'border-brand-500 bg-brand-25 dark:bg-brand-500/10' : 'border-themed',
      onSelect ? 'hover:border-brand-300' : '',
    ]"
    @click="onSelect?.(copy)"
  >
    <span
      class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-muted dark:bg-gray-800"
    >
      <IconBase name="barcode" :size="18" />
    </span>

    <div class="min-w-0 flex-1">
      <p class="flex flex-wrap items-center gap-x-2 text-sm font-semibold text-heading">
        <span class="font-mono">{{ copy.tombo }}</span>
        <span class="text-xs font-normal text-muted">{{ copy.shelf }}</span>
      </p>
      <p class="mt-0.5 truncate text-xs text-muted">
        <template v-if="holder && loan">
          {{ holder.name }} · {{ t('due.dueAt') }} {{ formatDate(loan.dueAt, locale) }}
        </template>
        <template v-else-if="copy.note">{{ copy.note }}</template>
        <template v-else>{{ t('work.acquiredAt') }} {{ formatDate(copy.acquiredAt, locale) }}</template>
      </p>
    </div>

    <StatusPill kind="copy" :value="state" size="sm" />
    <div v-if="$slots.actions" class="shrink-0"><slot name="actions" /></div>
  </component>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Copy, Loan, Reader } from '@/data/types'
import { activeLoanOfCopy, copyStateOf, readerById } from '@/data/query'
import { formatDate } from '@/lib/format'
import IconBase from '@/components/ui/IconBase.vue'
import StatusPill from './StatusPill.vue'

/**
 * Uma linha da lista de exemplares: tombo, localização e situação.
 *
 * A situação exibida é `copyStateOf`, que combina o estado do objeto com o
 * empréstimo ativo — um exemplar marcado "no acervo" mas com empréstimo em
 * aberto aparece como emprestado, e é quem está com ele que a linha mostra.
 */
const props = defineProps<{
  copy: Copy
  loans: Loan[]
  readers?: Reader[]
  selected?: boolean
  onSelect?: (copy: Copy) => void
}>()

const { t, locale } = useI18n()

const state = computed(() => copyStateOf(props.copy, props.loans))
const loan = computed(() => activeLoanOfCopy(props.loans, props.copy.id))
const holder = computed(() =>
  loan.value && props.readers ? readerById(props.readers, loan.value.readerId) : undefined
)
</script>
