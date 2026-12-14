import { useState } from 'react'
import type {
  ExpenseCategory,
  ExpenseGroup,
  PurchaseHistory,
  Unit,
} from '../types'
import { formatCurrency, getPurchaseStats } from '../utils/calculations'

interface HistoryPanelProps {
  history: PurchaseHistory[]
  currentItemName: string
  currentUnit: Unit
  onDelete: (id: string) => void
  onClear: () => void
}

export function HistoryPanel({
  history,
  currentItemName,
  currentUnit,
  onDelete,
  onClear,
}: HistoryPanelProps) {
  const [filterGroup, setFilterGroup] =
    useState<'전체' | ExpenseGroup>('전체')
  const [filterCategory, setFilterCategory] =
    useState<'전체' | ExpenseCategory>('전체')
  const stats = getPurchaseStats(history, currentItemName, currentUnit)
  const filtered = history.filter(
    (entry) =>
      (filterGroup === '전체' ||
        (entry.expenseGroup ?? '식비') === filterGroup) &&
      (filterCategory === '전체' ||
        (entry.category ?? '신선식품') === filterCategory),
  )
  const sorted = [...filtered].sort(
    (a, b) =>
      new Date(b.purchasedAt).getTime() - new Date(a.purchasedAt).getTime(),
  )
  const allCategories: ExpenseCategory[] = [
    '신선식품',
    '가공식품/간식',
    '외식/배달',
    '세탁/주방세제',
    '욕실/위생용품',
    '생활잡화/기타',
  ]

  return (
    <section className="section-block history-panel">
      <div className="section-heading">
        <div>
          <span className="eyebrow">구매 이력</span>
          <h2>역대 최저가·직전 구매 비교</h2>
        </div>

        <div className="history-filter-row">
          <label className="field">
            <span>대분류 필터</span>
            <select
              value={filterGroup}
              onChange={(event) => {
                setFilterGroup(event.target.value as '전체' | ExpenseGroup)
                setFilterCategory('전체')
              }}
            >
              <option value="전체">전체 생활비</option>
              <option value="식비">식비</option>
              <option value="생필품/생활비">생필품/생활비</option>
            </select>
          </label>
          <label className="field">
            <span>세부 카테고리</span>
            <select
              value={filterCategory}
              onChange={(event) =>
                setFilterCategory(
                  event.target.value as '전체' | ExpenseCategory,
                )
              }
            >
              <option value="전체">전체 카테고리</option>
              {allCategories
                .filter(
                  (item) =>
                    filterGroup === '전체' ||
                    (filterGroup === '식비'
                      ? ['신선식품', '가공식품/간식', '외식/배달'].includes(item)
                      : [
                          '세탁/주방세제',
                          '욕실/위생용품',
                          '생활잡화/기타',
                        ].includes(item)),
                )
                .map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
            </select>
          </label>
        </div>
        {history.length > 0 && (
          <button type="button" className="text-button" onClick={onClear}>
            전체 초기화
          </button>
        )}
      </div>

      {currentItemName.trim() && (
        <div className="history-insight">
          <span>{currentItemName} 최근 기록</span>
          <div>
            <b>
              역대 최저{' '}
              {stats.lowestUnitPrice === null
                ? '—'
                : `${formatCurrency(stats.lowestUnitPrice)}원`}
            </b>
            <b>
              직전 구매{' '}
              {stats.previousUnitPrice === null
                ? '—'
                : `${formatCurrency(stats.previousUnitPrice)}원`}
            </b>
            <b>
              증감률{' '}
              {stats.changePercent === null
                ? '—'
                : `${stats.changePercent > 0 ? '+' : ''}${stats.changePercent.toFixed(1)}%`}
            </b>
          </div>
        </div>
      )}

      {sorted.length === 0 ? (
        <p className="empty-state">구매 확정한 기록이 없습니다.</p>
      ) : (
        <ul className="history-list">
          {sorted.map((entry) => (
            <li key={entry.id}>
              <div>
                <b>{entry.itemName}</b>
                <small>
                  {entry.expenseGroup ?? '식비'} ·{' '}
                  {entry.category ?? '신선식품'}
                </small>
                <span>
                  {formatCurrency(entry.price)}원 · {entry.quantity}
                  {entry.unit === 'ea' ? '개' : entry.unit}
                </span>
                <small>
                  {new Date(entry.purchasedAt).toLocaleDateString('ko-KR')} ·{' '}
                  {formatCurrency(entry.unitPrice)}원/
                  {entry.unit === 'ea' ? '1개' : `100${entry.unit}`}
                </small>
              </div>
              <button
                type="button"
                className="delete-button"
                onClick={() => onDelete(entry.id)}
                aria-label={`${entry.itemName} 기록 삭제`}
              >
                삭제
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
