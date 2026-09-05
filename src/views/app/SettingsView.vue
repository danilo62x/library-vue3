<template>
  <div>
    <PageHeader
      :title="t('settings.title')"
      :subtitle="t('settings.subtitle')"
      :crumbs="[{ label: t('appNav.dashboard'), href: '/app' }, { label: t('settings.title') }]"
    />

    <div class="surface-card rounded-2xl border p-5">
      <Tabs v-model="tab" :tabs="tabs">
        <template #default="{ index }">
          <!-- ---- Perfil ---- -->
          <div v-if="index === 0" class="max-w-2xl space-y-4">
            <div>
              <h2 class="text-base font-semibold text-heading">{{ t('settings.profileTitle') }}</h2>
              <p class="mt-0.5 text-sm text-muted">{{ t('settings.profileDesc') }}</p>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <PlainField id="s-name" v-model="form.name" :label="t('settings.name')" />
              <PlainField id="s-email" v-model="form.email" type="email" :label="t('settings.email')" />
              <PlainField id="s-role" v-model="form.role" :label="t('settings.role')" />
              <PlainField id="s-org" v-model="form.organization" :label="t('settings.organization')" />
              <PlainField id="s-reg" v-model="form.registration" :label="t('settings.registration')" />
            </div>

            <button
              type="button"
              class="h-11 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
              @click="saveProfile"
            >
              {{ t('common.save') }}
            </button>
          </div>

          <!-- ---- Biblioteca ---- -->
          <div v-else-if="index === 1">
            <div class="mb-4">
              <h2 class="text-base font-semibold text-heading">{{ t('settings.libraryTitle') }}</h2>
              <p class="mt-0.5 text-sm text-muted">{{ t('settings.libraryDesc') }}</p>
            </div>

            <div class="grid gap-5 md:grid-cols-3">
              <article
                v-for="branch in store.branches"
                :key="branch.id"
                class="overflow-hidden rounded-xl border border-themed"
              >
                <img :src="lbImage(branch.coverSeed, 480, 240)" alt="" loading="lazy" class="h-28 w-full object-cover" />
                <div class="p-4">
                  <h3 class="text-sm font-semibold text-heading">{{ branch.name }}</h3>
                  <p class="mt-1 text-xs text-muted">{{ branch.address }}</p>
                  <dl class="mt-3 space-y-1.5 border-t border-themed pt-3 text-xs">
                    <div class="flex justify-between gap-2">
                      <dt class="text-muted">{{ t('home.weekdays') }}</dt>
                      <dd class="font-medium text-heading">{{ branch.weekdays }}</dd>
                    </div>
                    <div class="flex justify-between gap-2">
                      <dt class="text-muted">{{ t('home.saturday') }}</dt>
                      <dd class="font-medium text-heading">{{ branch.saturday }}</dd>
                    </div>
                    <div class="flex justify-between gap-2">
                      <dt class="text-muted">{{ t('footer.help') }}</dt>
                      <dd class="font-medium text-heading">{{ branch.phone }}</dd>
                    </div>
                  </dl>
                </div>
              </article>
            </div>
          </div>

          <!-- ---- Regras ---- -->
          <div v-else-if="index === 2" class="space-y-6">
            <div>
              <h2 class="text-base font-semibold text-heading">{{ t('settings.rulesTitle') }}</h2>
              <p class="mt-0.5 max-w-2xl text-sm text-muted">{{ t('settings.rulesDesc') }}</p>
            </div>

            <div class="overflow-x-auto">
              <table class="w-full min-w-[560px] text-sm">
                <thead>
                  <tr class="border-b border-themed text-left text-xs uppercase tracking-wide text-muted">
                    <th class="py-2 pr-4 font-medium">{{ t('how.profileCol') }}</th>
                    <th class="py-2 pr-4 font-medium">{{ t('settings.termDays') }}</th>
                    <th class="py-2 pr-4 font-medium">{{ t('settings.maxItems') }}</th>
                    <th class="py-2 font-medium">{{ t('settings.maxRenewals') }}</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-themed">
                  <tr v-for="profile in PROFILES" :key="profile">
                    <td class="py-3 pr-4 font-medium text-heading">{{ t(`profile.${profile}`) }}</td>
                    <td v-for="key in TERM_KEYS" :key="key" class="py-3 pr-4">
                      <input
                        type="number"
                        :min="0"
                        :value="draft.term[profile][key]"
                        class="focus-ring h-10 w-24 rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
                        @input="setTerm(profile, key, Number(($event.target as HTMLInputElement).value))"
                      />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="grid max-w-2xl gap-4 border-t border-themed pt-5 sm:grid-cols-2">
              <PlainField
                id="s-fine"
                type="number"
                :label="t('settings.finePerDay')"
                :model-value="draft.finePerDay"
                :hint="t('how.fineDesc')"
                @update:model-value="draft.finePerDay = Number($event)"
              />
              <PlainField
                id="s-hold"
                type="number"
                :label="t('settings.holdValidDays')"
                :model-value="draft.holdValidDays"
                :hint="t('how.holdTitle')"
                @update:model-value="draft.holdValidDays = Number($event)"
              />
            </div>

            <div>
              <p class="mb-2 text-sm font-medium text-heading">{{ t('settings.fineExempt') }}</p>
              <div class="flex flex-wrap gap-3">
                <label
                  v-for="profile in PROFILES"
                  :key="profile"
                  class="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition"
                  :class="
                    draft.fineExempt.includes(profile)
                      ? 'border-brand-500 bg-brand-25 dark:bg-brand-500/10'
                      : 'border-themed'
                  "
                >
                  <input
                    type="checkbox"
                    :checked="draft.fineExempt.includes(profile)"
                    class="h-4 w-4 rounded border-themed accent-brand-500"
                    @change="toggleExempt(profile, ($event.target as HTMLInputElement).checked)"
                  />
                  {{ t(`profile.${profile}`) }}
                </label>
              </div>
            </div>

            <button
              type="button"
              class="h-11 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
              @click="saveRules"
            >
              {{ t('common.save') }}
            </button>
          </div>

          <!-- ---- Aparência ---- -->
          <div v-else class="max-w-2xl space-y-6">
            <div>
              <h2 class="text-base font-semibold text-heading">{{ t('settings.appearanceTitle') }}</h2>
            </div>

            <div class="flex items-center justify-between gap-4 rounded-xl border border-themed p-4">
              <div class="min-w-0">
                <p class="text-sm font-medium text-heading">{{ t('settings.darkMode') }}</p>
                <p class="mt-0.5 text-xs text-muted">{{ t('settings.darkModeDesc') }}</p>
              </div>
              <SwitchToggle :model-value="ui.darkMode" @update:model-value="ui.setDarkMode($event)" />
            </div>

            <div class="space-y-1.5">
              <label class="block text-sm font-medium text-heading">{{ t('settings.language') }}</label>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="language in LANGUAGES"
                  :key="language.code"
                  type="button"
                  class="flex h-11 items-center gap-2 rounded-lg border px-4 text-sm font-medium transition"
                  :class="
                    locale === language.code
                      ? 'border-brand-500 bg-brand-25 text-brand-700 dark:bg-brand-500/10 dark:text-brand-400'
                      : 'border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800'
                  "
                  @click="setLanguage(language.code)"
                >
                  <span aria-hidden>{{ language.flag }}</span>
                  {{ language.label }}
                </button>
              </div>
            </div>

            <div class="rounded-xl border border-dashed border-themed p-4">
              <p class="flex items-center gap-2 text-sm font-medium text-heading">
                <IconBase name="refresh-cw" :size="16" class-name="text-brand-500" />
                {{ t('settings.dataTitle') }}
              </p>
              <p class="mt-1 text-xs text-muted">{{ t('settings.dataDesc') }}</p>
              <button
                type="button"
                class="mt-3 h-10 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
                @click="resetData"
              >
                {{ t('common.reset') }}
              </button>
            </div>
          </div>
        </template>
      </Tabs>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { useLibraryStore } from '@/stores/library'
