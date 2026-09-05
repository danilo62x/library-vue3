<template>
  <div>
    <!-- ---- Busca em destaque ---- -->
    <section class="relative isolate overflow-hidden border-b border-themed">
      <div class="absolute inset-0">
        <img :src="lbImage('hero-biblioteca', 1600, 900)" alt="" class="h-full w-full object-cover" />
        <div class="absolute inset-0 bg-gray-900/80 backdrop-blur-sm" />
      </div>

      <div class="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div class="max-w-3xl">
          <p
            class="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur"
          >
            <IconBase name="library" :size="13" />
            {{ t('home.hero.eyebrow') }}
          </p>
          <h1 class="mt-5 text-3xl font-bold text-white sm:text-title-md lg:text-title-lg">
            {{ t('home.hero.title') }}
          </h1>
          <p class="mt-4 max-w-2xl text-base text-white/80">{{ t('home.hero.subtitle') }}</p>

          <form class="mt-8 flex flex-col gap-3 sm:flex-row" @submit.prevent="submitSearch">
            <div class="relative flex-1">
              <span class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                <IconBase name="search" :size="20" />
              </span>
              <input
                v-model="term"
                :placeholder="t('home.hero.placeholder')"
                :aria-label="t('common.search')"
                class="focus-ring h-13 w-full rounded-xl border border-white/20 bg-white/95 py-3.5 pl-12 pr-4 text-sm text-gray-900 placeholder:text-gray-500 dark:bg-gray-dark/95 dark:text-white"
              />
            </div>
            <button
              type="submit"
              class="flex h-13 items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              <IconBase name="search" :size="17" />
              {{ t('home.hero.cta') }}
            </button>
          </form>

          <div class="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/70">
            <RouterLink to="/acervo" class="inline-flex items-center gap-1.5 hover:text-white">
              <IconBase name="filter" :size="15" />
              {{ t('home.hero.advanced') }}
            </RouterLink>
            <RouterLink to="/como-funciona" class="inline-flex items-center gap-1.5 hover:text-white">
              <IconBase name="help" :size="15" />
              {{ t('home.hero.secondary') }}
            </RouterLink>
          </div>
        </div>

        <dl class="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div
            v-for="stat in stats"
            :key="stat.label"
            class="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur"
          >
            <dt class="flex items-center gap-2 text-xs text-white/70">
              <IconBase :name="stat.icon" :size="15" />
              {{ stat.label }}
            </dt>
            <dd class="mt-2 text-2xl font-bold text-white">{{ stat.value }}</dd>
          </div>
        </dl>
      </div>
    </section>

    <!-- ---- Novidades ---- -->
    <section class="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div class="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 class="text-xl font-bold text-heading sm:text-title-sm">{{ t('home.newArrivals') }}</h2>
          <p class="mt-1 text-sm text-muted">{{ t('home.newArrivalsDesc') }}</p>
        </div>
        <RouterLink
          to="/acervo?ordem=recent"
          class="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400"
        >
          {{ t('common.viewAll') }}
          <IconBase name="arrow-right" :size="16" />
        </RouterLink>
      </div>

      <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <WorkCard
          v-for="work in arrivals"
          :key="work.id"
          :work="work"
          :copies="store.copies"
          :loans="store.loans"
          :subjects="store.subjects"
        />
      </div>
    </section>

    <!-- ---- Mais emprestados ---- -->
    <section class="border-y border-themed bg-gray-50 py-14 dark:bg-gray-900/40">
      <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div class="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 class="text-xl font-bold text-heading sm:text-title-sm">{{ t('home.mostBorrowed') }}</h2>
            <p class="mt-1 text-sm text-muted">{{ t('home.mostBorrowedDesc') }}</p>
          </div>
          <RouterLink
            to="/acervo?ordem=popular"
            class="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400"
          >
            {{ t('common.viewAll') }}
            <IconBase name="arrow-right" :size="16" />
          </RouterLink>
        </div>

        <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <WorkCard
            v-for="row in popular"
            :key="row.work.id"
            :work="row.work"
            :copies="store.copies"
            :loans="store.loans"
            :subjects="store.subjects"
            view="list"
            :footer="t('home.borrowedTimes', { count: row.count }, row.count)"
          />
        </div>
      </div>
    </section>

    <!-- ---- Coleções ---- -->
    <section class="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div class="mb-6">
        <h2 class="text-xl font-bold text-heading sm:text-title-sm">{{ t('home.subjects') }}</h2>
        <p class="mt-1 text-sm text-muted">{{ t('home.subjectsDesc') }}</p>
      </div>

      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <RouterLink
          v-for="subject in store.subjects"
          :key="subject.id"
          :to="`/acervo?assunto=${subject.slug}`"
          class="surface-card group flex items-center gap-3 rounded-xl border p-4 transition hover:shadow-theme-md"
        >
          <span
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
            :style="{ backgroundColor: `${subject.color}1f`, color: subject.color }"
          >
            <IconBase :name="subject.icon" :size="20" />
          </span>
          <div class="min-w-0">
            <p
              class="truncate text-sm font-semibold text-heading group-hover:text-brand-600 dark:group-hover:text-brand-400"
            >
              {{ subject.name }}
            </p>
            <p class="text-xs text-muted">
              {{ t('common.worksCount', { count: countOf(subject.id) }, countOf(subject.id)) }}
            </p>
          </div>
        </RouterLink>
      </div>
    </section>

    <!-- ---- Horário e unidades ---- -->
    <section class="border-t border-themed bg-gray-50 py-14 dark:bg-gray-900/40">
      <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div class="mb-6">
          <h2 class="text-xl font-bold text-heading sm:text-title-sm">{{ t('home.hours') }}</h2>
          <p class="mt-1 text-sm text-muted">{{ t('home.hoursDesc') }}</p>
        </div>

        <div class="grid gap-5 md:grid-cols-3">
          <article v-for="branch in store.branches" :key="branch.id" class="surface-card overflow-hidden rounded-2xl border">
            <img :src="lbImage(branch.coverSeed, 640, 320)" alt="" loading="lazy" class="h-36 w-full object-cover" />
            <div class="p-5">
              <h3 class="text-base font-semibold text-heading">{{ branch.name }}</h3>
              <p class="mt-1 flex items-start gap-1.5 text-sm text-muted">
                <IconBase name="map-pin" :size="15" class-name="mt-0.5" />
                {{ branch.address }}
              </p>
              <dl class="mt-4 space-y-2 border-t border-themed pt-3 text-sm">
                <div class="flex items-center justify-between gap-3">
                  <dt class="text-muted">{{ t('home.weekdays') }}</dt>
                  <dd class="font-medium text-heading">{{ branch.weekdays }}</dd>
                </div>
                <div class="flex items-center justify-between gap-3">
                  <dt class="text-muted">{{ t('home.saturday') }}</dt>
                  <dd class="font-medium text-heading">{{ branch.saturday }}</dd>
                </div>
                <div class="flex items-center justify-between gap-3">
                  <dt class="text-muted"><IconBase name="phone" :size="14" class-name="inline" /></dt>
                  <dd class="font-medium text-heading">{{ branch.phone }}</dd>
                </div>
              </dl>
            </div>
          </article>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useNow } from '@/composables/useNow'
