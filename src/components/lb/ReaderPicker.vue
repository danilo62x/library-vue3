<template>
  <div
    v-if="modelValue"
    class="flex items-center gap-3 rounded-xl border border-brand-300 bg-brand-25 p-4 dark:border-brand-500/40 dark:bg-brand-500/10"
  >
    <Avatar :src="modelValue.avatar" :name="modelValue.name" size="md" />
    <div class="min-w-0 flex-1">
      <p class="truncate text-sm font-semibold text-heading">{{ modelValue.name }}</p>
      <p class="truncate text-xs text-muted">
        {{ modelValue.registration }} ·
        {{ t('circulation.inHand', { items: selectedInHand, max: selectedMax }) }}
      </p>
    </div>
    <StatusPill kind="profile" :value="modelValue.profile" size="sm" />
    <button
      type="button"
      class="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:text-heading"
      :aria-label="t('common.remove')"
      @click="emit('update:modelValue', null)"
    >
      <IconBase name="x" :size="16" />
    </button>
  </div>

  <div v-else>
    <div class="relative">
      <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
        <IconBase name="search" :size="16" />
      </span>
      <input
        v-model="term"
        :placeholder="t('circulation.readerPlaceholder')"
        class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent pl-9 pr-3 text-sm text-body"
      />
    </div>

    <ul v-if="term.trim()" class="mt-2 divide-y divide-themed overflow-hidden rounded-xl border border-themed">
      <li v-for="reader in results" :key="reader.id">
        <button
          type="button"
          class="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-gray-50 dark:hover:bg-gray-800"
          @click="pick(reader)"
        >
          <Avatar :src="reader.avatar" :name="reader.name" size="sm" />
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-medium text-heading">{{ reader.name }}</p>
            <p class="truncate text-xs text-muted">
              {{ reader.registration }} ·
              {{ t('circulation.inHand', { items: inHandOf(reader), max: maxOf(reader) }) }}
            </p>
          </div>
          <span
            v-if="!reader.active"
            class="rounded-full bg-error-50 px-2 py-0.5 text-[11px] font-medium text-error-600 dark:bg-error-500/15 dark:text-error-500"
          >
            {{ t('readers.suspended') }}
          </span>
          <StatusPill kind="profile" :value="reader.profile" size="sm" />
        </button>
      </li>
      <li v-if="!results.length" class="px-4 py-6 text-center text-sm text-muted">
        {{ t('circulation.noReader') }}
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Loan, Reader, Rules } from '@/data/types'
import { activeLoansOfReader } from '@/data/query'
import Avatar from '@/components/ui/Avatar.vue'
import IconBase from '@/components/ui/IconBase.vue'
import StatusPill from './StatusPill.vue'

/**
 * Busca de leitor no balcão.
 *
 * Cada resultado já mostra o que decide o empréstimo: o perfil (que define
 * prazo e limite), quantos itens a pessoa tem em mãos contra o máximo do
 * perfil, e se o cadastro está suspenso.
 */
const props = withDefaults(
  defineProps<{
    readers: Reader[]
    loans: Loan[]
    rules: Rules
    modelValue: Reader | null
    limit?: number
  }>(),
  { limit: 6 }
)

const emit = defineEmits<{ (e: 'update:modelValue', reader: Reader | null): void }>()

const { t } = useI18n()
const term = ref('')

const results = computed(() => {
  const q = term.value.trim().toLowerCase()
  if (!q) return []
  return props.readers
    .filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.registration.toLowerCase().includes(q)
    )
    .slice(0, props.limit)
})

const selectedInHand = computed(() =>
  props.modelValue ? activeLoansOfReader(props.loans, props.modelValue.id).length : 0
)
const selectedMax = computed(() => (props.modelValue ? props.rules.term[props.modelValue.profile].maxItems : 0))

function inHandOf(reader: Reader) {
  return activeLoansOfReader(props.loans, reader.id).length
}
function maxOf(reader: Reader) {
  return props.rules.term[reader.profile].maxItems
}

function pick(reader: Reader) {
  emit('update:modelValue', reader)
  term.value = ''
}
</script>
