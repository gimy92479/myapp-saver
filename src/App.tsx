import { useState } from 'react'
import { BudgetPanel } from './components/BudgetPanel'
import { BackupPanel } from './components/BackupPanel'
import { ChecklistPanel } from './components/ChecklistPanel'
import { ComparisonPanel } from './components/ComparisonPanel'
import { HistoryPanel } from './components/HistoryPanel'
import { LedgerPanel } from './components/LedgerPanel'
import { MarketPriceCard } from './components/MarketPriceCard'
import { MyStoresPanel } from './components/MyStoresPanel'
import { PresetGrid } from './components/PresetGrid'
import { ProductCard } from './components/ProductCard'
import { SavingsReport } from './components/SavingsReport'
import { StoreComparisonCard } from './components/StoreComparisonCard'
import { presets } from './data/presets'
import type {
  BudgetSettings,
  BackupPayload,
  ChecklistItem,
  LedgerEntry,
  MyStore,
  Preset,
  ProductInput,
  PurchaseHistory,
  StoreProductPrice,
} from './types'
import {
  createBackupPayload,
  downloadBackup,
  isMyStore,
  parseBackup,
  storageKeyForBackup,
} from './utils/backup'
import {
  migrateBudgetSettings,
  migrateChecklistItem,
  migrateLedgerEntry,
  migratePurchaseHistory,
} from './utils/migrations'
import {
  calculateComparison,
  calculateUnitPrice,
  getCurrentMonthKey,
  getProductValidation,
  parsePositiveNumber,
} from './utils/calculations'
import {
  readStorage,
  STORAGE_KEYS,
  writeStorage,
} from './utils/storage'

const emptyProduct: ProductInput = {
  name: '',
  price: '',
  quantity: '',
  unit: 'g',
  promotion: 'none',
  discountPercent: '',
  expenseGroup: '식비',
  category: '신선식품',
}

function readHistory(): PurchaseHistory[] {
  const value = readStorage<unknown>(STORAGE_KEYS.history, [])
  if (!Array.isArray(value)) return []
  const migrated = value
    .map(migratePurchaseHistory)
    .filter((entry): entry is PurchaseHistory => entry !== null)
  writeStorage(STORAGE_KEYS.history, migrated)
  return migrated
}

function readChecklist(): string[] {
  const value = readStorage<unknown>(STORAGE_KEYS.checklist, [])
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : []
}

function readLedger(): LedgerEntry[] {
  const value = readStorage<unknown>(STORAGE_KEYS.ledger, [])
  if (!Array.isArray(value)) return []
  const migrated = value
    .map(migrateLedgerEntry)
    .filter((entry): entry is LedgerEntry => entry !== null)
  writeStorage(STORAGE_KEYS.ledger, migrated)
  return migrated
}

function readMyStores(): MyStore[] {
  const value = readStorage<unknown>(STORAGE_KEYS.myStores, [])
  return Array.isArray(value) ? value.filter(isMyStore).slice(0, 5) : []
}

function normalizeChecklistDetails(
  value: unknown,
  checkedPresetIds: string[],
): ChecklistItem[] {
  const details = Array.isArray(value)
    ? value
        .map(migrateChecklistItem)
        .filter((item): item is ChecklistItem => item !== null)
    : []
  const merged = details.map((item) =>
    item.presetId
      ? { ...item, checked: checkedPresetIds.includes(item.presetId) }
      : item,
  )

  presets.forEach((preset) => {
    if (!merged.some((item) => item.presetId === preset.id)) {
      merged.push({
        id: `preset-${preset.id}`,
        name: preset.name,
        quantity: preset.defaultQuantity,
        unit: preset.unit,
        estimatedPrice: 0,
        checked: checkedPresetIds.includes(preset.id),
        presetId: preset.id,
        expenseGroup: preset.expenseGroup,
        category: preset.category,
      })
    }
  })

  return merged
}

function readChecklistDetails(checkedPresetIds: string[]): ChecklistItem[] {
  const migrated = normalizeChecklistDetails(
    readStorage<unknown>(STORAGE_KEYS.checklistDetails, []),
    checkedPresetIds,
  )
  writeStorage(STORAGE_KEYS.checklistDetails, migrated)
  return migrated
}

function readBudgetValue(value: unknown): BudgetSettings {
  return migrateBudgetSettings(value)
}

function readBudget(): BudgetSettings {
  const migrated = readBudgetValue(
    readStorage<unknown>(STORAGE_KEYS.budget, {}),
  )
  writeStorage(STORAGE_KEYS.budget, migrated)
  return migrated
}