import { LANGUAGES, setLanguage } from '@/i18n'
import type { ReaderProfile, Rules } from '@/data/types'
import PageHeader from '@/components/app/PageHeader.vue'
import Tabs from '@/components/ui/Tabs.vue'
import IconBase from '@/components/ui/IconBase.vue'
import PlainField from '@/components/ui/PlainField.vue'
import SwitchToggle from '@/components/ui/SwitchToggle.vue'
import { lbImage } from '@/data/mock'

const PROFILES: ReaderProfile[] = ['aluno', 'professor', 'comunidade']
const TERM_KEYS = ['days', 'maxItems', 'maxRenewals'] as const

const { t, locale } = useI18n()
usePageTitle(() => t('settings.title'))

const auth = useAuthStore()
const ui = useUiStore()
const store = useLibraryStore()

const tab = ref(0)

const tabs = computed(() => [
  { label: t('settings.tabProfile'), icon: 'user' },
  { label: t('settings.tabLibrary'), icon: 'library' },
  { label: t('settings.tabRules'), icon: 'shield' },
  { label: t('settings.tabAppearance'), icon: 'palette' },
])

const form = reactive({
  name: auth.user?.name ?? '',
  email: auth.user?.email ?? '',
  role: auth.user?.role ?? '',
  organization: auth.user?.organization ?? '',
  registration: auth.user?.registration ?? '',
})

const draft = reactive<Rules>({
  term: {
    aluno: { ...store.rules.term.aluno },
    professor: { ...store.rules.term.professor },
    comunidade: { ...store.rules.term.comunidade },
  },
  finePerDay: store.rules.finePerDay,
  fineExempt: [...store.rules.fineExempt],
  holdValidDays: store.rules.holdValidDays,
})

function saveProfile() {
  auth.updateProfile({ ...form })
  ui.notifySuccess(t('settings.saved'))
}

function saveRules() {
  store.updateRules({
    term: {
      aluno: { ...draft.term.aluno },
      professor: { ...draft.term.professor },
      comunidade: { ...draft.term.comunidade },
    },
    finePerDay: draft.finePerDay,
    fineExempt: [...draft.fineExempt],
    holdValidDays: draft.holdValidDays,
  })
  ui.notifySuccess(t('settings.rulesSaved'))
}

function setTerm(profile: ReaderProfile, key: (typeof TERM_KEYS)[number], value: number) {
  draft.term[profile][key] = value
}

function toggleExempt(profile: ReaderProfile, checked: boolean) {
  draft.fineExempt = checked
    ? [...draft.fineExempt, profile]
    : draft.fineExempt.filter((p) => p !== profile)
}

function resetData() {
  store.reset()
  ui.notifySuccess(t('settings.resetDone'))
}
</script>
