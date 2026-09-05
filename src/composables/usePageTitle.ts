import { watchEffect, onUnmounted, type Ref } from 'vue'

const BASE = 'Acervo — Biblioteca'

/** Sets the document title to "<title> · <base>" while the page is mounted. */
export function usePageTitle(title?: Ref<string> | (() => string) | string) {
  const resolve = () =>
    typeof title === 'function' ? title() : typeof title === 'string' ? title : (title?.value ?? '')
  watchEffect(() => {
    const t = resolve()
    document.title = t ? `${t} · ${BASE}` : BASE
  })
  onUnmounted(() => {
    document.title = BASE
  })
}
