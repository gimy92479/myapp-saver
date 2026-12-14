import { useState } from 'react'
import type {
  ExpenseCategory,
  ExpenseGroup,
  LedgerEntry,
} from '../types'
import { formatCurrency, formatMonthLabel } from '../utils/calculations'

interface LedgerPanelProps {
  entries: LedgerEntry[]
  onAdd: (entry: Omit<LedgerEntry, 'id' | 'createdAt'>) => void
  onDelete: (id: string) => void
  onClear: () => void
  selectedMonth: string
  availableMonths: string[]
  onMonthChange: (month: string) => void
}

const foodCategories: ExpenseCategory[] = [
  '신선식품',
  '가공식품/간식',
  '외식/배달',
]
const livingCategories: ExpenseCategory[] = [
  '세탁/주방세제',
  '욕실/위생용품',
  '생활잡화/기타',
]

function today() {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offset).toISOString().slice(0, 10)
}

export function LedgerPanel({
  entries,
  onAdd,
  onDelete,
  onClear,
  selectedMonth,
  availableMonths,
  onMonthChange,
}: LedgerPanelProps) {
  const [date, setDate] = useState(today)
  const [expenseGroup, setExpenseGroup] = useState<ExpenseGroup>('식비')
  const [category, setCategory] =
    useState<ExpenseCategory>('신선식품')
  const [filterGroup, setFilterGroup] = useState<'전체' | ExpenseGroup>('전체')
  const [filterCategory, setFilterCategory] =
    useState<'전체' | ExpenseCategory>('전체')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')

  const parsedAmount = Number(amount)
  const valid =
    date !== '' &&
    description.trim() !== '' &&
    Number.isFinite(parsedAmount) &&
    parsedAmount > 0

  function submit() {
    if (!valid) return
    onAdd({
      date,
      expenseGroup,
      category,
      description: description.trim(),
      amount: parsedAmount,
    })
    setDescription('')
    setAmount('')
  }

  const monthlyEntries = entries.filter(
    (entry) =>
      entry.date.slice(0, 7) === selectedMonth &&
      (filterGroup === '전체' || entry.expenseGroup === filterGroup) &&
      (filterCategory === '전체' || entry.category === filterCategory),
  )
  const sorted = [...monthlyEntries].sort(
    (a, b) =>
      b.date.localeCompare(a.date) ||
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )
  const allCategories = [...foodCategories, ...livingCategories]
  const categoryTotals = allCategories.map((category) => ({
    category,
    amount: monthlyEntries
      .filter((entry) => entry.category === category)
      .reduce((sum, entry) => sum + entry.amount, 0),
  }))
  const monthlyTotal = monthlyEntries.reduce(
    (sum, entry) => sum + entry.amount,
    0,
  )

  return (
    <section className="section-block ledger-panel">
      <div className="section-heading">
        <div>
          <span className="eyebrow">식비 가계부</span>
          <h2>지출 직접 작성</h2>
        </div>
        <div className="section-caption-row">
          <span className="section-caption">{monthlyEntries.length}건 기록</span>
          {entries.length > 0 && (
            <button type="button" className="text-button" onClick={onClear}>
              전체 초기화
            </button>
          )}
        </div>
      </div>

      <label className="month-selector">
        <span>조회 월</span>
        <select
          value={selectedMonth}
          onChange={(event) => onMonthChange(event.target.value)}
        >
          {availableMonths.map((month) => (
            <option key={month} value={month}>
              {formatMonthLabel(month)}
            </option>
          ))}
        </select>
      </label>

      <div className="ledger-filter-row">
        <label className="field">
          <span>대분류 필터</span>
          <select
            value={filterGroup}
            onChange={(event) => {
              const value = event.target.value as '전체' | ExpenseGroup
              setFilterGroup(value)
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
              setFilterCategory(event.target.value as '전체' | ExpenseCategory)
            }
          >
            <option value="전체">전체 카테고리</option>
            {(filterGroup === '식비'
              ? foodCategories
              : filterGroup === '생필품/생활비'
                ? livingCategories
                : allCategories
            ).map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="ledger-form">
        <label className="field">
          <span>날짜</span>
          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </label>
        <label className="field">
          <span>대분류</span>
          <select
            value={expenseGroup}
            onChange={(event) => {
              const value = event.target.value as ExpenseGroup
              setExpenseGroup(value)
              setCategory(
                value === '식비' ? '신선식품' : '세탁/주방세제',
              )
            }}
          >
            <option value="식비">식비</option>
            <option value="생필품/생활비">생필품/생활비</option>
          </select>
        </label>
        <label className="field">
          <span>분류</span>
          <select
            value={category}
            onChange={(event) =>
              setCategory(event.target.value as ExpenseCategory)
            }
          >
            {(expenseGroup === '식비'
              ? foodCategories
              : livingCategories
            ).map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label className="field ledger-description">
          <span>사용처 / 메모</span>
          <input
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="예: 편의점 간식"
          />
        </label>
        <label className="field">
          <span>금액 (원)</span>
          <input
            inputMode="decimal"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="0"
          />
        </label>
        <button
          type="button"
          className="ledger-add-button"
          disabled={!valid}
          onClick={submit}
        >
          지출 추가
        </button>
      </div>

      <div className="ledger-month-summary">
        <div>
          <span>{formatMonthLabel(selectedMonth)} 총 지출</span>
          <strong>{formatCurrency(monthlyTotal)}원</strong>
        </div>
        <div className="ledger-category-totals">
          {categoryTotals
            .filter((item) => item.amount > 0)
            .map((item) => (
              <span key={item.category}>
                {item.category} {formatCurrency(item.amount)}원
              </span>
            ))}
        </div>
      </div>

      {sorted.length === 0 ? (
        <p className="empty-state">직접 작성한 가계부 내역이 없습니다.</p>
      ) : (
        <ul className="ledger-list">
          {sorted.map((entry) => (
            <li key={entry.id}>
              <div>
                <span className="ledger-category">
                  {entry.expenseGroup} · {entry.category}
                </span>
                <b>{entry.description}</b>
                <small>{entry.date}</small>
              </div>
              <strong>{formatCurrency(entry.amount)}원</strong>
              <button
                type="button"
                onClick={() => onDelete(entry.id)}
                aria-label={`${entry.description} 내역 삭제`}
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