function createHistoryId() {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`
}

export default function App() {
  const [productA, setProductA] = useState<ProductInput>(emptyProduct)
  const [productB, setProductB] = useState<ProductInput>(emptyProduct)
  const [history, setHistory] = useState<PurchaseHistory[]>(readHistory)
  const [budget, setBudget] = useState<BudgetSettings>(readBudget)
  const [checklist, setChecklist] = useState<string[]>(readChecklist)
  const [ledger, setLedger] = useState<LedgerEntry[]>(readLedger)
  const [myStores, setMyStores] = useState<MyStore[]>(readMyStores)
  const [storeMapOpen, setStoreMapOpen] = useState(false)
  const [checklistDetails, setChecklistDetails] = useState<ChecklistItem[]>(() =>
    readChecklistDetails(checklist),
  )
  const [storageNotice, setStorageNotice] = useState('')
  const currentMonth = getCurrentMonthKey()
  const [selectedMonth, setSelectedMonth] = useState(currentMonth)
  const availableMonths = [
    ...new Set([
      currentMonth,
      ...history.map((entry) => entry.purchasedAt.slice(0, 7)),
      ...ledger.map((entry) => entry.date.slice(0, 7)),
      ...Object.keys(budget.monthlyBudgets ?? {}),
      ...Object.keys(budget.monthlyLivingBudgets ?? {}),
    ]),
  ].sort((a, b) => b.localeCompare(a))

  const aResult = calculateUnitPrice(
    productA.price,
    productA.quantity,
    productA.unit,
    productA.promotion,
    productA.discountPercent,
  )
  const bResult = calculateUnitPrice(
    productB.price,
    productB.quantity,
    productB.unit,
    productB.promotion,
    productB.discountPercent,
  )
  const comparison = calculateComparison(productA, productB)

  function persistHistory(next: PurchaseHistory[]) {
    setHistory(next)
    if (!writeStorage(STORAGE_KEYS.history, next)) {
      setStorageNotice('localStorage 용량 또는 권한 문제로 이력 저장에 실패했습니다.')
    }
  }

  function persistLedger(next: LedgerEntry[]) {
    setLedger(next)
    if (!writeStorage(STORAGE_KEYS.ledger, next)) {
      setStorageNotice('localStorage 용량 또는 권한 문제로 가계부 저장에 실패했습니다.')
    }
  }

  function persistChecklistDetails(next: ChecklistItem[]) {
    setChecklistDetails(next)
    const nextChecklist = next
      .filter((item) => item.checked && item.presetId)
      .map((item) => item.presetId as string)
    setChecklist(nextChecklist)
    if (
      !writeStorage(STORAGE_KEYS.checklistDetails, next) ||
      !writeStorage(STORAGE_KEYS.checklist, nextChecklist)
    ) {
      setStorageNotice('체크리스트 저장에 실패했습니다.')
    }
  }

  function persistMyStores(next: MyStore[]) {
    setMyStores(next)
    if (!writeStorage(STORAGE_KEYS.myStores, next)) {
      setStorageNotice('나의 마트 저장에 실패했습니다.')
    }
  }

  function addMyStore(store: MyStore) {
    if (myStores.length >= 5) {
      setStorageNotice('나의 마트는 최대 5곳까지 등록할 수 있습니다.')
      return
    }
    if (
      myStores.some(
        (existing) =>
          existing.consumerStoreId === store.consumerStoreId,
      )
    ) {
      setStorageNotice('이미 등록된 나의 마트입니다.')
      return
    }
    persistMyStores([...myStores, store])
    setStorageNotice(`${store.name}을(를) 나의 마트에 추가했습니다.`)
  }

  function removeMyStore(id: string) {
    persistMyStores(myStores.filter((store) => store.id !== id))
    setStorageNotice('나의 마트에서 삭제했습니다.')
  }

  function addChecklistItem(item: Omit<ChecklistItem, 'id' | 'checked'>) {
    const nextItem: ChecklistItem = {
      ...item,
      id: createHistoryId(),
      checked: true,
    }
    persistChecklistDetails([nextItem, ...checklistDetails])
    setStorageNotice(`${item.name}을(를) 체크리스트에 추가했습니다.`)
  }

  function updateChecklistItem(id: string, patch: Partial<ChecklistItem>) {
    if (
      patch.estimatedPrice !== undefined &&
      (!Number.isFinite(patch.estimatedPrice) || patch.estimatedPrice < 0)
    ) {
      setStorageNotice('예상 금액은 0 이상의 숫자로 입력해 주세요.')
      return
    }
    if (
      patch.quantity !== undefined &&
      (!Number.isFinite(patch.quantity) || patch.quantity <= 0)
    ) {
      setStorageNotice('용량/수량은 0보다 큰 숫자로 입력해 주세요.')
      return
    }
    if (patch.name !== undefined && patch.name.trim() === '') {
      setStorageNotice('품목명을 입력해 주세요.')
      return
    }
    persistChecklistDetails(
      checklistDetails.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    )
  }

  function deleteChecklistItem(id: string) {
    persistChecklistDetails(
      checklistDetails.filter((item) => item.id !== id),
    )
    setStorageNotice('체크리스트 품목을 삭제했습니다.')
  }

  function bulkConfirmChecklist() {
    const checked = checklistDetails.filter((item) => item.checked)
    const valid = checked.filter(
      (item) =>
        item.estimatedPrice > 0 &&
        item.quantity > 0 &&
        Number.isFinite(item.estimatedPrice) &&
        Number.isFinite(item.quantity),
    )
    if (valid.length === 0) {
      setStorageNotice('체크된 품목의 예상 금액과 용량을 입력해 주세요.')
      return
    }

    const purchasedAt = new Date().toISOString()
    const entries: PurchaseHistory[] = []
    for (const item of valid) {
      const result = calculateUnitPrice(
        item.estimatedPrice,
        item.quantity,
        item.unit,
      )
      if (!result) {
        setStorageNotice(`${item.name}의 단위 가격을 계산할 수 없습니다.`)
        return
      }
      entries.push({
        id: createHistoryId(),
        itemName: item.name,
        price: item.estimatedPrice,
        quantity: item.quantity,
        unit: item.unit,
        unitPrice: result.unitPrice,
        purchasedAt,
        expenseGroup: item.expenseGroup ?? '식비',
        category: item.category ?? '신선식품',
      })
    }
    persistHistory([...entries, ...history])
    const confirmedIds = new Set(valid.map((item) => item.id))
    persistChecklistDetails(
      checklistDetails.map((item) =>
        confirmedIds.has(item.id) ? { ...item, checked: false } : item,
      ),
    )
    setStorageNotice(
      valid.length === checked.length
        ? `${valid.length}개 품목을 구매 내역으로 확정했습니다.`
        : `${valid.length}개 품목을 확정했습니다. 나머지는 금액·용량을 확인해 주세요.`,
    )
  }

  function addLedgerEntry(entry: Omit<LedgerEntry, 'id' | 'createdAt'>) {
    const nextEntry: LedgerEntry = {
      ...entry,
      id: createHistoryId(),
      createdAt: new Date().toISOString(),
    }
    persistLedger([nextEntry, ...ledger])
    setStorageNotice('가계부 지출을 추가했습니다.')
  }

  function deleteLedgerEntry(id: string) {
    persistLedger(ledger.filter((entry) => entry.id !== id))
    setStorageNotice('가계부 내역을 삭제했습니다.')
  }

  function clearLedgerEntries() {
    if (!window.confirm('모든 생활비 가계부 내역을 삭제할까요?')) return
    persistLedger([])
    setStorageNotice('모든 생활비 가계부 내역을 초기화했습니다.')
  }

  function confirmPurchase(product: ProductInput) {
    const validation = getProductValidation(product)
    const price = parsePositiveNumber(product.price)
    const quantity = parsePositiveNumber(product.quantity)
    if (validation || price === null || quantity === null) {
      setStorageNotice(validation ?? '올바른 값을 입력해 주세요.')
      return
    }

    const unitPriceResult = calculateUnitPrice(
      price,
      quantity,
      product.unit,
      product.promotion,
      product.discountPercent,
    )
    if (!unitPriceResult) {
      setStorageNotice('단위 가격을 계산할 수 없습니다.')
      return
    }

    const entry: PurchaseHistory = {
      id: createHistoryId(),
      itemName: product.name.trim(),
      price,
      quantity,
      unit: product.unit,
      unitPrice: unitPriceResult.unitPrice,
      purchasedAt: new Date().toISOString(),
      expenseGroup: product.expenseGroup,
      category: product.category,
    }
    persistHistory([entry, ...history])
    setStorageNotice(`${entry.itemName} 구매가 확정되었습니다.`)
  }

  function deleteHistory(id: string) {
    persistHistory(history.filter((entry) => entry.id !== id))
    setStorageNotice('구매 기록을 삭제했습니다.')
  }

  function clearHistory() {
    if (!window.confirm('모든 구매 이력을 삭제할까요?')) return
    persistHistory([])
    setStorageNotice('모든 구매 이력을 초기화했습니다.')
  }

  function saveBudget(monthlyBudget: number, month: string) {
    const monthlyBudgets = {
      ...(budget.monthlyBudgets ?? {}),
      [month]: monthlyBudget,
    }
    const next: BudgetSettings = {
      monthlyBudget:
        month === currentMonth ? monthlyBudget : budget.monthlyBudget,
      updatedAt: new Date().toISOString(),
      monthlyBudgets,
      monthlyLivingBudgets: {
        ...(budget.monthlyLivingBudgets ?? {}),
        [month]: monthlyBudget,
      },
    }
    setBudget(next)
    if (writeStorage(STORAGE_KEYS.budget, next)) {
      setStorageNotice('월간 예산을 저장했습니다.')
    } else {
      setStorageNotice('예산 저장에 실패했습니다. 브라우저 저장 공간을 확인해 주세요.')
    }
  }

  function applyPreset(preset: Preset) {
    const next = {
      name: preset.name,
      price: '',
      quantity: String(preset.defaultQuantity),
      unit: preset.unit,
      promotion: 'none' as const,
      discountPercent: '',
      expenseGroup: preset.expenseGroup,
      category: preset.category,
    }
    setProductA(next)
    setProductB(next)
    setStorageNotice(`${preset.name} 프리셋을 적용했습니다.`)
  }

  function applyStoreToComparison(price: StoreProductPrice) {
    setProductA({
      name: price.productName,
      price: String(price.price),
      quantity: String(price.amount),
      unit: price.unit,
      promotion: 'none',
      discountPercent: '',
      expenseGroup: price.expenseGroup ?? '식비',
      category: price.category ?? '신선식품',
    })
    setStorageNotice(`${price.productName} 가격을 단가 비교기에 채웠습니다.`)
  }

  function addStoreToChecklist(price: StoreProductPrice) {
    addChecklistItem({
      name: price.productName,
      quantity: price.amount,
      unit: price.unit,
      estimatedPrice: price.price,
      expenseGroup: price.expenseGroup ?? '식비',
      category: price.category ?? '신선식품',
    })
    setStorageNotice(`${price.productName}을(를) 체크리스트에 추가했습니다.`)
  }

  function toggleChecklist(presetId: string) {
    const preset = presets.find((item) => item.id === presetId)
    if (!preset) return
    const existing = checklistDetails.find(
      (item) => item.presetId === presetId,
    )
    if (existing) {
      persistChecklistDetails(
        checklistDetails.map((item) =>
          item.presetId === presetId
            ? { ...item, checked: !item.checked }
            : item,
        ),
      )
    } else {
      persistChecklistDetails([
        {
          id: `preset-${preset.id}`,
          name: preset.name,
          quantity: preset.defaultQuantity,
          unit: preset.unit,
          estimatedPrice: 0,
          checked: true,
          presetId: preset.id,
          expenseGroup: preset.expenseGroup,
          category: preset.category,
        },
        ...checklistDetails,
      ])
    }
  }

  function exportBackup() {
    const payload = createBackupPayload({
      budget,
      history,
      checklist,
      checklistDetails,
      myStores,
      ledger,
      apiCache: readStorage<unknown>(STORAGE_KEYS.apiCache, {}),
    })
    downloadBackup(payload)
    setStorageNotice('JSON 백업 파일을 다운로드했습니다.')
  }

  function importBackup(text: string): string | null {
    const payload = parseBackup(text)
    if (!payload) return '백업 JSON 형식 또는 데이터가 올바르지 않습니다.'
    if (!window.confirm('현재 데이터를 백업 JSON 내용으로 복원할까요?')) {
      return '복원을 취소했습니다.'
    }

    const data = payload.data
    for (const [key, value] of Object.entries(data)) {
      const storageKey = storageKeyForBackup(
        key as keyof BackupPayload['data'],
      )
      if (!writeStorage(storageKey, value)) {
        return `${key} 데이터를 복원하지 못했습니다.`
      }
    }

    if (data.budget !== undefined) {
      setBudget(readBudgetValue(data.budget))
    }
    if (data.history !== undefined) {
      setHistory(
        Array.isArray(data.history)
          ? data.history
              .map(migratePurchaseHistory)
              .filter((entry): entry is PurchaseHistory => entry !== null)
          : [],
      )
    }
    if (data.ledger !== undefined) {
      setLedger(
        Array.isArray(data.ledger)
          ? data.ledger
              .map(migrateLedgerEntry)
              .filter((entry): entry is LedgerEntry => entry !== null)
          : [],
      )
    }
    if (data.myStores !== undefined) {
      setMyStores(
        Array.isArray(data.myStores)
          ? data.myStores.filter(isMyStore).slice(0, 5)
          : [],
      )
    }

    const nextChecklist =
      data.checklist !== undefined && Array.isArray(data.checklist)
        ? data.checklist.filter((item): item is string => typeof item === 'string')
        : checklist
    const nextDetails =
      data.checklistDetails !== undefined &&
      Array.isArray(data.checklistDetails)
        ? normalizeChecklistDetails(data.checklistDetails, nextChecklist)
        : normalizeChecklistDetails(checklistDetails, nextChecklist)
    setChecklist(nextChecklist)
    setChecklistDetails(nextDetails)
    setStorageNotice('백업 데이터를 복원했습니다.')
    return null
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <span className="brand-mark">장</span>
          <div>
            <span className="eyebrow">자취케어</span>
            <h1>식비·생필품 지출을 한눈에 관리하세요</h1>
          </div>
        </div>
        <p>식재료부터 생필품까지 단위 가격과 월별 생활비를 함께 관리합니다.</p>
      </header>

      {storageNotice && (
        <div className="notice" role="status" aria-live="polite">
          {storageNotice}
          <button type="button" onClick={() => setStorageNotice('')} aria-label="알림 닫기">
            ×
          </button>
        </div>
      )}

      <section className="section-block comparison-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">A / B 상품 비교</span>
            <h2>단위 가격 환산</h2>
          </div>
          <span className="section-caption">같은 단위만 비교해요</span>
        </div>
        <div className="product-grid">
          <ProductCard
            label="A"
            value={productA}
            result={aResult}
            isWinner={comparison.winner === 'A'}
            onChange={setProductA}
            onConfirm={() => confirmPurchase(productA)}
          />
          <ProductCard
            label="B"
            value={productB}
            result={bResult}
            isWinner={comparison.winner === 'B'}
            onChange={setProductB}
            onConfirm={() => confirmPurchase(productB)}
          />
        </div>
        <ComparisonPanel comparison={comparison} />
      </section>

      <PresetGrid
        presets={presets}
        checklist={checklist}
        onApply={applyPreset}
        onToggleChecklist={toggleChecklist}
      />

      <ChecklistPanel
        items={checklistDetails}
        onAdd={addChecklistItem}
        onUpdate={updateChecklistItem}
        onDelete={deleteChecklistItem}
        onBulkConfirm={bulkConfirmChecklist}
      />

      <MarketPriceCard itemName={productA.name} unit={productA.unit} />

      <MyStoresPanel
        stores={myStores}
        mapOpen={storeMapOpen}
        onOpenMap={() => setStoreMapOpen(true)}
        onCloseMap={() => setStoreMapOpen(false)}
        onAdd={addMyStore}
        onRemove={removeMyStore}
      />

      <StoreComparisonCard
        stores={myStores}
        itemName={productA.name}
        unit={productA.unit}
        onOpenMap={() => setStoreMapOpen(true)}
        onApplyToComparison={applyStoreToComparison}
        onAddToChecklist={addStoreToChecklist}
      />

      <BudgetPanel
        budget={budget}
        history={history}
        ledger={ledger}
        selectedMonth={selectedMonth}
        availableMonths={availableMonths}
        onMonthChange={setSelectedMonth}
        onSave={saveBudget}
      />

      <LedgerPanel
        entries={ledger}
        onAdd={addLedgerEntry}
        onDelete={deleteLedgerEntry}
        onClear={clearLedgerEntries}
        selectedMonth={selectedMonth}
        availableMonths={availableMonths}
        onMonthChange={setSelectedMonth}
      />

      <HistoryPanel
        history={history}
        currentItemName={productA.name}
        currentUnit={productA.unit}
        onDelete={deleteHistory}
        onClear={clearHistory}
      />

      <SavingsReport history={history} />

      <BackupPanel onExport={exportBackup} onImport={importBackup} />

      <footer>
        모든 기록은 이 브라우저의 localStorage에만 저장됩니다.
      </footer>
    </main>
  )
}
