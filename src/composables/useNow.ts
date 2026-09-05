import { ref, onMounted, onUnmounted, type Ref } from 'vue'

/**
 * Relógio compartilhado da página inteira.
 *
 * Tudo que depende de "hoje" — prazo, atraso, validade da reserva, multa em
 * aberto — lê daqui. Existe **um único** `setInterval` para a aplicação toda,
 * ligado quando o primeiro componente assina e desligado quando o último sai.
 *
 * Além de economizar temporizadores, isso resolve o problema que interessa: a
 * página inteira usa o mesmo "agora". Cada componente chamando `Date.now()` por
 * conta própria produziria uma tela em que o prazo de um card e a multa da
 * linha ao lado foram calculados em instantes diferentes.
 */
const now = ref(Date.now())
let timer: number | null = null
let subscribers = 0

// 30s é bastante: o vertical trabalha em granularidade de dia.
const TICK_MS = 30_000

function subscribe() {
  subscribers++
  if (timer === null) {
    timer = window.setInterval(() => {
      now.value = Date.now()
    }, TICK_MS)
  }
}

function unsubscribe() {
  subscribers = Math.max(0, subscribers - 1)
  if (subscribers === 0 && timer !== null) {
    window.clearInterval(timer)
    timer = null
  }
}

/** Milissegundos de "agora", compartilhados por toda a página. */
export function useNow(): Ref<number> {
  onMounted(subscribe)
  onUnmounted(unsubscribe)
  return now
}
