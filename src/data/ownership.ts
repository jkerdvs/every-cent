export type InvestmentTransactionType = 'buy' | 'sell'

export type InvestmentTransaction = {
  id: number
  date: number
  type: InvestmentTransactionType
  accountId: string
  accountName: string
  ticker: string
  shares: number
  amountCents: number
  totalProceedsCents?: number
  netGainLossCents?: number
  costBasisRemovedCents?: number
  affectsBalance?: boolean
  affectsPosition?: boolean
}

export function parseInvestmentAccountColor(value: unknown) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
    ? value.toLowerCase()
    : null
}

export const INVESTMENT_TRANSACTIONS_STORAGE_KEY =
  'every-cent-ownership-investment-transactions'
export const INVESTMENT_ACCOUNTS_STORAGE_KEY =
  'every-cent-ownership-investment-accounts'

export function loadInvestmentTransactions() {
  const savedTransactions = localStorage.getItem(
    INVESTMENT_TRANSACTIONS_STORAGE_KEY,
  )

  if (!savedTransactions) return []

  try {
    const parsedTransactions = JSON.parse(savedTransactions)

    if (!Array.isArray(parsedTransactions)) return []

    return parsedTransactions
      .map((transaction): InvestmentTransaction | null => {
        const type =
          transaction.type === 'sell' || transaction.type === 'buy'
            ? transaction.type
            : null
        const ticker =
          typeof transaction.ticker === 'string'
            ? transaction.ticker.trim().toUpperCase()
            : ''
        const shares =
          typeof transaction.shares === 'number' &&
          Number.isFinite(transaction.shares)
            ? transaction.shares
            : 0
        const amountCents =
          typeof transaction.amountCents === 'number' &&
          Number.isFinite(transaction.amountCents)
            ? transaction.amountCents
            : 0
        const totalProceedsCents =
          typeof transaction.totalProceedsCents === 'number' &&
          Number.isFinite(transaction.totalProceedsCents)
            ? Math.round(transaction.totalProceedsCents)
            : undefined
        const netGainLossCents =
          typeof transaction.netGainLossCents === 'number' &&
          Number.isFinite(transaction.netGainLossCents)
            ? Math.round(transaction.netGainLossCents)
            : undefined
        const costBasisRemovedCents =
          typeof transaction.costBasisRemovedCents === 'number' &&
          Number.isFinite(transaction.costBasisRemovedCents)
            ? Math.round(transaction.costBasisRemovedCents)
            : undefined
        const affectsBalance = transaction.affectsBalance !== false
        const affectsPosition = transaction.affectsPosition !== false

        if (
          !type ||
          !ticker ||
          shares <= 0 ||
          (type === 'buy' && amountCents <= 0 && affectsBalance) ||
          (type === 'sell' && amountCents < 0 && affectsBalance)
        ) {
          return null
        }

        return {
          id:
            typeof transaction.id === 'number'
              ? transaction.id
              : Date.now(),
          date:
            typeof transaction.date === 'number' &&
            Number.isFinite(transaction.date)
              ? transaction.date
              : 0,
          type,
          accountId:
            typeof transaction.accountId === 'string'
              ? transaction.accountId
              : '',
          accountName:
            typeof transaction.accountName === 'string'
              ? transaction.accountName
              : '',
          ticker,
          shares,
          amountCents,
          totalProceedsCents,
          netGainLossCents,
          costBasisRemovedCents,
          affectsBalance,
          affectsPosition,
        }
      })
      .filter((transaction): transaction is InvestmentTransaction =>
        Boolean(transaction),
      )
  } catch {
    return []
  }
}

export function getInvestmentCashAdjustmentForAccount(accountId: string) {
  return (
    getInvestmentStartingCashForAccount(accountId) +
    loadInvestmentTransactions()
      .filter(
        (transaction) =>
          transaction.accountId === accountId &&
          transaction.affectsBalance !== false,
      )
      .reduce((total, transaction) => {
        if (transaction.type === 'buy') {
          return total - transaction.amountCents
        }

        return total + transaction.amountCents
      }, 0)
  )
}

export function getInvestmentStartingCashForAccount(accountId: string) {
  const savedConfigs = localStorage.getItem(INVESTMENT_ACCOUNTS_STORAGE_KEY)

  if (!savedConfigs) return 0

  try {
    const parsedConfigs = JSON.parse(savedConfigs)

    if (!Array.isArray(parsedConfigs)) return 0

    return parsedConfigs
      .filter((config) => config.accountId === accountId)
      .reduce((total, config) => {
        if (
          typeof config.startingCashCents !== 'number' ||
          !Number.isFinite(config.startingCashCents)
        ) {
          return total
        }

        return total + Math.round(config.startingCashCents)
      }, 0)
  } catch {
    return 0
  }
}
