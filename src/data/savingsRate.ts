import { getWeekStart, parseJournalMoney } from './capitalRetention'

export type SavingsWeek = {
  week: string
  incomeCents: number
  savedCents: number
  notes?: string
}

const storageKey = 'every-cent-savings-rate'

export function parseNetSavings(value: string) {
  const amount = value.trim()
  if (!amount.startsWith('-')) return parseJournalMoney(amount)
  const cents = parseJournalMoney(amount.slice(1))
  return cents === null ? null : -cents
}

export function savingsRate({ incomeCents, savedCents }: Pick<SavingsWeek, 'incomeCents' | 'savedCents'>) {
  return incomeCents === 0 ? null : savedCents / incomeCents * 100
}

export function cumulativeSavingsRate(entries: SavingsWeek[]) {
  let incomeCents = 0
  let savedCents = 0
  for (const entry of entries) {
    incomeCents += entry.incomeCents
    savedCents += entry.savedCents
  }
  return savingsRate({ incomeCents, savedCents })
}

export function loadSavingsWeeks(): SavingsWeek[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if (!Array.isArray(data)) return []
    const seen = new Set<string>()
    return data.filter((entry): entry is SavingsWeek => {
      if (!entry || typeof entry.week !== 'string' || !entry.week ||
          getWeekStart(entry.week) !== entry.week || seen.has(entry.week)) return false
      if (entry.incomeCents < 0 || ![entry.incomeCents, entry.savedCents].every(
        value => Number.isSafeInteger(value) && Math.abs(value) <= Number.MAX_SAFE_INTEGER / 2,
      )) return false
      seen.add(entry.week)
      return true
    })
  } catch {
    return []
  }
}

export function saveSavingsWeeks(entries: SavingsWeek[]) {
  localStorage.setItem(storageKey, JSON.stringify(entries))
}
