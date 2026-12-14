import type { ComparisonResult } from '../types'
import { formatCurrency } from '../utils/calculations'

interface ComparisonPanelProps {
  comparison: ComparisonResult
}

export function ComparisonPanel({ comparison }: ComparisonPanelProps) {
  if (!comparison.compatible) {
    return (
      <section className="comparison-panel warning-panel">
        같은 단위(g, ml, 개)로 입력해야 정확히 비교할 수 있습니다.
      </section>
    )
  }

  if (!comparison.winner) {
    return (
      <section className="comparison-panel">
        <span>상품 A와 B의 가격·용량을 입력하면 즉시 비교합니다.</span>
      </section>
    )
  }

  return (
    <section className="comparison-panel">
      <div>
        <span className="eyebrow">최저가 비교</span>
        <strong>상품 {comparison.winner}가 더 저렴합니다</strong>
      </div>
      <div className="comparison-metrics">
        <span>단위 가격 차액</span>
        <b>{formatCurrency(comparison.difference)}원</b>
        <span>절약률</span>
        <b>{comparison.savingsPercent.toFixed(1)}%</b>
      </div>
    </section>
  )
}
