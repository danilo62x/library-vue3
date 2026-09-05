<template>
  <div>
    <PageHeader
      :title="t('collection.title')"
      :subtitle="t('collection.subtitle')"
      :crumbs="[{ label: t('appNav.dashboard'), href: '/app' }, { label: t('collection.title') }]"
    >
      <template #action>
        <button
          type="button"
          class="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
          @click="openNew"
        >
          <IconBase name="plus" :size="17" />
          {{ t('collection.newWork') }}
        </button>
      </template>
    </PageHeader>

    <FilterBar :search="term" :search-placeholder="t('catalog.placeholder')" @update:search="onSearch">
      <FilterSelect :value="subjectId" @update:value="onSubject">
        <option value="">{{ t('catalog.anySubject') }}</option>
        <option v-for="subject in store.subjects" :key="subject.id" :value="subject.id">{{ subject.name }}</option>
      </FilterSelect>
    </FilterBar>

    <div class="surface-card overflow-hidden rounded-2xl border">
      <EmptyState v-if="rows.length === 0" icon="book" :title="t('catalog.empty')" :description="t('catalog.emptyDesc')" />

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[880px] text-sm">
          <thead>
            <tr class="border-b border-themed text-left text-xs uppercase tracking-wide text-muted">
              <th class="px-5 py-3 font-medium">{{ t('collection.colTitle') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('collection.colSubjects') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('collection.colYear') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('collection.colCopies') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('collection.colAvailable') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('collection.colValue') }}</th>
              <th class="px-5 py-3 text-right font-medium">{{ t('common.actions') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-themed">
            <tr v-for="row in rows" :key="row.work.id" class="hover:bg-gray-50 dark:hover:bg-gray-800/50">
              <td class="px-5 py-3">
                <RouterLink
                  :to="`/app/obra/${row.work.id}`"
                  class="block max-w-xs truncate font-medium text-heading hover:text-brand-600 dark:hover:text-brand-400"
                >
                  {{ row.work.title }}
                </RouterLink>
                <p class="max-w-xs truncate text-xs text-muted">{{ row.work.authors.join(', ') }}</p>
                <p class="font-mono text-[11px] text-muted">{{ row.work.isbn }}</p>
              </td>
              <td class="px-5 py-3">
                <div class="flex flex-wrap gap-1">
                  <template v-for="id in row.work.subjectIds" :key="id">
                    <span
                      v-if="subjectOf(id)"
                      class="rounded-full px-2 py-0.5 text-[11px] font-medium"
                      :style="{ backgroundColor: `${subjectOf(id)!.color}1f`, color: subjectOf(id)!.color }"
                    >
                      {{ subjectOf(id)!.name }}
                    </span>
                  </template>
                </div>
              </td>
              <td class="px-5 py-3 text-body">{{ row.work.year }}</td>
              <td class="px-5 py-3 text-body tabular-nums">{{ formatNumber(row.info.total, locale) }}</td>
              <td class="px-5 py-3"><AvailabilityPill :info="row.info" size="sm" /></td>
              <td class="px-5 py-3 text-body tabular-nums">
                {{ formatCurrency(row.work.replacementValue, locale) }}
              </td>
              <td class="px-5 py-3">
                <div class="flex items-center justify-end gap-1">
                  <RouterLink
                    :to="`/app/obra/${row.work.id}`"
                    class="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-gray-100 hover:text-heading dark:hover:bg-gray-800"
                    :title="t('common.details')"
                  >
                    <IconBase name="eye" :size="16" />
                  </RouterLink>
                  <button
                    type="button"
                    class="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-gray-100 hover:text-heading dark:hover:bg-gray-800"
                    :title="t('common.edit')"
                    @click="openEdit(row.work)"
                  >
                    <IconBase name="edit" :size="16" />
                  </button>
                  <button
                    type="button"
                    class="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-error-50 hover:text-error-500 dark:hover:bg-error-500/10"
                    :title="t('common.remove')"
                    @click="handleRemove(row.work)"
                  >
                    <IconBase name="trash" :size="16" />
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

    <ModalBase
      :open="modalOpen"
      :title="editing ? t('collection.editWork') : t('collection.newWork')"
      size="xl"
      @close="modalOpen = false"
    >
      <form class="space-y-4 p-5" @submit="onSubmit">
        <div class="grid gap-4 sm:grid-cols-2">
          <FormField name="title" :label="t('collection.fields.title')" />
          <FormField name="subtitle" :label="t('collection.fields.subtitle')" />
          <FormField name="isbn" :label="t('collection.fields.isbn')" />
          <FormField name="authors" :label="t('collection.fields.authors')" />
          <FormField name="publisher" :label="t('collection.fields.publisher')" />
          <FormField name="edition" :label="t('collection.fields.edition')" />
          <FormField name="year" type="number" :label="t('collection.fields.year')" />
          <FormField name="pages" type="number" :label="t('collection.fields.pages')" />
          <FormField name="language" as="select" :label="t('collection.fields.language')">
            <option value="pt-BR">pt-BR</option>
            <option value="en">en</option>
            <option value="es">es</option>
          </FormField>
          <FormField name="subjectId" as="select" :label="t('collection.fields.subjects')">
            <option v-for="subject in store.subjects" :key="subject.id" :value="subject.id">
              {{ subject.name }}
            </option>
          </FormField>
          <FormField
            name="replacementValue"
            type="number"
            :label="t('collection.fields.replacementValue')"
            :hint="t('work.replacementHint')"
          />
        </div>

        <FormField name="synopsis" as="textarea" :rows="4" :label="t('collection.fields.synopsis')" />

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
import { useLibraryStore } from '@/stores/library'
import { useUiStore } from '@/stores/ui'
import type { Work } from '@/data/types'
import { availabilityOf, searchWorks, subjectById } from '@/data/query'
import { formatCurrency, formatNumber } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader.vue'
import FilterBar from '@/components/ui/FilterBar.vue'
import FilterSelect from '@/components/ui/FilterSelect.vue'
import IconBase from '@/components/ui/IconBase.vue'
import ModalBase from '@/components/ui/ModalBase.vue'
import Pagination from '@/components/ui/Pagination.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import FormField from '@/components/ui/FormField.vue'
import AvailabilityPill from '@/components/lb/AvailabilityPill.vue'

const PAGE_SIZE = 12

interface FormValues {
  isbn: string
  title: string
  subtitle: string
  authors: string
  publisher: string
  year: number
  edition: string
  language: string
  pages: number
  synopsis: string
  subjectId: number
  replacementValue: number
}

const { t, locale } = useI18n()
usePageTitle(() => t('collection.title'))

const store = useLibraryStore()
const ui = useUiStore()

const term = ref('')
const subjectId = ref('')
const page = ref(1)
const editing = ref<Work | null>(null)
const modalOpen = ref(false)

const filtered = computed(() => {
  let list = searchWorks(store.works, term.value)
  if (subjectId.value) list = list.filter((w) => w.subjectIds.includes(Number(subjectId.value)))
  return list.slice().sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'))
})

const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / PAGE_SIZE)))
const rows = computed(() =>
  filtered.value
    .slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE)
    .map((work) => ({ work, info: availabilityOf(store.copies, store.loans, work.id) }))
)

