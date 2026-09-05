<template>
  <div class="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
    <header class="mb-6">
      <h1 class="text-2xl font-bold text-heading sm:text-title-sm">{{ t('catalog.title') }}</h1>
      <p class="mt-1 text-sm text-muted">{{ t('catalog.subtitle') }}</p>
    </header>

    <FilterBar
      :search="filters.term"
      :search-placeholder="t('catalog.placeholder')"
      @update:search="update({ term: $event })"
    >
      <FilterSelect
        :value="filters.subjectId ? String(filters.subjectId) : ''"
        @update:value="update({ subjectId: $event ? Number($event) : null })"
      >
        <option value="">{{ t('catalog.anySubject') }}</option>
        <option v-for="subject in store.subjects" :key="subject.id" :value="subject.id">{{ subject.name }}</option>
      </FilterSelect>

      <FilterSelect :value="filters.language" @update:value="update({ language: $event })">
        <option value="">{{ t('catalog.anyLanguage') }}</option>
        <option v-for="code in languages" :key="code" :value="code">{{ code }}</option>
      </FilterSelect>

      <FilterSelect :value="filters.year" @update:value="update({ year: $event })">
        <option value="">{{ t('catalog.anyYear') }}</option>
        <option v-for="range in YEAR_RANGES" :key="range.value" :value="range.value">{{ range.label }}</option>
      </FilterSelect>

      <FilterSelect
        :value="filters.sort"
        :label="t('common.sortBy')"
        @update:value="update({ sort: $event as CatalogSort })"
      >
        <option v-for="sort in SORTS" :key="sort" :value="sort">{{ t(`catalog.sort.${sort}`) }}</option>
      </FilterSelect>

      <label class="flex cursor-pointer items-center gap-2 text-sm text-body">
        <input
          type="checkbox"
          :checked="filters.onlyAvailable"
          class="h-4 w-4 rounded border-themed accent-brand-500"
          @change="update({ onlyAvailable: ($event.target as HTMLInputElement).checked })"
        />
        {{ t('catalog.onlyAvailable') }}
      </label>

      <template #action>
        <div class="flex items-center gap-2">
          <div class="inline-flex overflow-hidden rounded-lg border border-themed">
            <button
              v-for="mode in VIEWS"
              :key="mode"
              type="button"
              :aria-label="t(`common.${mode}`)"
              class="flex h-9 w-9 items-center justify-center transition"
              :class="ui.catalogView === mode ? 'bg-brand-500 text-white' : 'text-muted hover:text-heading'"
              @click="ui.setCatalogView(mode)"
            >
              <IconBase :name="mode === 'grid' ? 'grid' : 'list'" :size="16" />
            </button>
          </div>
          <button
            v-if="hasFilters"
            type="button"
            class="h-9 rounded-lg border border-themed px-3 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            @click="clear"
          >
            {{ t('common.clearFilters') }}
          </button>
        </div>
      </template>
    </FilterBar>

    <p class="mb-4 text-sm text-muted">{{ t('catalog.found', { count: results.length }, results.length) }}</p>

    <EmptyState
      v-if="pageItems.length === 0"
      icon="book"
      :title="t('catalog.empty')"
      :description="t('catalog.emptyDesc')"
    >
      <template #action>
        <button
          type="button"
          class="rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-600"
          @click="clear"
        >
          {{ t('common.clearFilters') }}
        </button>
      </template>
    </EmptyState>

    <template v-else>
      <div
        :class="
          ui.catalogView === 'grid'
            ? 'grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6'
            : 'grid gap-3'
        "
      >
        <WorkCard
          v-for="work in pageItems"
          :key="work.id"
          :work="work"
          :copies="store.copies"
          :loans="store.loans"
          :subjects="store.subjects"
          :view="ui.catalogView"
        />
      </div>

      <div class="mt-10">
        <Pagination :page="page" :total-pages="totalPages" @change="page = $event" />
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useLibraryStore } from '@/stores/library'
import { useUiStore } from '@/stores/ui'
import { EMPTY_FILTERS, filterWorks, subjectBySlug, type CatalogFilters, type CatalogSort } from '@/data/query'
import IconBase from '@/components/ui/IconBase.vue'
import FilterBar from '@/components/ui/FilterBar.vue'
import FilterSelect from '@/components/ui/FilterSelect.vue'
import Pagination from '@/components/ui/Pagination.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import WorkCard from '@/components/lb/WorkCard.vue'

const PAGE_SIZE = 12

const YEAR_RANGES = [
  { value: '2020-2026', label: '2020 — 2026' },
  { value: '2013-2019', label: '2013 — 2019' },
  { value: '2005-2012', label: '2005 — 2012' },
]

const SORTS: CatalogSort[] = ['recent', 'title', 'author', 'year', 'popular']
const VIEWS = ['grid', 'list'] as const

const { t } = useI18n()
usePageTitle(() => t('catalog.title'))

const store = useLibraryStore()
const ui = useUiStore()
const route = useRoute()
const router = useRouter()

const filters = reactive<CatalogFilters>({ ...EMPTY_FILTERS })
const page = ref(1)

// A URL manda: /acervo?q=...&assunto=...&ordem=...
watch(
  () => [route.query.q, route.query.assunto, route.query.ordem],
  () => {
    const subject = route.query.assunto as string | undefined
    filters.term = (route.query.q as string) ?? ''
    filters.subjectId = subject ? (subjectBySlug(store.subjects, subject)?.id ?? null) : null
    filters.sort = ((route.query.ordem as CatalogSort) ?? filters.sort) as CatalogSort
    page.value = 1
  },
  { immediate: true }
)

const languages = computed(() => Array.from(new Set(store.works.map((w) => w.language))).sort())

const results = computed(() => filterWorks(store.works, store.copies, store.loans, filters))

const totalPages = computed(() => Math.max(1, Math.ceil(results.value.length / PAGE_SIZE)))
const pageItems = computed(() => results.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE))

const hasFilters = computed(
  () => filters.term || filters.subjectId || filters.language || filters.year || filters.onlyAvailable
)

function update(patch: Partial<CatalogFilters>) {
  Object.assign(filters, patch)
  page.value = 1
}

function clear() {
  Object.assign(filters, EMPTY_FILTERS)
  router.replace({ query: {} })
  page.value = 1
}
</script>
