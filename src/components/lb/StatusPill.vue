<template>
  <span
    :class="`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-medium ${pad} ${TONE[tone]}`"
  >
    <span :class="`h-1.5 w-1.5 rounded-full ${DOT[tone]}`" />
    {{ label }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { CopyState, FineStatus, HoldStatus, LoanStatus, ReaderProfile } from '@/data/types'

type Tone = 'brand' | 'success' | 'warning' | 'error' | 'info' | 'gray'

const TONE: Record<Tone, string> = {
  brand: 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-400',
  success: 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500',
  warning: 'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-500',
  error: 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500',
  info: 'bg-blue-light-50 text-blue-light-700 dark:bg-blue-light-500/15 dark:text-blue-light-500',
  gray: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
}

const DOT: Record<Tone, string> = {
  brand: 'bg-brand-500',
  success: 'bg-success-500',
  warning: 'bg-warning-500',
  error: 'bg-error-500',
  info: 'bg-blue-light-500',
  gray: 'bg-gray-400',
}

const COPY_TONE: Record<CopyState, Tone> = {
  acervo: 'success',
  emprestado: 'warning',
  manutencao: 'info',
  extraviado: 'error',
}

const LOAN_TONE: Record<LoanStatus, Tone> = {
  ativo: 'success',
  devolvido: 'gray',
  atrasado: 'error',
}

const HOLD_TONE: Record<HoldStatus, Tone> = {
  fila: 'brand',
  disponivel: 'success',
  retirada: 'gray',
  expirada: 'warning',
  cancelada: 'gray',
}

const FINE_TONE: Record<FineStatus, Tone> = {
  aberta: 'error',
  paga: 'success',
  isenta: 'info',
}

const PROFILE_TONE: Record<ReaderProfile, Tone> = {
  aluno: 'brand',
  professor: 'info',
  comunidade: 'gray',
}

/** Um selo para cada vocabulário do domínio, com a mesma gramática visual. */
const props = withDefaults(
  defineProps<{
    kind: 'copy' | 'loan' | 'hold' | 'fine' | 'profile'
    value: string
    size?: 'sm' | 'md'
  }>(),
  { size: 'md' }
)

const { t } = useI18n()

const tone = computed<Tone>(() => {
  switch (props.kind) {
    case 'copy':
      return COPY_TONE[props.value as CopyState]
    case 'loan':
      return LOAN_TONE[props.value as LoanStatus]
    case 'hold':
      return HOLD_TONE[props.value as HoldStatus]
    case 'fine':
      return FINE_TONE[props.value as FineStatus]
    default:
      return PROFILE_TONE[props.value as ReaderProfile]
  }
})

const label = computed(() => {
  switch (props.kind) {
    case 'copy':
      return t(`copyState.${props.value}`)
    case 'loan':
      return t(`loanStatus.${props.value}`)
    case 'hold':
      return t(`holdStatus.${props.value}`)
    case 'fine':
      return t(`fineStatus.${props.value}`)
    default:
      return t(`profile.${props.value}`)
  }
})

const pad = computed(() => (props.size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'))
</script>
