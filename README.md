# Library / Vue 3

[Leia em português](./README.pt-BR.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE) ![Free](https://img.shields.io/badge/price-free-brightgreen)

A public library with both of its sides, built with Vue 3.5, TypeScript, Vite 6 and Tailwind CSS v4: the catalogue where a reader searches and reserves, and the desk where the librarian lends, takes books back and moves the queue. The vocabulary is the library's own — a **work** is the bibliographic record, a **copy** is the physical object with its own accession number and condition, so availability is counted from the copies on the shelf and never read from a stored flag. Loan periods come from the reader's profile (student 7 days, faculty 21, community 14) and the screen says which rule applied. A renewal is refused when the work has a queue, and it says how many readers are waiting. The fine is derived on the spot — days late × rate, capped at the replacement value, waived for exempt profiles — and shown line by line, never stored as an amount. When a copy comes back, the first hold in the queue becomes "ready for pickup" for a few days; miss it and it expires and the next reader is called. Sixty works, a hundred and forty-four copies, forty-five readers and two hundred and twenty loans ship as seed data, persisted to `localStorage`, so nothing needs a backend.

Live preview: https://template.dev.br/preview/library-vue3/

## Pages included

17 screens, covering the public site and the authenticated area:

- Home: featured search, new arrivals, most borrowed, subject collections, opening hours and branches
- Catalogue: search by title, author or ISBN with filters for subject, language, year and available-only, plus sorting
- Work: record, synopsis, subjects, the copy list with accession number and condition, a reserve button and related works
- My shelf: active loans with due date and lateness, holds with queue position, history and open fines with the calculation memo
- How it works: loan periods per profile, renewal rules, the fine table and an FAQ accordion
- Login and Register: standalone auth screens
- Dashboard: loans today, returns, overdue, open fines, a circulation-per-day chart, most borrowed works and critical overdue loans
- Circulation: three tabs — **Lend** (reader → copy → applies the profile's period), **Return** (works out the fine and moves the queue) and **Renew** (refuses with a reason)
- Collection: CRUD for works — ISBN, title, authors, publisher, year, subjects, language and replacement value
- Work admin: three tabs — record, copies (accession number, condition, write-off) and circulation history
- Readers: CRUD with profile, status, items in hand and debt, plus a detail drawer
- Holds: one queue per work, with position, pickup deadline and expiry
- Fines: open, paid and waived, each with the calculation memo and a settle action
- Reports: circulation by month, by subject and by profile, average delay and idle stock
- Settings: profile, library branches, rules (periods, fine per day, hold validity), theme and language
- Not found: 404 page

## The five mechanics that make it a library

1. **Work × copy** — the record is the title, the copy is the object. `availableCopies` counts copies in `acervo` minus the ones on an active loan; "available" is never a stored field.
2. **Period per profile** — `dueDateFor(profile, from)` takes the days from the reader's profile and pushes the due date off Sunday, because the library is closed. The lending screen shows which rule applied before you confirm.
3. **Renewal blocked by a hold** — `canRenew` refuses with `fila` (and says how many are waiting), `limite` or `atrasado`.
4. **Derived fine** — `fineFor(loanId, at)` returns `min(daysLate × finePerDay, replacementValue)`, zero for exempt profiles, together with `steps[]`: the days, the daily rate, the subtotal and whether the cap was applied. `Fine` stores only the outcome, never the amount.
5. **Hold queue with an expiry** — `promoteHold(workId, at)` is a pure function of the date it receives: expired holds cede their turn, the first in line becomes `disponivel` for `holdValidDays` days. The same return always reproduces the same queue.

## Tech stack

- Vue 3.5 single-file components with `<script setup lang="ts">` and TypeScript 5.7
- Tailwind CSS v4 with CSS-first configuration (`@tailwindcss/vite`)
- Vite 6 with `vite-plugin-pwa` (installable PWA, offline cache)
- Vue Router 4 with a navigation guard on the app routes
- Pinia 3 with `pinia-plugin-persistedstate`
- vue-i18n 11 (en, es, pt-BR)
- ApexCharts 5 via vue3-apexcharts
- VeeValidate 4 + Yup form validation

## Requirements

- Node.js 18 or newer
- npm

## Getting started

```bash
npm install
npm run dev
```

Vite starts a dev server with hot reload. Authentication is simulated in the Pinia auth store, so no backend is needed. Demo credentials:

- `bibliotecario@acervo.com` / `demo123`

Any non-empty email and password logs in; the pair above is the account suggested on the login screen and the one the seed data belongs to.

## Build for production

```bash
npm run build
```

Runs `vue-tsc` and writes the production bundle to `dist/`. Preview it locally with `npm run preview`.

## Project structure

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

Everything that depends on "today" — due dates, lateness, hold validity, open fines — reads from a single `useNow()` clock, so a card's countdown and the fine on the row next to it are never computed at different instants.

## Theming and customization

Tailwind CSS v4 is configured in CSS, not in a JavaScript config file. The stylesheet imports Tailwind, declares the dark variant and defines the design tokens inside `@theme`: the Outfit font family, extra breakpoints and the brand color ramp (`--color-brand-25` through `--color-brand-950`). Semantic surface tokens use the `--tx-` prefix. Dark mode is a class on the root element, toggled at runtime and persisted. Subject colours and icons are data, so adding a subject is a data change rather than a template change. The circulation rules — periods, item limits, renewals, fine per day, hold validity — live in the store and are editable from the settings screen, and every screen recalculates from them.

## Internationalization

Three locales ship with the template: English, Spanish and Brazilian Portuguese. The browser language is detected on first load and the header switcher persists the choice. The JSON files are shared byte for byte with the other stacks, which follow i18next conventions, so the loader in `src/i18n/index.ts` normalizes them once at startup: `{{name}}` becomes `{name}`, `key_one`/`key_other` pairs are joined into vue-i18n's `singular | plural`, and the characters vue-i18n reserves (`@` for linked messages, `|` for plural forms) are escaped as literals so a stray email address in a message can never break compilation. Plurals use the CLDR rules of the active language, so counts read correctly in all three. Dates, currency and durations are formatted per locale.

## The same system in other stacks

The same system exists in five stacks, all sharing the screens and the visual identity, and all of them are free:

- React 19: https://github.com/danilo62x/library-react
- Angular 19: https://github.com/danilo62x/library-angular
- Laravel 11 + Blade: https://github.com/danilo62x/library-laravel
- Static HTML: https://github.com/danilo62x/library-html

The full catalog of free and paid templates is at https://template.dev.br

## Support this project

This template is free and MIT licensed. If it saves you time, you can support the work with a donation at https://template.dev.br/doar?template=library-vue3

## License

[MIT](./LICENSE), copyright 2026 Danilo Quinelato.
