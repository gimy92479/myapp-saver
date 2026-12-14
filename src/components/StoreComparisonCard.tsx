import { useEffect, useState } from 'react'
import { getStoreCatalog } from '../data/storePrices'
import type {
  MyStore,
  CustomProduct,
  ExpenseCategory,
  ExpenseGroup,
  Preset,
  PurchaseHistory,
  StoreProductPrice,
  Unit,
} from '../types'
import { getIntegratedStorePrices } from '../services/storePriceService'
import { formatCurrency, getUnitLabel } from '../utils/calculations'

interface StoreComparisonCardProps {
  stores: MyStore[]
  itemName: string
  unit: Unit
  selectedStoreId: string
  history: PurchaseHistory[]
  onOpenMap: () => void
  onApplyToComparison: (price: StoreProductPrice) => void
  onAddToChecklist: (price: StoreProductPrice) => void
  onSaveDirect: (
    store: MyStore,
    itemName: string,
    price: number,
    amount: number,
    unit: Unit,
    expenseGroup?: ExpenseGroup,
    category?: ExpenseCategory,
  ) => void
  customProducts: CustomProduct[]
  onAddCustom: (
    product: Omit<CustomProduct, 'id' | 'createdAt'>,
  ) => void
  presets: Preset[]
  favoriteIds: string[]
  onToggleFavorite: (presetId: string) => void
  onDoubleClickAdd: (preset: Preset) => void
}

