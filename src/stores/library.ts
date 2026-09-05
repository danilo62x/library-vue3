import { defineStore } from 'pinia'
import { ref } from 'vue'
import { seedData, slugify } from '@/data/mock'
import {
  activeLoanOfCopy,
  activeLoansOfReader,
  availableCopies,
  canRenew,
  copyById,
  dueDateFor,
  fineFor,
  loanById,
  promoteHold,
  readerById,
  refreshAllHolds,
  workById,
} from '@/data/query'
import type {
  Branch,
  Copy,
  Fine,
  FineBreakdown,
  Hold,
  Loan,
  Reader,
  Rules,
  Subject,
  Work,
} from '@/data/types'

/**
 * A semente nasce com datas relativas a "agora": vencimentos, atrasos e a
 * validade das reservas. Guardada por muito tempo no navegador, a demonstração
 * viraria uma biblioteca inteira em atraso — por isso é refeita depois de um dia.
 */
const SEED_TTL_MS = 24 * 3_600_000

const nextId = (list: { id: number }[]) => (list.length ? Math.max(...list.map((i) => i.id)) + 1 : 1)

// ---- Resultados das operações de balcão ---------------------------------

export type LendRefusal = 'sem-exemplar' | 'suspenso' | 'limite-itens' | 'exemplar-ocupado' | 'reservado'

export interface LendResult {
  ok: boolean
  reason?: LendRefusal
  loan?: Loan
  /** Qual regra de prazo foi aplicada — a tela mostra isso, não só a data. */
  applied?: { profile: Reader['profile']; days: number; dueAt: string; skippedSunday: boolean }
  /** Itens em mãos / limite do perfil (motivo `limite-itens`). */
  inHand?: number
  maxItems?: number
  /** Leitor da reserva que segura o exemplar (motivo `reservado`). */
  holderName?: string
}

export interface ReturnResult {
  ok: boolean
  loan?: Loan
  /** Multa calculada na devolução — valor + memória. */
  fine?: FineBreakdown
  /** Reserva promovida a "disponível para retirada". */
  promoted?: Hold | null
  /** Reservas que perderam a validade nesta devolução. */
  expired?: Hold[]
}

export interface RenewResult {
  ok: boolean
  reason?: 'fila' | 'limite' | 'atrasado' | 'devolvido'
  waiting?: number
  used?: number
  max?: number
  lateDays?: number
  dueAt?: string
  skippedSunday?: boolean
}

