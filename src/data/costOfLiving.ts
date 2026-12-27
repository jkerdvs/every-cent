export const periods = { Weekly: 52, Biweekly: 26, Monthly: 12, Quarterly: 4, Yearly: 1 }
export type Frequency = keyof typeof periods

export type Expense = {
  id: string
  name: string
  amountCents: number
  frequency: Frequency
  group?: string
}

const storageKey = 'every-cent-cost-of-living'

export function loadExpenses(): Expense[] {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if (!Array.isArray(data)) return []
    const ids = new Set<string>()
    return data.filter((item): item is Expense => {
      if (!item || typeof item.id !== 'string' || !item.id || ids.has(item.id) ||
          typeof item.name !== 'string' || !item.name.trim() ||
          (item.group !== undefined && typeof item.group !== 'string') ||
          typeof item.frequency !== 'string' || !Object.hasOwn(periods, item.frequency) ||
          !Number.isSafeInteger(item.amountCents) || item.amountCents < 0) return false
      ids.add(item.id)
      return true
    })
  } catch {
    return []
  }
}

export function saveExpenses(expenses: Expense[]) {
  localStorage.setItem(storageKey, JSON.stringify(expenses))
}

export function annualCost(expense: Expense) {
  return expense.amountCents * periods[expense.frequency]
}

export function summarizeExpenses(expenses: Expense[]) {
  let annual = 0
  const buckets = new Map<string, { key: string, name: string, cents: number }>()
  for (const expense of expenses) {
    const cents = annualCost(expense)
    annual += cents
    const key = expense.group ? `group:${expense.group}` : `expense:${expense.id}`
    const bucket = buckets.get(key)
    if (bucket) bucket.cents += cents
    else buckets.set(key, { key, name: expense.group || expense.name, cents })
  }
  const allocation = [...buckets.values()].sort((a, b) => b.cents - a.cents)
  return { annual, allocation }
}
