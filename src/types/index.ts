export type Unit = 'g' | 'ml' | 'ea' | 'roll' | 'sheet' | 'pack'

export type ExpenseGroup = '식비' | '생필품/생활비'

export type ExpenseCategory =
  | '신선식품'
  | '가공식품/간식'
  | '외식/배달'
  | '세탁/주방세제'
  | '욕실/위생용품'
  | '생활잡화/기타'

export type Promotion = 'none' | '1+1' | '2+1'

export type StorePriceSource = 'my_record' | 'public_api' | 'fallback'

export interface Preset {
  id: string
  name: string
  unit: Unit
  defaultQuantity: number
  emoji: string
  expenseGroup: ExpenseGroup
  category: ExpenseCategory
}

export interface ProductInput {
  name: string
  price: string
  quantity: string
  unit: Unit
  promotion: Promotion
  discountPercent: string
  expenseGroup: ExpenseGroup
  category: ExpenseCategory
  storeId?: string
  storeName?: string
}

export interface CalculatedProduct {
  unitPrice: number
  baseUnit: number
  unitLabel: string
  effectivePaidPrice: number
  effectiveQuantity: number
}

export interface ComparisonResult {
  winner: 'A' | 'B' | null
  difference: number
  savingsPercent: number
  compatible: boolean
}

export interface PurchaseHistory {
  id: string
  itemName: string
  price: number
  quantity: number
  unit: Unit
  unitPrice: number
  purchasedAt: string
  expenseGroup?: ExpenseGroup
  category?: ExpenseCategory
  storeId?: string
  storeName?: string
}

export interface BudgetSettings {
  monthlyBudget: number
  updatedAt: string
  monthlyBudgets?: Record<string, number>
  monthlyLivingBudgets?: Record<string, number>
}

export interface LedgerEntry {
  id: string
  date: string
  expenseGroup: ExpenseGroup
  category: ExpenseCategory
  description: string
  amount: number
  createdAt: string
}

export interface ChecklistItem {
  id: string
  name: string
  quantity: number
  unit: Unit
  estimatedPrice: number
  checked: boolean
  favorite?: boolean
  presetId?: string
  expenseGroup?: ExpenseGroup
  category?: ExpenseCategory
  storeId?: string
  storeName?: string
}

export interface CustomProduct {
  id: string
  name: string
  unit: Unit
  defaultAmount: number
  expenseGroup: ExpenseGroup
  category: ExpenseCategory
  createdAt: string
}

export interface BackupPayload {
  version: 1
  exportedAt: string
  data: Partial<
    Record<
      | 'budget'
      | 'history'
      | 'checklist'
      | 'checklistDetails'
      | 'myStores'
      | 'defaultStore'
      | 'customProducts'
      | 'ledger'
      | 'apiCache',
      unknown
    >
  >
}

export interface PurchaseStats {
  lowestUnitPrice: number | null
  previousUnitPrice: number | null
  changePercent: number | null
  purchaseCount: number
}

export interface MarketPriceQuote {
  price: number
  unit: Unit
  source: 'api' | 'cache' | 'fallback'
}

export interface MarketPriceResult {
  quote: MarketPriceQuote | null
  source: 'api' | 'cache' | 'fallback'
  message?: string
}

export interface ApiCacheEntry {
  timestamp: number
  quote: MarketPriceQuote
}

export interface MyStore {
  id: string
  name: string
  brand: string
  address: string
  lat: number
  lng: number
  consumerStoreId: string
  createdAt: string
}

export interface StoreProductPrice {
  storeId: string
  itemName: string
  productName: string
  price: number
  amount: number
  unit: Unit
  unitPrice: number
  isSale: boolean
  updatedAt: string
  expenseGroup?: ExpenseGroup
  category?: ExpenseCategory
  storeName?: string
  source: StorePriceSource
  sourceLabel: string
}
