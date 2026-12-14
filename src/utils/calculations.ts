import type {
  CalculatedProduct,
  ComparisonResult,
  LedgerEntry,
  ExpenseCategory,
  ExpenseGroup,
  Promotion,
  ProductInput,
  PurchaseHistory,
  PurchaseStats,
  Unit,
} from '../types'

export function parsePositiveNumber(value: string | number): number | null {
  if (typeof value === 'string' && value.trim() === '') return null
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

export function getProductValidation(product: ProductInput): string | null {
  if (!product.name.trim()) return '품목명을 입력해 주세요.'
  if (parsePositiveNumber(product.price) === null) return '가격은 0보다 큰 숫자로 입력해 주세요.'
  if (parsePositiveNumber(product.quantity) === null) return '용량/수량은 0보다 큰 숫자로 입력해 주세요.'
  const discount = product.discountPercent.trim()
    ? Number(product.discountPercent)
    : 0
  if (
    !Number.isFinite(discount) ||
    discount < 0 ||
    discount > 100
  ) {
    return '할인율은 0~100 사이의 숫자로 입력해 주세요.'
  }

  return null
}

export function getUnitLabel(unit: Unit): string {
  if (unit === 'g' || unit === 'ml') return `100${unit}당`
  if (unit === 'ea') return '1개당'
  if (unit === 'roll') return '1롤당'
  if (unit === 'sheet') return '1매당'
  return '1팩/세트당'
}

export function getUnitShortLabel(unit: Unit): string {
  if (unit === 'ea') return '개'
  if (unit === 'roll') return '롤'
  if (unit === 'sheet') return '매'
  if (unit === 'pack') return '팩'
  return unit
}

export function getExpenseCategoryLabel(
  expenseGroup: ExpenseGroup,
  category: ExpenseCategory,
): string {
  return `${expenseGroup} · ${category}`
}

export function calculateUnitPrice(
  price: string | number,
  quantity: string | number,
  unit: Unit,
  promotion: Promotion = 'none',
  discountPercent: string | number = 0,
): CalculatedProduct | null {
  const parsedPrice = parsePositiveNumber(price)
  const parsedQuantity = parsePositiveNumber(quantity)
  if (parsedPrice === null || parsedQuantity === null) return null

  const parsedDiscount =
    typeof discountPercent === 'string' && discountPercent.trim() === ''
      ? 0
      : Number(discountPercent)
  if (
    !Number.isFinite(parsedDiscount) ||
    parsedDiscount < 0 ||
    parsedDiscount > 100
  ) {
    return null
  }

  const baseUnit = unit === 'g' || unit === 'ml' ? 100 : 1
  const totalMultiplier = promotion === '1+1' ? 2 : promotion === '2+1' ? 3 : 1
  const paidMultiplier = promotion === '1+1' ? 1 : promotion === '2+1' ? 2 : 1
  const effectivePaidPrice =
    parsedPrice * paidMultiplier * (1 - parsedDiscount / 100)
  const effectiveQuantity = parsedQuantity * totalMultiplier
  return {
    unitPrice: (effectivePaidPrice / effectiveQuantity) * baseUnit,
    baseUnit,
    unitLabel: getUnitLabel(unit),
    effectivePaidPrice,
    effectiveQuantity,
  }

}

export function calculateComparison(
  productA: ProductInput,
  productB: ProductInput,
): ComparisonResult {
  if (productA.unit !== productB.unit) {
    return { winner: null, difference: 0, savingsPercent: 0, compatible: false }
  }

  const a = calculateUnitPrice(
    productA.price,
    productA.quantity,
    productA.unit,
    productA.promotion,
    productA.discountPercent,
  )
  const b = calculateUnitPrice(
    productB.price,
    productB.quantity,
    productB.unit,
    productB.promotion,
    productB.discountPercent,
  )
  if (!a || !b) {
    return { winner: null, difference: 0, savingsPercent: 0, compatible: true }
  }

  const difference = Math.abs(a.unitPrice - b.unitPrice)
  const higher = Math.max(a.unitPrice, b.unitPrice)
  const winner =
    a.unitPrice === b.unitPrice ? null : a.unitPrice < b.unitPrice ? 'A' : 'B'
  const savingsPercent = higher > 0 ? (difference / higher) * 100 : 0

  return { winner, difference, savingsPercent, compatible: true }
}

export function normalizeItemName(name: string): string {
  return name.trim().replace(/\s+/g, '').toLowerCase()
}

export function getPurchaseStats(
  history: PurchaseHistory[],
  itemName: string,
  unit: Unit,
): PurchaseStats {
  const normalized = normalizeItemName(itemName)
  const matches = history
    .filter(
      (entry) =>
        normalizeItemName(entry.itemName) === normalized && entry.unit === unit,
    )
    .sort(
      (a, b) =>
        new Date(b.purchasedAt).getTime() - new Date(a.purchasedAt).getTime(),
    )

  if (matches.length === 0) {
    return {
      lowestUnitPrice: null,
      previousUnitPrice: null,
      changePercent: null,
      purchaseCount: 0,
    }
  }

  const lowestUnitPrice = Math.min(...matches.map((entry) => entry.unitPrice))
  const latest = matches[0]
  const previous = matches[1]
  const changePercent =
    previous && previous.unitPrice > 0
      ? ((latest.unitPrice - previous.unitPrice) / previous.unitPrice) * 100
      : null

  return {
    lowestUnitPrice,
    previousUnitPrice: previous?.unitPrice ?? null,
    changePercent,
    purchaseCount: matches.length,
  }
}

export function getCurrentMonthSpend(history: PurchaseHistory[]): number {
  const now = new Date()
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  return history
    .filter((entry) => entry.purchasedAt.slice(0, 7) === monthPrefix)
    .reduce((sum, entry) => sum + entry.price, 0)
}

export function getMonthSpend(
  history: PurchaseHistory[],
  monthKey: string,
): number {
  return history
    .filter((entry) => entry.purchasedAt.slice(0, 7) === monthKey)
    .reduce((sum, entry) => sum + entry.price, 0)
}

export function getCurrentMonthLedgerSpend(ledger: LedgerEntry[]): number {
  const now = new Date()
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  return ledger
    .filter((entry) => entry.date.slice(0, 7) === monthPrefix)
    .reduce((sum, entry) => sum + entry.amount, 0)
}

export function getMonthLedgerSpend(
  ledger: LedgerEntry[],
  monthKey: string,
): number {
  return ledger
    .filter((entry) => entry.date.slice(0, 7) === monthKey)
    .reduce((sum, entry) => sum + entry.amount, 0)
}

export function getBudgetStats(
  monthlyBudget: number,
  history: PurchaseHistory[],
  ledger: LedgerEntry[] = [],
  monthKey?: string,
) {
  const safeBudget =
    Number.isFinite(monthlyBudget) && monthlyBudget > 0 ? monthlyBudget : 0
  const currentMonth = new Date()
  const resolvedMonth =
    monthKey ??
    `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}`
  const spent =
    getMonthSpend(history, resolvedMonth) +
    getMonthLedgerSpend(ledger, resolvedMonth)
  const foodSpend =
    history
      .filter(
        (entry) =>
          entry.purchasedAt.slice(0, 7) === resolvedMonth &&
          (entry.expenseGroup ?? '식비') === '식비',
      )
      .reduce((sum, entry) => sum + entry.price, 0) +
    ledger
      .filter(
        (entry) =>
          entry.date.slice(0, 7) === resolvedMonth &&
          entry.expenseGroup === '식비',
      )
      .reduce((sum, entry) => sum + entry.amount, 0)
  const livingSpend =
    history
      .filter(
        (entry) =>
          entry.purchasedAt.slice(0, 7) === resolvedMonth &&
          entry.expenseGroup === '생필품/생활비',
      )
      .reduce((sum, entry) => sum + entry.price, 0) +
    ledger
      .filter(
        (entry) =>
          entry.date.slice(0, 7) === resolvedMonth &&
          entry.expenseGroup === '생필품/생활비',
      )
      .reduce((sum, entry) => sum + entry.amount, 0)
  const remaining = safeBudget > 0 ? Math.max(0, safeBudget - spent) : 0
  const usedPercent =
    safeBudget > 0 ? Math.min(100, (spent / safeBudget) * 100) : 0

  return {
    safeBudget,
    spent,
    remaining,
    usedPercent,
    foodSpend,
    livingSpend,
  }
}

export function getCurrentMonthKey(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number)
  if (!year || !month) return monthKey
  return `${year}년 ${month}월`
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('ko-KR', {
    maximumFractionDigits: 0,
  }).format(value)
}