function subjectOf(id: number) {
  return subjectById(store.subjects, id)
}

function onSearch(value: string) {
  term.value = value
  page.value = 1
}

function onSubject(value: string) {
  subjectId.value = value
  page.value = 1
}

// ---- Formulário -------------------------------------------------------
const schema = toTypedSchema(
  Yup.object({
    title: Yup.string().required(),
    isbn: Yup.string().required(),
    authors: Yup.string().required(),
    year: Yup.number().min(1400).max(2100).required(),
    pages: Yup.number().min(1).required(),
    replacementValue: Yup.number().min(0).required(),
  })
)

function initialValues(work: Work | null): FormValues {
  return {
    isbn: work?.isbn ?? '',
    title: work?.title ?? '',
    subtitle: work?.subtitle ?? '',
    authors: work?.authors.join(', ') ?? '',
    publisher: work?.publisher ?? '',
    year: work?.year ?? new Date().getFullYear(),
    edition: work?.edition ?? '1ª edição',
    language: work?.language ?? 'pt-BR',
    pages: work?.pages ?? 200,
    synopsis: work?.synopsis ?? '',
    subjectId: work?.subjectIds[0] ?? store.subjects[0]?.id ?? 1,
    replacementValue: work?.replacementValue ?? 80,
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

function openEdit(work: Work) {
  editing.value = work
  resetForm({ values: initialValues(work) })
  modalOpen.value = true
}

const onSubmit = handleSubmit((values) => {
  store.saveWork({
    id: editing.value?.id,
    isbn: values.isbn,
    title: values.title,
    subtitle: values.subtitle,
    authors: values.authors
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean),
    publisher: values.publisher,
    year: Number(values.year),
    edition: values.edition,
    language: values.language,
    pages: Number(values.pages),
    synopsis: values.synopsis,
    subjectIds: [Number(values.subjectId)],
    replacementValue: Number(values.replacementValue),
  })
  modalOpen.value = false
  ui.notifySuccess(t('collection.saved'))
})

function handleRemove(work: Work) {
  if (!window.confirm(t('collection.removeConfirm'))) return
  store.removeWork(work.id)
  ui.notifySuccess(t('collection.removed'))
}
</script>
