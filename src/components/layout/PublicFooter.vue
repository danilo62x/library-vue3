<template>
  <footer class="surface-card border-t border-themed">
    <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div class="flex flex-col items-start justify-between gap-8 lg:flex-row">
        <div class="max-w-sm">
          <RouterLink to="/" class="flex items-center gap-2.5">
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white">
              <IconBase name="library" :size="18" />
            </span>
            <span class="text-lg font-bold text-heading">{{ t('brand') }}</span>
          </RouterLink>
          <p class="mt-4 text-sm text-muted">{{ t('footer.tagline') }}</p>
        </div>

        <div class="flex flex-wrap gap-x-10 gap-y-2 text-sm">
          <RouterLink to="/acervo" class="text-muted transition hover:text-brand-600">
            {{ t('nav.catalog') }}
          </RouterLink>
          <RouterLink
            v-for="subject in store.subjects.slice(0, 4)"
            :key="subject.id"
            :to="`/acervo?assunto=${subject.slug}`"
            class="text-muted transition hover:text-brand-600"
          >
            {{ subject.name }}
          </RouterLink>
          <RouterLink to="/como-funciona" class="text-muted transition hover:text-brand-600">
            {{ t('nav.howItWorks') }}
          </RouterLink>
          <RouterLink to="/minha-estante" class="text-muted transition hover:text-brand-600">
            {{ t('nav.myShelf') }}
          </RouterLink>
        </div>
      </div>

      <div class="mt-10 grid gap-6 border-t border-themed pt-8 sm:grid-cols-3">
        <div v-for="branch in store.branches" :key="branch.id">
          <p class="text-sm font-semibold text-heading">{{ branch.name }}</p>
          <p class="mt-1 text-xs text-muted">{{ branch.address }}</p>
          <p class="mt-0.5 text-xs text-muted">{{ branch.weekdays }} · {{ branch.phone }}</p>
        </div>
      </div>

      <div class="mt-8 flex flex-col items-center justify-between gap-4 border-t border-themed pt-6 sm:flex-row">
        <p class="text-xs text-muted">© {{ year }} {{ t('brand') }}. {{ t('footer.rights') }}</p>
        <div class="flex flex-wrap items-center justify-center gap-4 text-xs text-muted">
          <RouterLink to="/como-funciona" class="hover:text-brand-500">{{ t('footer.notice') }}</RouterLink>
          <a href="#" class="hover:text-brand-500">{{ t('footer.privacy') }}</a>
          <a href="#" class="hover:text-brand-500">{{ t('footer.terms') }}</a>
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useLibraryStore } from '@/stores/library'
import IconBase from '@/components/ui/IconBase.vue'

const { t } = useI18n()
const store = useLibraryStore()
const year = new Date().getFullYear()
</script>
