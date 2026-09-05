<template>
  <p v-if="!ready.length && !queued.length && !closed.length" class="py-6 text-center text-sm text-muted">
    {{ emptyLabel ?? t('holds.empty') }}
  </p>

  <ul v-else class="divide-y divide-themed">
    <li v-for="row in rows" :key="row.hold.id" class="flex items-center gap-3 py-3">
      <span
        class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
        :class="
          row.position !== null
            ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-400'
            : row.hold.status === 'disponivel'
              ? 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500'
              : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
        "
      >
        <template v-if="row.position !== null">{{ row.position }}</template>
        <IconBase
          v-else
          :name="row.hold.status === 'disponivel' ? 'check' : 'minus'"
          :size="15"
          :stroke-width="2.6"
        />
      </span>

      <Avatar :src="readerOf(row.hold)?.avatar" :name="readerOf(row.hold)?.name" size="sm" />

      <div class="min-w-0 flex-1">
        <p class="truncate text-sm font-medium text-heading">{{ readerOf(row.hold)?.name ?? '—' }}</p>
        <p class="truncate text-xs text-muted">
          <template v-if="row.hold.status === 'disponivel' && row.hold.expiresAt">
            <span v-if="holdExpired(row.hold, now)" class="text-error-500">{{ t('holds.expiredToday') }}</span>
            <template v-else>
              {{ t('holds.expiresAt') }} {{ formatDate(row.hold.expiresAt, locale) }} ·
              {{ t('holds.expiresIn', { count: holdDaysLeft(row.hold, now) }, holdDaysLeft(row.hold, now)) }}
            </template>
          </template>
          <template v-else>{{ t('holds.createdAt') }} {{ formatDate(row.hold.createdAt, locale) }}</template>
        </p>
      </div>

      <StatusPill kind="hold" :value="row.hold.status" size="sm" />
      <div v-if="$slots.actions" class="shrink-0"><slot name="actions" :hold="row.hold" /></div>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Hold, Reader } from '@/data/types'
import { holdDaysLeft, holdExpired, readerById } from '@/data/query'
import { formatDate } from '@/lib/format'
import Avatar from '@/components/ui/Avatar.vue'
import IconBase from '@/components/ui/IconBase.vue'
import StatusPill from './StatusPill.vue'

const OPEN: Hold['status'][] = ['disponivel', 'fila']

/**
 * A fila de reserva da obra.
 *
 * A posição não é gravada: é o índice na ordem de `createdAt` entre as reservas
 * em `fila`. A reserva já separada no balcão aparece no topo, fora da
 * numeração, com o prazo de retirada e o aviso de vencimento.
 */
const props = withDefaults(
  defineProps<{
    /** Reservas da obra, já filtradas — a ordenação da fila é feita aqui. */
    holds: Hold[]
    readers: Reader[]
    now: number
    /** Mostra também retiradas, expiradas e canceladas. */
    showClosed?: boolean
    emptyLabel?: string
  }>(),
  { showClosed: false }
)

const { t, locale } = useI18n()

const ready = computed(() =>
  props.holds.filter((h) => h.status === 'disponivel').sort((a, b) => a.createdAt.localeCompare(b.createdAt))
)
const queued = computed(() =>
  props.holds.filter((h) => h.status === 'fila').sort((a, b) => a.createdAt.localeCompare(b.createdAt))
)
const closed = computed(() =>
  props.showClosed
    ? props.holds.filter((h) => !OPEN.includes(h.status)).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : []
)

const rows = computed<{ hold: Hold; position: number | null }[]>(() => [
  ...ready.value.map((hold) => ({ hold, position: null })),
  ...queued.value.map((hold, i) => ({ hold, position: i + 1 })),
  ...closed.value.map((hold) => ({ hold, position: null })),
])

function readerOf(hold: Hold) {
  return readerById(props.readers, hold.readerId)
}
</script>
