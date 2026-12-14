import { getStoreProductPrices } from '../data/storePrices'
import type {
  MyStore,
  StoreProductPrice,
  Unit,
} from '../types'
import { formatCurrency, getUnitLabel } from '../utils/calculations'

interface StoreComparisonCardProps {
  stores: MyStore[]
  itemName: string
  unit: Unit
  onOpenMap: () => void
  onApplyToComparison: (price: StoreProductPrice) => void
  onAddToChecklist: (price: StoreProductPrice) => void
}

export function StoreComparisonCard({
  stores,
  itemName,
  unit,
  onOpenMap,
  onApplyToComparison,
  onAddToChecklist,
}: StoreComparisonCardProps) {
  const prices = getStoreProductPrices(
    itemName,
    unit,
    stores.map((store) => store.id),
  )
  const lowest =
    prices.length > 0
      ? prices.reduce((best, current) =>
          current.unitPrice < best.unitPrice ? current : best,
        )
      : null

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
      ) : !itemName.trim() ? (
        <p className="empty-state">
          단가 비교기에 품목명을 입력하면 나의 마트 시세를 비교합니다.
        </p>
      ) : prices.length === 0 ? (
        <p className="empty-state">
          이 품목의 폴백 시세가 없어 비교할 수 없습니다.
        </p>
      ) : (
        <div className="store-price-list">
          {prices.map((price) => {
            const store = storeName(price.storeId)
            if (!store) return null
            const isLowest = lowest?.storeId === price.storeId
            return (
              <article key={price.storeId} className={isLowest ? 'is-lowest' : ''}>
                <div className="store-price-heading">
                  <div>
                    <span>{store.brand}</span>
                    <b>{store.name}</b>
                  </div>
                  {isLowest && <em>나의 마트 최저가</em>}
                  {price.isSale && <em className="sale-badge">세일</em>}
                </div>
                <div className="store-price-number">
                  <strong>{formatCurrency(price.unitPrice)}원</strong>
                  <span>
                    {getUnitLabel(unit)} · 판매가{' '}
                    {formatCurrency(price.price)}원 / {price.amount}
                    {unit === 'ea'
                      ? '개'
                      : unit === 'roll'
                        ? '롤'
                        : unit === 'sheet'
                          ? '매'
                          : unit === 'pack'
                            ? '팩'
                            : unit}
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
                    체크리스트 추가
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
