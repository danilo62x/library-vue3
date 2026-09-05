# Biblioteca / Vue 3

[Read in English](./README.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE) ![Grátis](https://img.shields.io/badge/pre%C3%A7o-gr%C3%A1tis-brightgreen)

Uma biblioteca pública com os dois lados, feita em Vue 3.5, TypeScript, Vite 6 e Tailwind CSS v4: o acervo onde o leitor busca e reserva, e o balcão onde o bibliotecário empresta, recebe de volta e faz a fila andar. O vocabulário é o da biblioteca — a **obra** é a ficha bibliográfica, o **exemplar** é o objeto físico, com número de tombo e situação própria, então a disponibilidade é contada dos exemplares na estante e nunca lida de um campo gravado. O prazo sai do perfil do leitor (aluno 7 dias, professor 21, comunidade 14) e a tela diz qual regra aplicou. A renovação é recusada quando a obra tem fila, dizendo quantos leitores estão esperando. A multa é derivada na hora — dias de atraso × valor/dia, com teto no valor de reposição e isenção para o perfil que a tiver — e mostrada linha a linha, nunca gravada como valor. Quando um exemplar volta, a primeira reserva da fila vira "disponível para retirada" por alguns dias; passou do prazo, expira e a próxima é chamada. Sessenta obras, cento e quarenta e quatro exemplares, quarenta e cinco leitores e duzentos e vinte empréstimos vêm como dados de exemplo, persistidos em `localStorage`, sem backend nenhum.

Prévia ao vivo: https://template.dev.br/preview/library-vue3/

## Telas incluídas

17 telas, cobrindo o site público e a área autenticada:

- Início: busca em destaque, novidades no acervo, mais emprestados, coleções por assunto, horário e unidades
- Acervo: busca por título, autor ou ISBN com filtros de assunto, idioma, ano e só disponíveis, com ordenação
- Obra: ficha, sinopse, assuntos, a lista de exemplares com tombo e situação, botão de reservar e obras relacionadas
- Minha estante: empréstimos ativos com prazo e atraso, reservas com a posição na fila, histórico e multas em aberto com a memória do cálculo
- Como funciona: prazos por perfil, regras de renovação, a tabela da multa e um FAQ em acordeão
- Login e Registro: telas de autenticação em layout próprio
- Visão geral: empréstimos hoje, devoluções, atrasados, multa em aberto, gráfico de circulação por dia, obras mais emprestadas e atrasos críticos
- Circulação: três abas — **Emprestar** (leitor → exemplar → aplica o prazo do perfil), **Devolver** (calcula a multa e promove a fila) e **Renovar** (recusa dizendo por quê)
- Acervo: CRUD de obras — ISBN, título, autores, editora, ano, assuntos, idioma e valor de reposição
- Obra (admin): três abas — ficha, exemplares (tombo, situação, baixa) e histórico de circulação
- Leitores: CRUD com perfil, situação, itens em mãos e débito, com gaveta de detalhe
- Reservas: uma fila por obra, com posição, prazo de retirada e expiração
- Multas: em aberto, pagas e isentas, cada uma com a memória do cálculo e ação de baixa
- Relatórios: circulação por mês, por assunto e por perfil, atraso médio e acervo parado
- Configurações: perfil, unidades da biblioteca, regras (prazos, multa/dia, validade da reserva), tema e idioma
- Não encontrado: página 404

## As cinco mecânicas que fazem disto uma biblioteca

1. **Obra × exemplar** — a ficha é o título, o exemplar é o objeto. `availableCopies` conta os exemplares em `acervo` menos os que estão em empréstimo ativo; "disponível" nunca é um campo gravado.
2. **Prazo por perfil** — `dueDateFor(perfil, de)` pega os dias do perfil do leitor e empurra o vencimento se cair no domingo, porque a biblioteca não abre. A tela de empréstimo mostra qual regra aplicou antes de confirmar.
3. **Renovação bloqueada por reserva** — `canRenew` recusa com `fila` (dizendo quantos esperam), `limite` ou `atrasado`.
4. **Multa derivada** — `fineFor(loanId, at)` devolve `min(diasDeAtraso × finePerDay, replacementValue)`, zero para o perfil isento, junto com `steps[]`: os dias, o valor por dia, o subtotal e se o teto foi aplicado. O `Fine` guarda só o desfecho, nunca o valor.
5. **Fila de reservas com validade** — `promoteHold(workId, at)` é função pura da data recebida: as reservas vencidas cedem a vez, a primeira da fila vira `disponivel` por `holdValidDays` dias. A mesma devolução reproduz sempre a mesma fila.

## Tecnologias

- Componentes single-file do Vue 3.5 com `<script setup lang="ts">` e TypeScript 5.7
- Tailwind CSS v4 com configuração em CSS (`@tailwindcss/vite`)
- Vite 6 com `vite-plugin-pwa` (PWA instalável, cache offline)
- Vue Router 4 com guarda de navegação nas rotas do app
- Pinia 3 com `pinia-plugin-persistedstate`
- vue-i18n 11 (en, es, pt-BR)
- ApexCharts 5 via vue3-apexcharts
- Validação de formulário com VeeValidate 4 + Yup

## Requisitos

- Node.js 18 ou mais novo
- npm

## Como rodar

```bash
npm install
npm run dev
```

O Vite sobe um servidor de desenvolvimento com hot reload. A autenticação é simulada no store de auth (Pinia), então não há backend. Credenciais de demonstração:

- `bibliotecario@acervo.com` / `demo123`

Qualquer e-mail e senha não vazios entram; o par acima é a conta sugerida na tela de login e a dona dos dados de exemplo.

## Build de produção

```bash
npm run build
```

Roda o `vue-tsc` e escreve o bundle de produção em `dist/`. Para ver localmente: `npm run preview`.

## Estrutura do projeto

```
src/
├── components/{app,layout,lb,ui}/
├── composables/       useNow.ts, usePageTitle.ts, useTheme.ts
├── data/              types.ts, mock.ts, query.ts
├── i18n/locales/      en.json, es.json, pt-BR.json
├── router/
├── stores/            auth.ts, ui.ts, library.ts (Pinia + persistedstate)
└── views/{public,app}/
```

Tudo que depende de "hoje" — prazo, atraso, validade da reserva, multa em aberto — lê de um único relógio, o `useNow()`, para o prazo de um card e a multa da linha ao lado nunca serem calculados em instantes diferentes.

## Tema e customização

O Tailwind CSS v4 é configurado em CSS, não em arquivo de configuração JavaScript. A folha de estilo importa o Tailwind, declara a variante dark e define os tokens dentro de `@theme`: a fonte Outfit, breakpoints extras e a rampa de cor da marca (`--color-brand-25` até `--color-brand-950`). Os tokens semânticos de superfície usam o prefixo `--tx-`. O dark mode é uma classe no elemento raiz, alternada em runtime e persistida. A cor e o ícone do assunto são dados, então acrescentar um assunto é mudança de dado, não de template. As regras de circulação — prazos, limite de itens, renovações, multa por dia, validade da reserva — vivem no store e são editáveis na tela de configurações, e toda tela recalcula a partir delas.

## Internacionalização

O template vem com três idiomas: inglês, espanhol e português do Brasil. O idioma do navegador é detectado no primeiro acesso e o seletor do cabeçalho guarda a escolha. Os arquivos JSON são compartilhados byte a byte com as outras tecnologias, que seguem as convenções do i18next, então o carregador em `src/i18n/index.ts` normaliza tudo uma vez na inicialização: `{{name}}` vira `{name}`, os pares `key_one`/`key_other` viram o `singular | plural` do vue-i18n, e os caracteres que o vue-i18n reserva (`@` de mensagem ligada, `|` de plural) saem escapados como literais — assim um e-mail de exemplo no meio de uma mensagem nunca estoura a compilação. Os plurais seguem as regras CLDR do idioma ativo, então as contagens saem certas nos três. Datas, moeda e durações são formatadas por idioma.

## O mesmo sistema em outras tecnologias

O mesmo sistema existe em cinco tecnologias, com as mesmas telas e a mesma identidade visual, e todas são gratuitas:

- React 19: https://github.com/danilo62x/library-react
- Angular 19: https://github.com/danilo62x/library-angular
- Laravel 11 + Blade: https://github.com/danilo62x/library-laravel
- HTML estático: https://github.com/danilo62x/library-html

O catálogo completo, de templates grátis e pagos, está em https://template.dev.br

## Apoie este projeto

Este template é gratuito e licenciado sob MIT. Se ele te poupou tempo, você pode apoiar o trabalho com uma doação em https://template.dev.br/doar?template=library-vue3

## Licença

[MIT](./LICENSE), copyright 2026 Danilo Quinelato.
