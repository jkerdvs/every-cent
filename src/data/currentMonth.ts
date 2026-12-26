export type TransactionKind =
  | 'transaction'
  | 'transfer'
  | 'creditPurchase'
  | 'creditPayment'

type BaseTransaction = {
  id: number
  transactionNo: number
  date?: number
  amountCents: number
  comments: string
}

export type Transaction = BaseTransaction & {
  kind?: 'transaction'
  category: string
  subcategory: string
  medium: string
  type: string
}

export type TransferTransaction = BaseTransaction & {
  kind: 'transfer'
  category: 'Transfer'
  subcategory: string
  medium: string
  type: 'Transfer'
  transferId: string
  fromMedium: string
  toMedium: string
}

export type CreditPurchaseTransaction = BaseTransaction & {
  kind: 'creditPurchase'
  category: string
  subcategory: string
  medium: string
  type: 'Credit Purchase'
  creditAccountId: string
  creditAccountName: string
}

export type CreditPaymentTransaction = BaseTransaction & {
  kind: 'creditPayment'
  category: 'Credit Payment'
  subcategory: string
  medium: string
  type: 'Credit Payment'
  paymentId: string
  sourceAccountId: string
  sourceAccountName: string
  creditAccountId: string
  creditAccountName: string
}

export type CurrentMonthEntry =
  | Transaction
  | TransferTransaction
  | CreditPurchaseTransaction
  | CreditPaymentTransaction

export const CURRENT_MONTH_TRANSACTIONS_KEY =
  'every-cent-september-2026-transactions'

export function isTransferTransaction(
  transaction: CurrentMonthEntry,
): transaction is TransferTransaction {
  return transaction.kind === 'transfer'
}

export function isCreditPurchaseTransaction(
  transaction: CurrentMonthEntry,
): transaction is CreditPurchaseTransaction {
  return transaction.kind === 'creditPurchase'
}

export function isCreditPaymentTransaction(
  transaction: CurrentMonthEntry,
): transaction is CreditPaymentTransaction {
  return transaction.kind === 'creditPayment'
}

export function loadCurrentMonthTransactions() {
  const savedTransactions = localStorage.getItem(
    CURRENT_MONTH_TRANSACTIONS_KEY,
  )

  if (!savedTransactions) return []

  try {
    const parsedTransactions = JSON.parse(savedTransactions)

    if (!Array.isArray(parsedTransactions)) return []

    return renumberCurrentMonthTransactions(
      parsedTransactions
        .map((transaction): CurrentMonthEntry | null => {
          if (
            typeof transaction !== 'object' ||
            transaction === null ||
            typeof transaction.id !== 'number' ||
            typeof transaction.amountCents !== 'number' ||
            typeof transaction.comments !== 'string'
          ) {
            return null
          }

          return {
            ...transaction,
            transactionNo:
              typeof transaction.transactionNo === 'number' &&
              Number.isFinite(transaction.transactionNo)
                ? Math.trunc(transaction.transactionNo)
                : 0,
            date:
              typeof transaction.date === 'number' &&
              Number.isFinite(transaction.date)
                ? transaction.date
                : undefined,
          } as CurrentMonthEntry
        })
        .filter((transaction): transaction is CurrentMonthEntry =>
          Boolean(transaction),
        ),
    )
  } catch {
    return []
  }
}

export function renumberCurrentMonthTransactions(
  transactions: CurrentMonthEntry[],
) {
  return transactions.map((transaction, index) => ({
    ...transaction,
    transactionNo: index + 1,
  }))
}
