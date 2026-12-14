import fallbackPrices from '../data/fallbackPrices.json'
import type { PurchaseHistory, Unit } from '../types'
import {
  formatCurrency,
  getUnitLabel,
  normalizeItemName,
} from '../utils/calculations'

interface SavingsReportProps {
  history: PurchaseHistory[]
}

interface ReportRow {
  name: string
  unit: Unit
  count: number
  firstUnitPrice: number
  latestUnitPrice: number
  averageUnitPrice: number
  changePercent: number | null
  marketUnitPrice: number | null
  savingsAmount: number | null
}

export function SavingsReport({ history }: SavingsReportProps) {
  const groups = new Map<string, PurchaseHistory[]>()
  history.forEach((entry) => {
    const key = `${normalizeItemName(entry.itemName)}:${entry.unit}`
    const existing = groups.get(key) ?? []
    groups.set(key, [...existing, entry])
  })

  const rows: ReportRow[] = [...groups.entries()].map(([, entries]) => {
    const sorted = [...entries].sort(
      (a, b) =>
        new Date(a.purchasedAt).getTime() -
        new Date(b.purchasedAt).getTime(),
    )
    const first = sorted[0]
    const latest = sorted[sorted.length - 1]
    const average =
      sorted.reduce((sum, entry) => sum + entry.unitPrice, 0) / sorted.length
    const market = (
      fallbackPrices as Record<string, { price: number; unit: Unit }>
    )[normalizeItemName(first.itemName)]
    const marketUnitPrice =
      market && market.unit === first.unit ? market.price : null
    const changePercent =
      sorted.length > 1 && first.unitPrice > 0
        ? ((latest.unitPrice - first.unitPrice) / first.unitPrice) * 100
        : null

    return {
      name: first.itemName,
      unit: first.unit,
      count: sorted.length,
      firstUnitPrice: first.unitPrice,
      latestUnitPrice: latest.unitPrice,
      averageUnitPrice: average,
      changePercent,
      marketUnitPrice,
      savingsAmount:
        marketUnitPrice === null ? null : marketUnitPrice - latest.unitPrice,
    }
  })

  const totalSavings = rows.reduce(
    (sum, row) => sum + (row.savingsAmount ?? 0),
    0,
  )

  return (
    <section className="section-block savings-report">
      <div className="section-heading">
        <div>
          <span className="eyebrow">단가 추이·절약 리포트</span>
          <h2>품목별 가격 변화</h2>
        </div>
        <span className="section-caption">내장 평균 시세 기준</span>
      </div>

      {history.length === 0 ? (
        <p className="empty-state">
          구매 이력이 없습니다. 구매를 확정하면 추이를 표시합니다.
        </p>
      ) : history.length === 1 ? (
        <p className="empty-state">
          구매 기록이 1건입니다. 2건 이상 누적하면 가격 변화 추이를 볼 수 있습니다.
        </p>
      ) : (
        <>
          <div className="savings-summary">
            <span>최신 구매의 평균 시세 대비 절약 합계</span>
            <strong>
              {totalSavings >= 0 ? '+' : ''}
              {formatCurrency(totalSavings)}원
            </strong>
          </div>
          <div className="report-list">
            {rows.map((row) => (
              <article key={`${normalizeItemName(row.name)}:${row.unit}`}>
                <div>
                  <b>{row.name}</b>
                  <span>
                    {row.count}건 ·{' '}
                    {getUnitLabel(row.unit)}
                  </span>
                </div>
                <dl>
                  <div>
                    <dt>평균 단가</dt>
                    <dd>{formatCurrency(row.averageUnitPrice)}원</dd>
                  </div>
                  <div>
                    <dt>최신 단가</dt>
                    <dd>{formatCurrency(row.latestUnitPrice)}원</dd>
                  </div>
                  <div>
                    <dt>가격 변화</dt>
                    <dd>
                      {row.changePercent === null
                        ? '추가 구매 필요'
                        : `${row.changePercent > 0 ? '+' : ''}${row.changePercent.toFixed(1)}%`}
                    </dd>
                  </div>
                  <div>
                    <dt>시세 대비</dt>
                    <dd>
                      {row.savingsAmount === null
                        ? '시세 없음'
                        : `${row.savingsAmount >= 0 ? '+' : ''}${formatCurrency(row.savingsAmount)}원`}
                    </dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
