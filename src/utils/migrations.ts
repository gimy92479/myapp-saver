import type {
  BudgetSettings,
  ChecklistItem,
  ExpenseCategory,
  ExpenseGroup,
  LedgerEntry,
  PurchaseHistory,
  Unit,
} from '../types'
import {
  isChecklistItem,
  isLedgerEntry,
  isPurchaseHistory,
} from './backup'

const categoryGroups: Record<string, ExpenseGroup> = {
  식재료: '식비',
  외식: '식비',
  배달: '식비',
  생활용품: '생필품/생활비',
  기타: '생필품/생활비',
  신선식품: '식비',
  '가공식품/간식': '식비',
  '외식/배달': '식비',
  '세탁/주방세제': '생필품/생활비',
  '욕실/위생용품': '생필품/생활비',
  '생활잡화/기타': '생필품/생활비',
}

function migrateCategory(value: string): ExpenseCategory {
  if (value === '식재료') return '신선식품'
  if (value === '외식' || value === '배달') return '외식/배달'
  if (value === '생활용품' || value === '기타') return '생활잡화/기타'
  return value as ExpenseCategory
}

export function migratePurchaseHistory(value: unknown): PurchaseHistory | null {
  if (!isPurchaseHistory(value)) return null
  const entry = value as PurchaseHistory
  return {
    ...entry,
    expenseGroup: entry.expenseGroup ?? '식비',
    category: entry.category ?? '신선식품',
  }
}

export function migrateLedgerEntry(value: unknown): LedgerEntry | null {
  if (!isLedgerEntry(value)) return null
  const entry = value as Partial<LedgerEntry> & {
    category: string
    expenseGroup?: ExpenseGroup
  }
  const category = migrateCategory(entry.category)
  return {
    id: entry.id ?? '',
    date: entry.date ?? '',
    expenseGroup:
      entry.expenseGroup ?? categoryGroups[entry.category] ?? '식비',
    category,
    description: entry.description ?? '',
    amount: entry.amount ?? 0,
    createdAt: entry.createdAt ?? '',
  }
}

export function migrateChecklistItem(value: unknown): ChecklistItem | null {
  if (!isChecklistItem(value)) return null
  const item = value as ChecklistItem
  return {
    ...item,
    expenseGroup: item.expenseGroup ?? '식비',
    category: item.category ?? '신선식품',
    favorite: item.favorite ?? false,
  }
}

export function migrateBudgetSettings(value: unknown): BudgetSettings {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { monthlyBudget: 0, updatedAt: '' }
  }
  const budget = value as Partial<BudgetSettings>
  const monthlyBudgets =
    budget.monthlyBudgets &&
    typeof budget.monthlyBudgets === 'object' &&
    !Array.isArray(budget.monthlyBudgets)
      ? Object.fromEntries(
          Object.entries(budget.monthlyBudgets).filter(
            ([, amount]) =>
              typeof amount === 'number' &&
              Number.isFinite(amount) &&
              amount >= 0,
          ),
        )
      : undefined
  const monthlyLivingBudgets =
    budget.monthlyLivingBudgets &&
    typeof budget.monthlyLivingBudgets === 'object' &&
    !Array.isArray(budget.monthlyLivingBudgets)
      ? Object.fromEntries(
          Object.entries(budget.monthlyLivingBudgets).filter(
            ([, amount]) =>
              typeof amount === 'number' &&
              Number.isFinite(amount) &&
              amount >= 0,
          ),
        )
      : monthlyBudgets

  return {
    monthlyBudget:
      typeof budget.monthlyBudget === 'number' ? budget.monthlyBudget : 0,
    updatedAt: typeof budget.updatedAt === 'string' ? budget.updatedAt : '',
    monthlyBudgets,
    monthlyLivingBudgets,
  }
}

export function getDefaultExpenseFields(
  unit: Unit,
): { expenseGroup: ExpenseGroup; category: ExpenseCategory } {
  if (unit === 'g' || unit === 'ml' || unit === 'ea') {
    return { expenseGroup: '식비', category: '신선식품' }
  }
  return {
    expenseGroup: '생필품/생활비',
    category: '생활잡화/기타',
  }
}
