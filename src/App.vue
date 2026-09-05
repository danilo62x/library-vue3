<template>
  <PublicLayout v-if="layout === 'public'" />
  <AppLayout v-else-if="layout === 'app'" />
  <template v-else>
    <RouterView />
    <ToastStack />
    <CookieBanner />
  </template>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useTheme } from '@/composables/useTheme'
import { useLibraryStore } from '@/stores/library'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import AppLayout from '@/components/layout/AppLayout.vue'
import ToastStack from '@/components/ui/ToastStack.vue'
import CookieBanner from '@/components/ui/CookieBanner.vue'

const route = useRoute()
const { init } = useTheme()
const library = useLibraryStore()

const layout = computed(() => (route.meta.layout as string) ?? 'public')

onMounted(() => {
  init()
  document.title = 'Acervo — Biblioteca'
  // Uma única passada na fila ao abrir: as reservas separadas que perderam a
  // validade cedem a vez antes de qualquer tela ler os dados. O "agora" é
  // resolvido aqui, uma vez, e entra como parâmetro.
  library.refreshHolds(Date.now())
})
</script>
