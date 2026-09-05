<template>
  <div>
    <form class="flex flex-col gap-2 sm:flex-row" @submit.prevent="submit(value)">
      <div class="relative flex-1">
        <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
          <IconBase name="barcode" :size="18" />
        </span>
        <input
          ref="inputRef"
          v-model="value"
          :placeholder="placeholder ?? t('circulation.scanPlaceholder')"
          class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent pl-10 pr-3 font-mono text-sm text-body"
          @input="error = ''"
        />
      </div>
      <div class="flex gap-2">
        <button
          type="submit"
          class="flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          <IconBase name="check" :size="16" />
          {{ t('common.confirm') }}
        </button>
        <button
          type="button"
          class="flex h-11 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
          @click="simulate"
        >
          <IconBase name="zap" :size="16" />
          {{ t('circulation.scanSimulate') }}
        </button>
      </div>
    </form>

    <p v-if="error" class="mt-2 text-xs text-error-500">{{ error }}</p>
    <p v-else class="mt-2 text-xs text-muted">{{ t('circulation.scanHint') }}</p>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Copy } from '@/data/types'
import { copyByTombo } from '@/data/query'
import IconBase from '@/components/ui/IconBase.vue'

/**
 * O campo de tombo do balcão, com leitura simulada.
 *
 * O leitor de código de barras de uma biblioteca digita o tombo e dá Enter —
 * é exatamente o que este campo faz. O botão "simular leitura" sorteia um
 * tombo plausível para a aba atual, para a demonstração não exigir que
 * ninguém decore um número.
 */
const props = withDefaults(
  defineProps<{
    copies: Copy[]
    /** Tombos que a aba atual aceita — usado para sugerir uma leitura plausível. */
    suggestFrom?: Copy[]
    placeholder?: string
    autofocus?: boolean
  }>(),
  { autofocus: false }
)

/** Emitido quando um tombo válido é lido. */
const emit = defineEmits<{ (e: 'read', copy: Copy): void }>()

const { t } = useI18n()
const value = ref('')
const error = ref('')
const inputRef = ref<HTMLInputElement | null>(null)

onMounted(() => {
  if (props.autofocus) inputRef.value?.focus()
})

function submit(raw: string) {
  const tombo = raw.trim()
  if (!tombo) return
  const copy = copyByTombo(props.copies, tombo)
  if (!copy) {
    error.value = t('circulation.scanNotFound', { tombo })
    return
  }
  error.value = ''
  value.value = ''
  emit('read', copy)
}

function simulate() {
  const pool = props.suggestFrom && props.suggestFrom.length ? props.suggestFrom : props.copies
  if (!pool.length) return
  // Sem aleatoriedade real: gira pela lista a partir do relógio, para a
  // demonstração variar sem depender de um sorteio escondido.
  const copy = pool[Math.floor(Date.now() / 1000) % pool.length]
  value.value = copy.tombo
  submit(copy.tombo)
}
</script>