import { useLibraryStore } from '@/stores/library'
import { lbImage } from '@/data/mock'
import { activeLoans, mostBorrowed, newArrivals, worksOfSubject } from '@/data/query'
import { formatNumber } from '@/lib/format'
import IconBase from '@/components/ui/IconBase.vue'
import WorkCard from '@/components/lb/WorkCard.vue'

const { t, locale } = useI18n()
const router = useRouter()
const store = useLibraryStore()
usePageTitle()
useNow()

const term = ref('')

const arrivals = computed(() => newArrivals(store.works, 6))
const popular = computed(() => mostBorrowed(store.works, store.loans, store.copies, 6))
const out = computed(() => activeLoans(store.loans).length)

const stats = computed(() => [
  { icon: 'book', label: t('home.stats.works'), value: formatNumber(store.works.length, locale.value) },
  { icon: 'layers', label: t('home.stats.copies'), value: formatNumber(store.copies.length, locale.value) },
  {
    icon: 'users',
    label: t('home.stats.readers'),
    value: formatNumber(store.readers.filter((r) => r.active).length, locale.value),
  },
  { icon: 'clock', label: t('home.stats.loans'), value: formatNumber(out.value, locale.value) },
])

function countOf(subjectId: number) {
  return worksOfSubject(store.works, subjectId).length
}

function submitSearch() {
  router.push(term.value.trim() ? `/acervo?q=${encodeURIComponent(term.value.trim())}` : '/acervo')
}
</script>
