import type {
  BackupPayload,
  BudgetSettings,
  ChecklistItem,
  CustomProduct,
  LedgerEntry,
  MyStore,
  PurchaseHistory,
} from '../types'
import { STORAGE_KEYS } from './storage'

const VALID_KEYS = new Set([
  'budget',
  'history',
  'checklist',
  'checklistDetails',
  'myStores',
  'defaultStore',
  'customProducts',
  'ledger',
  'apiCache',
] as const)

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

export function isBudgetSettings(value: unknown): value is BudgetSettings {
  if (!isObject(value)) return false
  return (
    typeof value.monthlyBudget === 'number' &&
    Number.isFinite(value.monthlyBudget) &&
    value.monthlyBudget >= 0 &&
    typeof value.updatedAt === 'string'
    &&
    (value.monthlyBudgets === undefined ||
      (isObject(value.monthlyBudgets) &&
        Object.values(value.monthlyBudgets).every(
          (amount) =>
            typeof amount === 'number' &&
            Number.isFinite(amount) &&
            amount >= 0,
        )))
    &&
    (value.monthlyLivingBudgets === undefined ||
      (isObject(value.monthlyLivingBudgets) &&
        Object.values(value.monthlyLivingBudgets).every(
          (amount) =>
            typeof amount === 'number' &&
            Number.isFinite(amount) &&
            amount >= 0,
        )))
  )
}

