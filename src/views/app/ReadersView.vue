<template>
  <div>
    <PageHeader
      :title="t('readers.title')"
      :subtitle="t('readers.subtitle')"
      :crumbs="[{ label: t('appNav.dashboard'), href: '/app' }, { label: t('readers.title') }]"
    >
      <template #action>
        <button
          type="button"
          class="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
          @click="openNew"
        >
          <IconBase name="user-plus" :size="17" />
          {{ t('readers.new') }}
        </button>
      </template>
    </PageHeader>

    <FilterBar
      :search="term"
      :search-placeholder="t('circulation.readerPlaceholder')"
      @update:search="onSearch"
    >
      <FilterSelect :value="profile" @update:value="onProfile">
        <option value="">{{ t('readers.anyProfile') }}</option>
        <option v-for="p in PROFILES" :key="p" :value="p">{{ t(`profile.${p}`) }}</option>
      </FilterSelect>

      <label class="flex cursor-pointer items-center gap-2 text-sm text-body">
        <input
          type="checkbox"
          :checked="onlySuspended"
          class="h-4 w-4 rounded border-themed accent-brand-500"
          @change="onSuspended(($event.target as HTMLInputElement).checked)"
        />
        {{ t('readers.onlySuspended') }}
      </label>
    </FilterBar>

    <div class="surface-card overflow-hidden rounded-2xl border">
      <EmptyState v-if="rows.length === 0" icon="users" :title="t('common.noResults')" />

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[820px] text-sm">
          <thead>
            <tr class="border-b border-themed text-left text-xs uppercase tracking-wide text-muted">
              <th class="px-5 py-3 font-medium">{{ t('readers.colName') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('readers.colProfile') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('readers.colRegistration') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('readers.colInHand') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('readers.colDebt') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('readers.colStatus') }}</th>
              <th class="px-5 py-3 text-right font-medium">{{ t('common.actions') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-themed">
            <tr v-for="row in rows" :key="row.reader.id" class="hover:bg-gray-50 dark:hover:bg-gray-800/50">
              <td class="px-5 py-3">
                <button type="button" class="flex items-center gap-3 text-left" @click="detail = row.reader">
                  <Avatar :src="row.reader.avatar" :name="row.reader.name" size="sm" />
                  <span class="min-w-0">
                    <span class="block truncate font-medium text-heading">{{ row.reader.name }}</span>
                    <span class="block truncate text-xs text-muted">{{ row.reader.email }}</span>
                  </span>
                </button>
              </td>
              <td class="px-5 py-3"><StatusPill kind="profile" :value="row.reader.profile" size="sm" /></td>
              <td class="px-5 py-3 font-mono text-xs text-body">{{ row.reader.registration }}</td>
              <td class="px-5 py-3 text-body tabular-nums">
                {{ t('readers.inHandOf', { items: row.inHand, max: row.max }) }}
              </td>
              <td
                class="px-5 py-3 tabular-nums"
                :class="row.debt > 0 ? 'font-medium text-error-600 dark:text-error-500' : 'text-body'"
              >
                {{ formatCurrency(row.debt, locale) }}
              </td>
              <td class="px-5 py-3">
                <span
                  class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
                  :class="
                    row.reader.active
                      ? 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500'
                      : 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500'
                  "
                >
                  <span class="h-1.5 w-1.5 rounded-full" :class="row.reader.active ? 'bg-success-500' : 'bg-error-500'" />
                  {{ row.reader.active ? t('readers.active') : t('readers.suspended') }}
                </span>
              </td>
              <td class="px-5 py-3">
                <div class="flex items-center justify-end gap-1">
                  <button
                    type="button"
                    class="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-gray-100 hover:text-heading dark:hover:bg-gray-800"
                    :title="t('common.edit')"
                    @click="openEdit(row.reader)"
                  >
                    <IconBase name="edit" :size="16" />
                  </button>
                  <button
                    type="button"
                    class="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-gray-100 hover:text-heading dark:hover:bg-gray-800"
                    :title="row.reader.active ? t('readers.suspend') : t('readers.reactivate')"
                    @click="store.toggleReaderActive(row.reader.id)"
                  >
                    <IconBase :name="row.reader.active ? 'ban' : 'user-check'" :size="16" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="mt-6">
      <Pagination :page="page" :total-pages="totalPages" @change="page = $event" />
    </div>

    <!-- ---- Ficha do leitor ---- -->
    <Drawer :open="detail !== null" :title="t('readers.detailTitle')" :subtitle="detail?.name" @close="detail = null">
      <div v-if="detail" class="space-y-6">
        <div class="flex items-center gap-3">
          <Avatar :src="detail.avatar" :name="detail.name" size="lg" />
          <div class="min-w-0">
            <p class="truncate text-base font-semibold text-heading">{{ detail.name }}</p>
            <p class="truncate text-sm text-muted">{{ detail.email }}</p>
            <div class="mt-1.5 flex flex-wrap gap-2">
              <StatusPill kind="profile" :value="detail.profile" size="sm" />
              <span class="font-mono text-xs text-muted">{{ detail.registration }}</span>
            </div>
          </div>
        </div>

        <dl class="grid grid-cols-2 gap-4 rounded-xl border border-themed p-4 text-sm">
          <div>
            <dt class="text-xs uppercase tracking-wide text-muted">{{ t('readers.colInHand') }}</dt>
            <dd class="mt-1 font-medium text-heading">
              {{
                t('readers.inHandOf', {
                  items: detailLoans.length,
                  max: store.rules.term[detail.profile].maxItems,
                })
              }}
            </dd>
          </div>
          <div>
            <dt class="text-xs uppercase tracking-wide text-muted">{{ t('readers.colDebt') }}</dt>
            <dd class="mt-1 font-medium" :class="detailDebt > 0 ? 'text-error-600 dark:text-error-500' : 'text-heading'">
              {{ formatCurrency(detailDebt, locale) }}
            </dd>
          </div>
        </dl>

        <section>
          <h3 class="mb-3 text-sm font-semibold text-heading">{{ t('readers.loansOf') }}</h3>
          <p v-if="detailLoans.length === 0" class="text-sm text-muted">{{ t('circulation.noActiveLoans') }}</p>
          <ul v-else class="space-y-2">
            <li
              v-for="row in detailLoanRows"
              :key="row.loan.id"
              class="flex items-center gap-3 rounded-lg border border-themed px-3 py-2"
            >
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-medium text-heading">{{ row.work?.title ?? '—' }}</p>
                <p class="truncate font-mono text-xs text-muted">{{ row.copy?.tombo }}</p>
              </div>
              <DueBadge :loan="row.loan" :now="now" size="sm" />
            </li>
          </ul>
        </section>

        <section>
          <h3 class="mb-3 text-sm font-semibold text-heading">{{ t('readers.holdsOf') }}</h3>
          <p v-if="detailHolds.length === 0" class="text-sm text-muted">{{ t('shelf.holdsEmpty') }}</p>
          <ul v-else class="space-y-2">
            <li
              v-for="row in detailHoldRows"
              :key="row.hold.id"
              class="flex items-center gap-3 rounded-lg border border-themed px-3 py-2"
            >
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-medium text-heading">{{ row.work?.title ?? '—' }}</p>
                <p class="truncate text-xs text-muted">
                  {{ t('holds.createdAt') }} {{ formatDate(row.hold.createdAt, locale) }}
                </p>
              </div>
              <StatusPill kind="hold" :value="row.hold.status" size="sm" />
            </li>
          </ul>
        </section>
      </div>
    </Drawer>

    <!-- ---- Formulário ---- -->
    <ModalBase
      :open="modalOpen"
      :title="editing ? t('readers.edit') : t('readers.new')"
      size="lg"
      @close="modalOpen = false"
    >
      <form class="space-y-4 p-5" @submit="onSubmit">
        <div class="grid gap-4 sm:grid-cols-2">
          <FormField name="name" :label="t('readers.fields.name')" />
          <FormField name="email" type="email" :label="t('readers.fields.email')" />
          <FormField name="document" :label="t('readers.fields.document')" />
          <FormField name="registration" :label="t('readers.fields.registration')" />
          <FormField name="profile" as="select" :label="t('readers.fields.profile')" :hint="t('how.termsDesc')">
            <option v-for="p in PROFILES" :key="p" :value="p">
              {{ t(`profile.${p}`) }} —
              {{ t('common.daysCount', { count: store.rules.term[p].days }, store.rules.term[p].days) }}
            </option>
          </FormField>
        </div>

        <div class="flex justify-end gap-2 border-t border-themed pt-4">
          <button
            type="button"
            class="h-10 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            @click="modalOpen = false"
          >
            {{ t('common.cancel') }}
          </button>
          <button
            type="submit"
            class="h-10 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            {{ t('common.save') }}
          </button>
        </div>
      </form>
    </ModalBase>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/yup'
import * as Yup from 'yup'
import { usePageTitle } from '@/composables/usePageTitle'
import { useNow } from '@/composables/useNow'
import { useLibraryStore } from '@/stores/library'
import { useUiStore } from '@/stores/ui'
import type { Reader, ReaderProfile } from '@/data/types'
import { activeLoansOfReader, copyById, holdsOfReader, readerDebt, workById } from '@/data/query'
import { formatCurrency, formatDate } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader.vue'
import FilterBar from '@/components/ui/FilterBar.vue'
import FilterSelect from '@/components/ui/FilterSelect.vue'
import IconBase from '@/components/ui/IconBase.vue'
import Avatar from '@/components/ui/Avatar.vue'
import Drawer from '@/components/ui/Drawer.vue'
import ModalBase from '@/components/ui/ModalBase.vue'
import Pagination from '@/components/ui/Pagination.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import FormField from '@/components/ui/FormField.vue'
import StatusPill from '@/components/lb/StatusPill.vue'
import DueBadge from '@/components/lb/DueBadge.vue'

const PAGE_SIZE = 12
const PROFILES: ReaderProfile[] = ['aluno', 'professor', 'comunidade']

interface FormValues {
  name: string
  email: string
  document: string
  profile: ReaderProfile
  registration: string
}

const { t, locale } = useI18n()
const now = useNow()
usePageTitle(() => t('readers.title'))

const store = useLibraryStore()
const ui = useUiStore()

const term = ref('')
const profile = ref('')
const onlySuspended = ref(false)
const page = ref(1)
const detail = ref<Reader | null>(null)
const editing = ref<Reader | null>(null)
const modalOpen = ref(false)

const filtered = computed(() => {
  const q = term.value.trim().toLowerCase()
  return store.readers.filter((reader) => {
    if (profile.value && reader.profile !== profile.value) return false
    if (onlySuspended.value && reader.active) return false
    if (!q) return true
    return (
      reader.name.toLowerCase().includes(q) ||
      reader.email.toLowerCase().includes(q) ||
      reader.registration.toLowerCase().includes(q)
    )
  })
})

const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / PAGE_SIZE)))