export const useLibraryStore = defineStore(
  'lb-data',
  () => {
    const seed = seedData()

    const subjects = ref<Subject[]>(seed.subjects)
    const branches = ref<Branch[]>(seed.branches)
    const works = ref<Work[]>(seed.works)
    const copies = ref<Copy[]>(seed.copies)
    const readers = ref<Reader[]>(seed.readers)
    const loans = ref<Loan[]>(seed.loans)
    const holds = ref<Hold[]>(seed.holds)
    const fines = ref<Fine[]>(seed.fines)
    const rules = ref<Rules>(seed.rules)
    const seededAt = ref<number>(seed.seededAt)

    // ---- Acervo ---------------------------------------------------------
    function saveWork(patch: Partial<Work> & { id?: number }): Work {
      const list = works.value
      if (patch.id) {
        const updated = list.map((w) => (w.id === patch.id ? { ...w, ...patch } : w))
        works.value = updated
        return updated.find((w) => w.id === patch.id)!
      }
      const id = nextId(list)
      const title = patch.title ?? 'Nova obra'
      const created: Work = {
        id,
        slug: patch.slug || slugify(title) || `obra-${id}`,
        isbn: patch.isbn ?? '',
        title,
        subtitle: patch.subtitle ?? '',
        authors: patch.authors ?? [],
        publisher: patch.publisher ?? '',
        year: patch.year ?? new Date().getFullYear(),
        edition: patch.edition ?? '1ª edição',
        language: patch.language ?? 'pt-BR',
        pages: patch.pages ?? 0,
        synopsis: patch.synopsis ?? '',
        subjectIds: patch.subjectIds ?? [],
        coverSeed: patch.coverSeed || `capa-${slugify(title)}`,
        replacementValue: patch.replacementValue ?? 80,
        addedAt: patch.addedAt ?? new Date().toISOString(),
      }
      works.value = [...list, created]
      return created
    }

    function removeWork(id: number) {
      const copyIds = copies.value.filter((c) => c.workId === id).map((c) => c.id)
      const loanIds = loans.value.filter((l) => copyIds.includes(l.copyId)).map((l) => l.id)
      works.value = works.value.filter((w) => w.id !== id)
      copies.value = copies.value.filter((c) => c.workId !== id)
      loans.value = loans.value.filter((l) => !copyIds.includes(l.copyId))
      holds.value = holds.value.filter((h) => h.workId !== id)
      fines.value = fines.value.filter((f) => !loanIds.includes(f.loanId))
    }

    function saveCopy(patch: Partial<Copy> & { id?: number }): Copy {
      const list = copies.value
      if (patch.id) {
        const updated = list.map((c) => (c.id === patch.id ? { ...c, ...patch } : c))
        copies.value = updated
        return updated.find((c) => c.id === patch.id)!
      }
      const id = nextId(list)
      const created: Copy = {
        id,
        workId: patch.workId ?? works.value[0]?.id ?? 1,
        tombo: patch.tombo || `T-${String(id).padStart(5, '0')}`,
        state: patch.state ?? 'acervo',
        shelf: patch.shelf ?? '',
        acquiredAt: patch.acquiredAt ?? new Date().toISOString(),
        note: patch.note,
      }
      copies.value = [...list, created]
      return created
    }

    function removeCopy(id: number) {
      const loanIds = loans.value.filter((l) => l.copyId === id).map((l) => l.id)
      copies.value = copies.value.filter((c) => c.id !== id)
      loans.value = loans.value.filter((l) => l.copyId !== id)
      fines.value = fines.value.filter((f) => !loanIds.includes(f.loanId))
    }

    /** Baixa/retorno do exemplar: manutenção, extravio ou volta ao acervo. */
    function setCopyState(id: number, state: Copy['state'], note?: string) {
      copies.value = copies.value.map((c) => (c.id === id ? { ...c, state, note: note ?? c.note } : c))
    }

    // ---- Leitores -------------------------------------------------------
    function saveReader(patch: Partial<Reader> & { id?: number }): Reader {
      const list = readers.value
      if (patch.id) {
        const updated = list.map((r) => (r.id === patch.id ? { ...r, ...patch } : r))
        readers.value = updated
        return updated.find((r) => r.id === patch.id)!
      }
      const id = nextId(list)
      const created: Reader = {
        id,
        name: patch.name ?? 'Novo leitor',
        email: patch.email ?? '',
        avatar: patch.avatar ?? '',
        document: patch.document ?? '',
        profile: patch.profile ?? 'comunidade',
        registration: patch.registration ?? `COM-${String(10000 + id)}`,
        joinedAt: patch.joinedAt ?? new Date().toISOString(),
        active: patch.active ?? true,
      }
      readers.value = [...list, created]
      return created
    }

    function toggleReaderActive(id: number) {
      readers.value = readers.value.map((r) => (r.id === id ? { ...r, active: !r.active } : r))
    }

    // ---- Circulação -----------------------------------------------------
    /**
     * Empréstimo: o prazo vem do perfil do leitor, e o resultado carrega qual
     * regra foi aplicada. Um exemplar separado para uma reserva só sai para o
     * leitor daquela reserva.
     */
    function lend(copyId: number, readerId: number, at: number, lentBy = 'Balcão'): LendResult {
      const copy = copyById(copies.value, copyId)
      const reader = readerById(readers.value, readerId)
      if (!copy || !reader) return { ok: false, reason: 'sem-exemplar' }

      if (!reader.active) return { ok: false, reason: 'suspenso' }
      if (copy.state === 'manutencao' || copy.state === 'extraviado') {
        return { ok: false, reason: 'sem-exemplar' }
      }
      if (activeLoanOfCopy(loans.value, copyId)) return { ok: false, reason: 'exemplar-ocupado' }

      // Exemplar separado no balcão pertence a quem está com a reserva.
      const ready = holds.value.find((h) => h.workId === copy.workId && h.status === 'disponivel')
      if (ready && ready.readerId !== readerId) {
        const holder = readerById(readers.value, ready.readerId)
        return { ok: false, reason: 'reservado', holderName: holder?.name ?? '' }
      }

      const term = rules.value.term[reader.profile]
      const inHand = activeLoansOfReader(loans.value, readerId).length
      if (inHand >= term.maxItems) {
        return { ok: false, reason: 'limite-itens', inHand, maxItems: term.maxItems }
      }

      const applied = dueDateFor(reader.profile, at, rules.value)
      const loan: Loan = {
        id: nextId(loans.value),
        copyId,
        readerId,
        lentAt: new Date(at).toISOString(),
        dueAt: applied.dueAt,
        returnedAt: null,
        renewals: 0,
        lentBy,
      }

      // A reserva do próprio leitor é dada por cumprida.
      if (ready && ready.readerId === readerId) {
        holds.value = holds.value.map((h) => (h.id === ready.id ? { ...h, status: 'retirada' as const } : h))
      }

      loans.value = [...loans.value, loan]
      copies.value = copies.value.map((c) => (c.id === copyId ? { ...c, state: 'emprestado' } : c))

      return {
        ok: true,
        loan,
        applied: {
          profile: reader.profile,
          days: applied.days,
          dueAt: applied.dueAt,
          skippedSunday: applied.skippedSunday,
        },
      }
    }

    /**
     * Devolução: calcula a multa na data recebida, devolve o exemplar ao
     * acervo e faz a fila da obra andar — quem não buscou perde a vez, a
     * próxima passa a "disponível para retirada".
     */
    function returnCopy(loanId: number, at: number): ReturnResult {
      const loan = loanById(loans.value, loanId)
      if (!loan || loan.returnedAt !== null) return { ok: false }

      const copy = copyById(copies.value, loan.copyId)
      if (!copy) return { ok: false }

      const breakdown = fineFor(
        loans.value,
        copies.value,
        works.value,
        readers.value,
        rules.value,
        loanId,
        at
      )

      const returnedAt = new Date(at).toISOString()

      // Só registra multa quando de fato houve atraso.
      if (breakdown.lateDays > 0 && !fines.value.some((f) => f.loanId === loanId)) {
        fines.value = [
          ...fines.value,
          breakdown.exempt
            ? {
                id: nextId(fines.value),
                loanId,
                status: 'isenta' as const,
                settledAt: returnedAt,
                waivedReason: 'Perfil isento de multa pelo regulamento',
              }
            : { id: nextId(fines.value), loanId, status: 'aberta' as const, settledAt: null },
        ]
      }

      const promotion = promoteHold(holds.value, copy.workId, at, rules.value)

      loans.value = loans.value.map((l) => (l.id === loanId ? { ...l, returnedAt } : l))
      holds.value = promotion.holds
      copies.value = copies.value.map((c) => (c.id === copy.id ? { ...c, state: 'acervo' } : c))

      return {
        ok: true,
        loan: { ...loan, returnedAt },
        fine: breakdown,
        promoted: promotion.promoted,
        expired: promotion.expired,
      }
    }

    /** Renovação: recusa com fila, limite ou atraso — e diz por quê. */
    function renew(loanId: number, at: number): RenewResult {
      const check = canRenew(
        loans.value,
        holds.value,
        copies.value,
        readers.value,
        rules.value,
        loanId,
        at
      )
      if (!check.ok) {
        return {
          ok: false,
          reason: check.reason,
          waiting: check.waiting,
          used: check.used,
          max: check.max,
          lateDays: check.lateDays,
        }
      }

      const loan = loanById(loans.value, loanId)!
      const reader = readerById(readers.value, loan.readerId)!
      // Conta a partir do vencimento atual: renovar não encurta o prazo.
      const applied = dueDateFor(reader.profile, new Date(loan.dueAt).getTime(), rules.value)

      loans.value = loans.value.map((l) =>
        l.id === loanId ? { ...l, dueAt: applied.dueAt, renewals: l.renewals + 1 } : l
      )

      return {
        ok: true,
        used: loan.renewals + 1,
        max: applied.maxRenewals,
        dueAt: applied.dueAt,
        skippedSunday: applied.skippedSunday,
      }
    }

    // ---- Reservas -------------------------------------------------------
    function createHold(workId: number, readerId: number, at: number): Hold | null {
      const work = workById(works.value, workId)
      if (!work) return null
      // Já está na fila desta obra.
      if (
        holds.value.some(
          (h) =>
            h.workId === workId &&
            h.readerId === readerId &&
            (h.status === 'fila' || h.status === 'disponivel')
        )
      ) {
        return null
      }

      const free = availableCopies(copies.value, loans.value, workId).length > 0
      const noQueue = !holds.value.some(
        (h) => h.workId === workId && (h.status === 'fila' || h.status === 'disponivel')
      )
      // Há exemplar livre e ninguém na frente: a reserva já nasce separada.
      const ready = free && noQueue

      const hold: Hold = {
        id: nextId(holds.value),
        workId,
        readerId,
        createdAt: new Date(at).toISOString(),
        status: ready ? 'disponivel' : 'fila',
        readyAt: ready ? new Date(at).toISOString() : null,
        expiresAt: ready ? new Date(at + rules.value.holdValidDays * 86_400_000).toISOString() : null,
      }

      holds.value = [...holds.value, hold]
      return hold
    }

    function cancelHold(holdId: number) {
      holds.value = holds.value.map((h) => (h.id === holdId ? { ...h, status: 'cancelada' } : h))
    }

    /** Marca a reserva separada como retirada (o leitor buscou). */
    function pickUpHold(holdId: number, at: number) {
      const hold = holds.value.find((h) => h.id === holdId)
      if (!hold) return
      const list = holds.value.map((h) => (h.id === holdId ? { ...h, status: 'retirada' as const } : h))
      // Com o balcão livre, a fila daquela obra pode andar.
      holds.value = promoteHold(list, hold.workId, at, rules.value).holds
    }

    /** Expira as vencidas e promove a próxima em toda a biblioteca. */
    function refreshHolds(at: number) {
      const result = refreshAllHolds(holds.value, at, rules.value)
      if (!result.promoted && !result.expired.length) return
      holds.value = result.holds
    }

    // ---- Multas ---------------------------------------------------------
    function settleFine(fineId: number, status: Fine['status'], at: number, reason?: string) {
      fines.value = fines.value.map((f) =>
        f.id === fineId
          ? {
              ...f,
              status,
              settledAt: status === 'aberta' ? null : new Date(at).toISOString(),
              waivedReason: status === 'isenta' ? (reason ?? f.waivedReason) : undefined,
            }
          : f
      )
    }

    function updateRules(patch: Partial<Rules>) {
      rules.value = { ...rules.value, ...patch }
    }

    function reset() {
      const fresh = seedData()
      subjects.value = fresh.subjects
      branches.value = fresh.branches
      works.value = fresh.works
      copies.value = fresh.copies
      readers.value = fresh.readers
      loans.value = fresh.loans
      holds.value = fresh.holds
      fines.value = fresh.fines
      rules.value = fresh.rules
      seededAt.value = fresh.seededAt
    }

    return {
      subjects,
      branches,
      works,
      copies,
      readers,
      loans,
      holds,
      fines,
      rules,
      seededAt,
      saveWork,
      removeWork,
      saveCopy,
      removeCopy,
      setCopyState,
      saveReader,
      toggleReaderActive,
      lend,
      returnCopy,
      renew,
      createHold,
      cancelHold,
      pickUpHold,
      refreshHolds,
      settleFine,
      updateRules,
      reset,
    }
  },
  {
    persist: {
      key: 'lb-data',
      pick: [
        'subjects',
        'branches',
        'works',
        'copies',
        'readers',
        'loans',
        'holds',
        'fines',
        'rules',
        'seededAt',
      ],
      // Semente antiga = biblioteca inteira em atraso: melhor recomeçar.
      // O `$persist` é obrigatório aqui: o plugin só assina as mutações depois
      // do `afterHydrate`, então sem ele a base velha continuaria no storage.
      afterHydrate(ctx) {
        const store = ctx.store as unknown as { seededAt: number; reset: () => void; $persist?: () => void }
        if (Date.now() - store.seededAt > SEED_TTL_MS) {
          store.reset()
          store.$persist?.()
        }
      },
    },
  }
)
