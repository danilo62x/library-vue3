import { createI18n } from 'vue-i18n'

import ptBR from './locales/pt-BR.json'
import en from './locales/en.json'
import es from './locales/es.json'

export const LANGUAGES = [
  { code: 'pt-BR', label: 'Português', flag: '🇧🇷' },
  { code: 'en', label: 'English', flag: '🇺🇸' },
  { code: 'es', label: 'Español', flag: '🇪🇸' },
] as const

export type LanguageCode = (typeof LANGUAGES)[number]['code']

type Messages = { [key: string]: string | Messages }

/**
 * Prepara **uma** mensagem vinda do JSON compartilhado para o compilador do
 * vue-i18n. Três traduções entre convenções, todas aqui e nenhuma no JSON:
 *
 *  1. `{{name}}` (i18next) vira `{name}`;
 *  2. `@` é o operador de mensagem ligada (`@:chave`) — um e-mail de exemplo no
 *     texto faz a compilação estourar e a rota renderizar **em branco** no build
 *     de produção, em silêncio, porque o `esbuild.drop: ['console']` engole o
 *     erro. Vai como literal `{'@'}`;
 *  3. `|` separa as formas de plural — um pipe literal partiria a mensagem em
 *     duas. Vai como literal `{'|'}` (o pipe real do plural é inserido depois,
 *     na junção dos pares `_one`/`_other`).
 */
function prepare(text: string): string {
  return text
    .replace(/\{\{\s*(\w+)\s*\}\}/g, '{$1}')
    .replace(/@/g, "{'@'}")
    .replace(/\|/g, "{'|'}")
}

/**
 * Os arquivos de tradução são compartilhados byte a byte com os outros
 * frameworks, que seguem as convenções do i18next:
 *  - marcadores `{{name}}` — o vue-i18n espera `{name}`;
 *  - pares `key_one` / `key_other` — o vue-i18n espera uma única `key` cuja
 *    mensagem é `singular | plural`.
 * Os dois são normalizados uma vez na inicialização para o JSON continuar
 * idêntico em todos os builds.
 */
function normalize(node: Messages): Messages {
  const out: Messages = {}
  for (const [key, value] of Object.entries(node)) {
    out[key] = typeof value === 'string' ? prepare(value) : normalize(value)
  }

  // Junta os pares `_one` / `_other` na forma de plural do vue-i18n.
  for (const key of Object.keys(out)) {
    if (!key.endsWith('_one')) continue
    const base = key.slice(0, -4)
    const other = `${base}_other`
    const one = out[key]
    const many = out[other]
    if (typeof one !== 'string') continue
    out[base] = typeof many === 'string' ? `${one} | ${many}` : one
    delete out[key]
    delete out[other]
  }

  return out
}

const stored = localStorage.getItem('lang')
const browser = navigator.language
const initial = stored ?? (LANGUAGES.find((l) => l.code === browser)?.code ?? (browser.startsWith('pt') ? 'pt-BR' : 'pt-BR'))

const i18n = createI18n({
  legacy: false,
  locale: initial,
  fallbackLocale: 'pt-BR',
  messages: {
    'pt-BR': normalize(ptBR as Messages),
    en: normalize(en as Messages),
    es: normalize(es as Messages),
  },
})

export function setLanguage(code: LanguageCode) {
  i18n.global.locale.value = code
  localStorage.setItem('lang', code)
  document.documentElement.lang = code
}

export default i18n