export function StoreComparisonCard({
  stores,
  itemName,
  unit,
  selectedStoreId,
  history,
  onOpenMap,
  onApplyToComparison,
  onAddToChecklist,
  onSaveDirect,
  customProducts,
  onAddCustom,
  presets,
  favoriteIds,
  onToggleFavorite,
  onDoubleClickAdd,
}: StoreComparisonCardProps) {
  const catalog = [
    ...getStoreCatalog(),
    ...customProducts.map((product) => ({
      itemName: product.name,
      unit: product.unit,
    })),
  ]
  const selectedStore =
    stores.find((store) => store.id === selectedStoreId) ?? stores[0]
  const [selectedItem, setSelectedItem] = useState(
    itemName.trim() ? itemName : catalog[0]?.itemName ?? '',
  )
  const [selectedUnit, setSelectedUnit] = useState<Unit>(
    itemName.trim() ? unit : catalog[0]?.unit ?? unit,
  )
  const [prices, setPrices] = useState<StoreProductPrice[]>([])
  const [loading, setLoading] = useState(false)
  const [directPrice, setDirectPrice] = useState('')
  const [directAmount, setDirectAmount] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [customFormOpen, setCustomFormOpen] = useState(false)
  const [customName, setCustomName] = useState('')
  const [customUnit, setCustomUnit] = useState<Unit>('ea')
  const [customAmount, setCustomAmount] = useState('1')
  const [customGroup, setCustomGroup] =
    useState<ExpenseGroup>('식비')
  const [customCategory, setCustomCategory] =
    useState<ExpenseCategory>('신선식품')
  const customProduct = customProducts.find(
    (product) =>
      product.name === selectedItem && product.unit === selectedUnit,
  )

  function submitCustomProduct() {
    const parsedAmount = Number(customAmount)
    if (
      customName.trim() === '' ||
      !Number.isFinite(parsedAmount) ||
      parsedAmount <= 0
    ) {
      return
    }
    onAddCustom({
      name: customName.trim(),
      unit: customUnit,
      defaultAmount: parsedAmount,
      expenseGroup: customGroup,
      category: customCategory,
    })
    setSelectedItem(customName.trim())
    setSelectedUnit(customUnit)
    setSearchQuery('')
    setCustomFormOpen(false)
  }

  useEffect(() => {
    if (!itemName.trim()) return
    setSelectedItem(itemName)
    setSelectedUnit(unit)
  }, [itemName, unit])

  useEffect(() => {
    let active = true
    setLoading(true)
    setPrices([])
    if (!selectedItem.trim() || stores.length === 0) {
      setLoading(false)
      return () => {
        active = false
      }
    }

    getIntegratedStorePrices(
      stores,
      selectedItem,
      selectedUnit,
      history,
      customProduct
        ? {
            price: 0,
            amount: customProduct.defaultAmount,
          }
        : undefined,
    )
      .then((next) => {
        if (active) setPrices(next)
      })
      .catch(() => {
        if (active) setPrices([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [customProducts, history, selectedItem, selectedUnit, stores])

  useEffect(() => {
    const selectedPrice = prices.find(
      (price) => price.storeId === selectedStore?.id,
    )
    setDirectPrice(selectedPrice ? String(selectedPrice.price) : '')
    setDirectAmount(selectedPrice ? String(selectedPrice.amount) : '')
  }, [prices, selectedStore?.id])

  const lowest =
    prices.length > 0
      ? prices.reduce((best, current) =>
          current.unitPrice < best.unitPrice ? current : best,
        )
      : null
  const filteredCatalog = catalog.filter((catalogItem) =>
    catalogItem.itemName
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase()),
  )
  const favoritePresets = presets.filter((preset) =>
    favoriteIds.includes(preset.id),
  )

  function storeName(storeId: string) {
    return stores.find((store) => store.id === storeId)
  }

  return (
    <section className="section-block store-comparison-card">
      <div className="section-heading">
        <div>
          <span className="eyebrow">나의 마트 시세 비교</span>
          <h2>등록 마트끼리만 비교</h2>
        </div>
        <span className="section-caption">{stores.length}곳 비교</span>
      </div>

      {stores.length === 0 ? (
        <div className="store-empty-state">
          <strong>나의 마트가 0곳입니다</strong>
          <span>먼저 지도에서 자주 가는 마트를 등록해 주세요.</span>
          <button type="button" onClick={onOpenMap}>
            지도에서 나의 마트 설정하기
          </button>
        </div>
      ) : !selectedStore ? (
        <p className="empty-state">나의 마트를 선택해 주세요.</p>
      ) : loading ? (
        <p className="empty-state">마트별 시세를 통합하는 중입니다…</p>
      ) : prices.length === 0 ? (
        <p className="empty-state">
          이 품목의 기준 시세가 없어 비교할 수 없습니다.
        </p>
      ) : (
        <>
          <div className="favorite-dock">
            <div className="favorite-dock-heading">
              <div>
                <span>즐겨찾기 품목</span>
                <small>더블클릭하면 장바구니에 담깁니다</small>
              </div>
              <b>{favoritePresets.length}개 고정</b>
            </div>
            {favoritePresets.length === 0 ? (
              <p className="favorite-dock-empty">
                아래 품목의 ☆를 눌러 즐겨찾기를 고정해 보세요.
              </p>
            ) : (
              <div className="favorite-dock-list">
                {favoritePresets.map((preset) => (
                  <button
                    type="button"
                    key={preset.id}
                    onClick={() => {
                      setSelectedItem(preset.name)
                      setSelectedUnit(preset.unit)
                    }}
                    onDoubleClick={() => onDoubleClickAdd(preset)}
                  >
                    <span>{preset.emoji}</span>
                    <b>{preset.name}</b>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="store-product-search-row">
            <label className="store-product-search">
              <span>나의 마트에서 품목 검색</span>
              <input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="예: 계란, 화장지, 세탁세제"
              />
            </label>
            <button
              type="button"
              className="open-custom-product-button"
              onClick={() => {
                setCustomName(searchQuery.trim())
                setCustomFormOpen(true)
              }}
            >
              직접 제품 추가
            </button>
          </div>
          <div className="store-product-catalog">
            {filteredCatalog.map((catalogItem) => {
              const preset = presets.find(
                (item) =>
                  item.name === catalogItem.itemName &&
                  item.unit === catalogItem.unit,
              )
              const favorite = preset
                ? favoriteIds.includes(preset.id)
                : false
              return (
                <div
                  className={`store-product-catalog-item ${
                    selectedItem === catalogItem.itemName &&
                    selectedUnit === catalogItem.unit
                      ? 'is-selected'
                      : ''
                  }`}
                  key={`${catalogItem.itemName}:${catalogItem.unit}`}
                >
                  <button
                    type="button"
                    className="store-product-select"
                    onClick={() => {
                      setSelectedItem(catalogItem.itemName)
                      setSelectedUnit(catalogItem.unit)
                    }}
                    onDoubleClick={() => {
                      if (preset) onDoubleClickAdd(preset)
                    }}
                  >
                    <b>{catalogItem.itemName}</b>
                    <span>{getUnitLabel(catalogItem.unit)}</span>
                  </button>
                  {preset && (
                    <button
                      type="button"
                      className={`catalog-favorite ${favorite ? 'is-favorite' : ''}`}
                      onClick={() => onToggleFavorite(preset.id)}
                      aria-label={`${preset.name} 즐겨찾기 ${
                        favorite ? '해제' : '고정'
                      }`}
                    >
                      {favorite ? '★' : '☆'}
                    </button>
                  )}
                </div>
              )
            })}
            {filteredCatalog.length === 0 && (
              <div className="custom-product-empty">
                <p>검색된 품목이 없습니다. 위의 직접 제품 추가를 사용해 주세요.</p>
              </div>
            )}
          </div>

          {customFormOpen && (
            <div className="custom-product-form">
              <div>
                <span className="eyebrow">직접 제품 추가</span>
                <b>검색 목록에 없는 품목을 등록합니다</b>
              </div>
              <label>
                <span>제품명</span>
                <input
                  value={customName}
                  onChange={(event) => setCustomName(event.target.value)}
                  placeholder="예: 두유 200ml"
                />
              </label>
              <label>
                <span>단위</span>
                <select
                  value={customUnit}
                  onChange={(event) =>
                    setCustomUnit(event.target.value as Unit)
                  }
                >
                  <option value="g">g</option>
                  <option value="ml">ml</option>
                  <option value="ea">개</option>
                  <option value="roll">롤</option>
                  <option value="sheet">매(장)</option>
                  <option value="pack">팩/세트</option>
                </select>
              </label>
              <label>
                <span>기본 수량/용량</span>
                <input
                  inputMode="decimal"
                  value={customAmount}
                  onChange={(event) => setCustomAmount(event.target.value)}
                />
              </label>
              <label>
                <span>대분류</span>
                <select
                  value={customGroup}
                  onChange={(event) => {
                    const group = event.target.value as ExpenseGroup
                    setCustomGroup(group)
                    setCustomCategory(
                      group === '식비'
                        ? '신선식품'
                        : '생활잡화/기타',
                    )
                  }}
                >
                  <option value="식비">식비</option>
                  <option value="생필품/생활비">생필품/생활비</option>
                </select>
              </label>
              <label>
                <span>세부 카테고리</span>
                <select
                  value={customCategory}
                  onChange={(event) =>
                    setCustomCategory(
                      event.target.value as ExpenseCategory,
                    )
                  }
                >
                  {(customGroup === '식비'
                    ? ['신선식품', '가공식품/간식', '외식/배달']
                    : ['세탁/주방세제', '욕실/위생용품', '생활잡화/기타']
                  ).map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <div className="custom-product-actions">
                <button
                  type="button"
                  disabled={
                    customName.trim() === '' ||
                    !Number.isFinite(Number(customAmount)) ||
                    Number(customAmount) <= 0
                  }
                  onClick={submitCustomProduct}
                >
                  제품 추가
                </button>
                <button
                  type="button"
                  onClick={() => setCustomFormOpen(false)}
                >
                  취소
                </button>
              </div>
            </div>
          )}

          <div className="selected-store-direct-input">
            <div>
              <span>{selectedStore.brand}</span>
              <b>{selectedStore.name}</b>
            </div>
            <label>
              <span>실제 판매가</span>
              <input
                inputMode="decimal"
                value={directPrice}
                onChange={(event) => setDirectPrice(event.target.value)}
              />
            </label>
            <label>
              <span>수량/용량</span>
              <input
                inputMode="decimal"
                value={directAmount}
                onChange={(event) => setDirectAmount(event.target.value)}
              />
            </label>
            <button
              type="button"
              disabled={
                !Number.isFinite(Number(directPrice)) ||
                Number(directPrice) <= 0 ||
                !Number.isFinite(Number(directAmount)) ||
                Number(directAmount) <= 0
              }
              onClick={() =>
                onSaveDirect(
                  selectedStore,
                  selectedItem,
                  Number(directPrice),
                  Number(directAmount),
                  selectedUnit,
                    customProduct?.expenseGroup,
                    customProduct?.category,
                )
              }
            >
              내 기록으로 저장
            </button>
          </div>

          <div className="store-price-list">
            {prices.map((price) => {
              const store = storeName(price.storeId)
              if (!store) return null
              const isLowest = lowest?.storeId === price.storeId
              return (
                <article
                  key={price.storeId}
                  className={isLowest ? 'is-lowest' : ''}
                >
                  <div className="store-price-heading">
                    <div>
                      <span>{store.brand}</span>
                      <b>{store.name}</b>
                    </div>
                    {isLowest && <em>나의 마트 최저가</em>}
                    {price.isSale && <em className="sale-badge">세일</em>}
                    <em className={`source-badge source-${price.source}`}>
                      {price.sourceLabel}
                    </em>
                  </div>
                  <div className="store-price-number">
                    <strong>{formatCurrency(price.unitPrice)}원</strong>
                    <span>
                      {getUnitLabel(price.unit)} · 판매가{' '}
                      {formatCurrency(price.price)}원 / {price.amount}
                      {price.unit === 'ea'
                        ? '개'
                        : price.unit === 'roll'
                          ? '롤'
                          : price.unit === 'sheet'
                            ? '매'
                            : price.unit === 'pack'
                              ? '팩'
                              : price.unit}
                    </span>
                  </div>
                  <div className="store-price-actions">
                    <button
                      type="button"
                      onClick={() => onApplyToComparison(price)}
                    >
                      단가 비교기에 채우기
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddToChecklist(price)}
                    >
                      장바구니 추가
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}