export function isPurchaseHistory(value: unknown): value is PurchaseHistory {
  if (!isObject(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.itemName === 'string' &&
    typeof value.price === 'number' &&
    Number.isFinite(value.price) &&
    value.price > 0 &&
    typeof value.quantity === 'number' &&
    Number.isFinite(value.quantity) &&
    value.quantity > 0 &&
    (value.unit === 'g' ||
      value.unit === 'ml' ||
      value.unit === 'ea' ||
      value.unit === 'roll' ||
      value.unit === 'sheet' ||
      value.unit === 'pack') &&
    typeof value.unitPrice === 'number' &&
    Number.isFinite(value.unitPrice) &&
    value.unitPrice > 0 &&
    typeof value.purchasedAt === 'string'
    &&
    (value.storeId === undefined || typeof value.storeId === 'string')
    &&
    (value.storeName === undefined || typeof value.storeName === 'string')
  )
}

export function isLedgerEntry(value: unknown): value is LedgerEntry {
  if (!isObject(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.date === 'string' &&
    (value.category === '신선식품' ||
      value.category === '가공식품/간식' ||
      value.category === '외식/배달' ||
      value.category === '세탁/주방세제' ||
      value.category === '욕실/위생용품' ||
      value.category === '생활잡화/기타' ||
      value.category === '식재료' ||
      value.category === '외식' ||
      value.category === '배달' ||
      value.category === '생활용품' ||
      value.category === '기타') &&
    typeof value.description === 'string' &&
    typeof value.amount === 'number' &&
    Number.isFinite(value.amount) &&
    value.amount > 0 &&
    typeof value.createdAt === 'string'
  )
}

export function isChecklistItem(value: unknown): value is ChecklistItem {
  if (!isObject(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.quantity === 'number' &&
    Number.isFinite(value.quantity) &&
    value.quantity > 0 &&
    (value.unit === 'g' ||
      value.unit === 'ml' ||
      value.unit === 'ea' ||
      value.unit === 'roll' ||
      value.unit === 'sheet' ||
      value.unit === 'pack') &&
    typeof value.estimatedPrice === 'number' &&
    Number.isFinite(value.estimatedPrice) &&
    value.estimatedPrice >= 0 &&
    typeof value.checked === 'boolean' &&
    (value.favorite === undefined || typeof value.favorite === 'boolean') &&
    (value.presetId === undefined || typeof value.presetId === 'string') &&
    (value.storeId === undefined || typeof value.storeId === 'string') &&
    (value.storeName === undefined || typeof value.storeName === 'string')
  )
}

export function isMyStore(value: unknown): value is MyStore {
  if (!isObject(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.brand === 'string' &&
    typeof value.address === 'string' &&
    typeof value.lat === 'number' &&
    Number.isFinite(value.lat) &&
    typeof value.lng === 'number' &&
    Number.isFinite(value.lng) &&
    typeof value.consumerStoreId === 'string' &&
    typeof value.createdAt === 'string'
  )
}

export function isCustomProduct(value: unknown): value is CustomProduct {
  if (!isObject(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    (value.unit === 'g' ||
      value.unit === 'ml' ||
      value.unit === 'ea' ||
      value.unit === 'roll' ||
      value.unit === 'sheet' ||
      value.unit === 'pack') &&
    typeof value.defaultAmount === 'number' &&
    Number.isFinite(value.defaultAmount) &&
    value.defaultAmount > 0 &&
    (value.expenseGroup === '식비' ||
      value.expenseGroup === '생필품/생활비') &&
    (value.category === '신선식품' ||
      value.category === '가공식품/간식' ||
      value.category === '외식/배달' ||
      value.category === '세탁/주방세제' ||
      value.category === '욕실/위생용품' ||
      value.category === '생활잡화/기타') &&
    typeof value.createdAt === 'string'
  )
}

function isApiCache(value: unknown): boolean {
  if (!isObject(value)) return false
  return Object.values(value).every(
    (entry) =>
      isObject(entry) &&
      typeof entry.timestamp === 'number' &&
      Number.isFinite(entry.timestamp) &&
      isObject(entry.quote) &&
      typeof entry.quote.price === 'number' &&
      Number.isFinite(entry.quote.price) &&
      entry.quote.price > 0 &&
      (entry.quote.unit === 'g' ||
        entry.quote.unit === 'ml' ||
        entry.quote.unit === 'ea' ||
        entry.quote.unit === 'roll' ||
        entry.quote.unit === 'sheet' ||
        entry.quote.unit === 'pack'),
  )
}

export function validateBackupPayload(value: unknown): value is BackupPayload {
  if (!isObject(value) || value.version !== 1 || !isObject(value.data)) {
    return false
  }

  const data = value.data
  for (const key of Object.keys(data)) {
    if (!VALID_KEYS.has(key as (typeof VALID_KEYS extends Set<infer T> ? T : never))) {
      return false
    }
  }

  if (
    data.budget !== undefined &&
    !isBudgetSettings(data.budget)
  ) {
    return false
  }
  if (
    data.history !== undefined &&
    (!Array.isArray(data.history) ||
      !data.history.every(isPurchaseHistory))
  ) {
    return false
  }
  if (
    data.checklist !== undefined &&
    (!Array.isArray(data.checklist) ||
      !data.checklist.every((item) => typeof item === 'string'))
  ) {
    return false
  }
  if (
    data.checklistDetails !== undefined &&
    (!Array.isArray(data.checklistDetails) ||
      !data.checklistDetails.every(isChecklistItem))
  ) {
    return false
  }
  if (
    data.myStores !== undefined &&
    (!Array.isArray(data.myStores) || !data.myStores.every(isMyStore))
  ) {
    return false
  }
  if (
    data.customProducts !== undefined &&
    (!Array.isArray(data.customProducts) ||
      !data.customProducts.every(isCustomProduct))
  ) {
    return false
  }
  if (
    data.defaultStore !== undefined &&
    typeof data.defaultStore !== 'string'
  ) {
    return false
  }
  if (
    data.ledger !== undefined &&
    (!Array.isArray(data.ledger) || !data.ledger.every(isLedgerEntry))
  ) {
    return false
  }
  if (data.apiCache !== undefined && !isApiCache(data.apiCache)) {
    return false
  }

  return typeof value.exportedAt === 'string'
}

export function createBackupPayload(
  data: BackupPayload['data'],
): BackupPayload {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  }
}

export function downloadBackup(payload: BackupPayload): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `장보기단가비교노트-${new Date().toISOString().slice(0, 10)}.json`
  anchor.click()
  URL.revokeObjectURL(url)
}

export function parseBackup(text: string): BackupPayload | null {
  try {
    const value: unknown = JSON.parse(text)
    return validateBackupPayload(value) ? value : null
  } catch {
    return null
  }
}

export function storageKeyForBackup(key: keyof BackupPayload['data']): string {
  const map: Record<keyof BackupPayload['data'], string> = {
    budget: STORAGE_KEYS.budget,
    history: STORAGE_KEYS.history,
    checklist: STORAGE_KEYS.checklist,
    checklistDetails: STORAGE_KEYS.checklistDetails,
    myStores: STORAGE_KEYS.myStores,
    defaultStore: STORAGE_KEYS.defaultStore,
    customProducts: STORAGE_KEYS.customProducts,
    ledger: STORAGE_KEYS.ledger,
    apiCache: STORAGE_KEYS.apiCache,
  }
  return map[key]
}
