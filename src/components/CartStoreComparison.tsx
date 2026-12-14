import { useEffect, useMemo, useState } from 'react'
import type {
  ChecklistItem,
  MyStore,
  PurchaseHistory,
} from '../types'
import {
  getCartStoreTotals,
  type CartStoreTotal,
} from '../services/storePriceService'
import { formatCurrency } from '../utils/calculations'

interface CartStoreComparisonProps {
  stores: MyStore[]
  cartItems: ChecklistItem[]
  history: PurchaseHistory[]
  onOpenMap: () => void
}

export function CartStoreComparison({
  stores,
  cartItems,
  history,
  onOpenMap,
}: CartStoreComparisonProps) {
  const [totals, setTotals] = useState<CartStoreTotal[]>([])
  const [loading, setLoading] = useState(false)
  const cartInput = useMemo(
    () =>
      cartItems.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        estimatedPrice: item.estimatedPrice,
      })),
    [cartItems],
  )

  useEffect(() => {
    let active = true
    setLoading(true)
    setTotals([])
    if (stores.length === 0 || cartInput.length === 0) {
      setLoading(false)
      return () => {
        active = false
      }
    }

    getCartStoreTotals(stores, cartInput, history)
      .then((next) => {
        if (active) setTotals(next)
      })
      .catch(() => {
        if (active) setTotals([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [cartInput, history, stores])

  const lowest = totals.reduce<CartStoreTotal | null>(
    (best, current) =>
      !best || current.total < best.total ? current : best,
    null,
  )
  const highest = totals.reduce<CartStoreTotal | null>(
    (best, current) =>
      !best || current.total > best.total ? current : best,
    null,
  )
  const savings =
    lowest && highest ? Math.max(0, highest.total - lowest.total) : 0

  return (
    <section className="section-block cart-store-comparison">
      <div className="section-heading">
        <div>
          <span className="eyebrow">장바구니 마트별 비교</span>
          <h2>모든 품목을 이 마트에서 산다면</h2>
        </div>
        <span className="section-caption">
          {cartItems.length}개 품목 · {stores.length}곳
        </span>
      </div>

      {stores.length === 0 ? (
        <div className="store-empty-state">
          <strong>나의 마트가 없습니다</strong>
          <span>장바구니 총액을 비교하려면 마트를 먼저 등록해 주세요.</span>
          <button type="button" onClick={onOpenMap}>
            지도에서 나의 마트 설정하기
          </button>
        </div>
      ) : cartItems.length === 0 ? (
        <p className="empty-state">
          장바구니에 품목을 담으면 마트별 총액을 비교합니다.
        </p>
      ) : loading ? (
        <p className="empty-state">마트별 장바구니 총액을 계산하는 중입니다…</p>
      ) : totals.length === 0 ? (
        <p className="empty-state">
          비교할 수 있는 시세가 없습니다.
        </p>
      ) : (
        <>
          {lowest && (
            <div className="cart-comparison-summary">
              <div>
                <span>최저가 마트</span>
                <strong>{lowest.storeName}</strong>
              </div>
              <div>
                <span>장바구니 총액</span>
                <strong>{formatCurrency(lowest.total)}원</strong>
              </div>
              <div>
                <span>최고가와 차액</span>
                <strong>{formatCurrency(savings)}원 절약</strong>
              </div>
            </div>
          )}

          <div className="cart-store-totals">
            {totals
              .slice()
              .sort((a, b) => a.total - b.total)
              .map((total) => {
                const isLowest = lowest?.storeId === total.storeId
                return (
                  <article
                    key={total.storeId}
                    className={isLowest ? 'is-lowest' : ''}
                  >
                    <div className="cart-store-heading">
                      <div>
                        <b>{total.storeName}</b>
                        <span>
                          {total.itemCount}/{cartItems.length}개 품목 시세
                        </span>
                      </div>
                      {isLowest && <em>최저가</em>}
                    </div>
                    <strong className="cart-store-total">
                      {formatCurrency(total.total)}원
                    </strong>
                    <div className="cart-source-counts">
                      <span>내 기록 {total.sourceCounts.my_record}</span>
                      <span>공공 시세 {total.sourceCounts.public_api}</span>
                      <span>기준 시세 {total.sourceCounts.fallback}</span>
                    </div>
                    <div className="cart-item-breakdown">
                      {total.items.map((item) => (
                        <div key={`${total.storeId}:${item.itemName}`}>
                          <span>{item.productName}</span>
                          <b>{formatCurrency(item.price)}원</b>
                          <small>{item.sourceLabel}</small>
                        </div>
                      ))}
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