const rows = computed(() =>
  filtered.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE).map((reader) => ({
    reader,
    inHand: activeLoansOfReader(store.loans, reader.id).length,
    max: store.rules.term[reader.profile].maxItems,
    debt: readerDebt(
      store.loans,
      store.copies,
      store.works,
      store.readers,
      store.fines,
      store.rules,
      reader.id,
      now.value
    ),
  }))
)

function onSearch(value: string) {
  term.value = value
  page.value = 1
}
function onProfile(value: string) {
  profile.value = value
  page.value = 1
}
function onSuspended(value: boolean) {
  onlySuspended.value = value
  page.value = 1
}

// ---- Ficha ------------------------------------------------------------
const detailLoans = computed(() => (detail.value ? activeLoansOfReader(store.loans, detail.value.id) : []))
const detailHolds = computed(() =>
  detail.value
    ? holdsOfReader(store.holds, detail.value.id).filter((h) => h.status === 'fila' || h.status === 'disponivel')
    : []
)
const detailDebt = computed(() =>
  detail.value
    ? readerDebt(
        store.loans,
        store.copies,
        store.works,
        store.readers,
        store.fines,
        store.rules,
        detail.value.id,
        now.value
      )
    : 0
)

const detailLoanRows = computed(() =>
  detailLoans.value.map((loan) => {
    const copy = copyById(store.copies, loan.copyId)
    return { loan, copy, work: copy ? workById(store.works, copy.workId) : undefined }
  })
)

const detailHoldRows = computed(() =>
  detailHolds.value.map((hold) => ({ hold, work: workById(store.works, hold.workId) }))
)

// ---- Formulário -------------------------------------------------------
const schema = toTypedSchema(
  Yup.object({
    name: Yup.string().required(),
    email: Yup.string().email().required(),
  })
)

function initialValues(reader: Reader | null): FormValues {
  return {
    name: reader?.name ?? '',
    email: reader?.email ?? '',
    document: reader?.document ?? '',
    profile: reader?.profile ?? 'comunidade',
    registration: reader?.registration ?? '',
  }
}

const { handleSubmit, resetForm } = useForm<FormValues>({
  validationSchema: schema,
  initialValues: initialValues(null),
})

function openNew() {
  editing.value = null
  resetForm({ values: initialValues(null) })
  modalOpen.value = true
}

function openEdit(reader: Reader) {
  editing.value = reader
  resetForm({ values: initialValues(reader) })
  modalOpen.value = true
}

const onSubmit = handleSubmit((values) => {
  store.saveReader({ id: editing.value?.id, ...values })
  modalOpen.value = false
  ui.notifySuccess(t('readers.saved'))
})
</script>
