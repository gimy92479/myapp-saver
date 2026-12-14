import { useEffect, useState } from 'react'
import type { BudgetSettings, LedgerEntry, PurchaseHistory } from '../types'
import {
  formatCurrency,
  formatMonthLabel,
  getBudgetStats,
  getCurrentMonthKey,
} from '../utils/calculations'

interface BudgetPanelProps {
  budget: BudgetSettings
  history: PurchaseHistory[]
  ledger: LedgerEntry[]
  selectedMonth: string
  availableMonths: string[]
  onMonthChange: (month: string) => void
  onSave: (monthlyBudget: number, month: string) => void
}

export function BudgetPanel({
  budget,
  history,
  ledger,
  selectedMonth,
  availableMonths,
  onMonthChange,
  onSave,
}: BudgetPanelProps) {
  const budgetForMonth =
    budget.monthlyLivingBudgets?.[selectedMonth] ??
    budget.monthlyBudgets?.[selectedMonth] ??
    (selectedMonth === getCurrentMonthKey() ? budget.monthlyBudget : 0)
  const [draft, setDraft] = useState(String(budgetForMonth || ''))
  const stats = getBudgetStats(
    budgetForMonth,
    history,
    ledger,
    selectedMonth,
  )
  const [year, month] = selectedMonth.split('-').map(Number)
  const now = new Date()
  const isCurrentMonth =
    year === now.getFullYear() && month === now.getMonth() + 1
  const daysInMonth = new Date(year, month, 0).getDate()
  const elapsedPercent = isCurrentMonth
    ? (now.getDate() / daysInMonth) * 100
    : 100
  const feedback =
    stats.usedPercent <= elapsedPercent * 0.85
      ? '여유'
      : stats.usedPercent <= elapsedPercent * 1.15
        ? '주의'
        : '초과 위험'
  const foodPercent =
    stats.spent > 0 ? (stats.foodSpend / stats.spent) * 100 : 0
  const livingPercent =
    stats.spent > 0 ? (stats.livingSpend / stats.spent) * 100 : 0

  useEffect(() => {
    setDraft(String(budgetForMonth || ''))
  }, [budgetForMonth])

  function saveBudget() {
    const parsed = Number(draft)
    if (Number.isFinite(parsed) && parsed > 0) {
      onSave(parsed, selectedMonth)
    }
  }

  return (
    <section className="section-block budget-panel">
      <div className="section-heading">
        <div>
          <span className="eyebrow">월별 생활비</span>
          <h2>예산·잔액 게이지</h2>
        </div>
        <span className="section-caption">
          {stats.safeBudget > 0 ? '예산 설정됨' : '예산 미설정'}
        </span>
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

      <div className="budget-input-row">
        <label className="field">
          <span>월간 생활비 목표 예산</span>
          <input
            inputMode="decimal"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="예: 300000"
          />
        </label>
        <button type="button" className="secondary-button" onClick={saveBudget}>
          예산 저장
        </button>
      </div>

      {stats.safeBudget === 0 ? (
        <p className="validation">예산을 0보다 큰 금액으로 설정해 주세요.</p>
      ) : (
        <>
          <div className="budget-numbers">
            <div>
              <span>{formatMonthLabel(selectedMonth)} 지출</span>
              <strong>{formatCurrency(stats.spent)}원</strong>
            </div>
            <div>
              <span>잔여 예산</span>
              <strong>{formatCurrency(stats.remaining)}원</strong>
            </div>
          </div>
          <div className="gauge-track" aria-label={`예산 소진율 ${stats.usedPercent.toFixed(0)}%`}>
            <span style={{ width: `${stats.usedPercent}%` }} />
          </div>
          <div className="gauge-caption">
            <span>예산 소진율</span>
            <b>{stats.usedPercent.toFixed(0)}%</b>
          </div>
          <div className={`budget-feedback is-${feedback}`}>
            <span>지출 속도 피드백</span>
            <strong>{feedback}</strong>
            <small>
              월 경과율 {elapsedPercent.toFixed(0)}% · 예산 소진{' '}
              {stats.usedPercent.toFixed(0)}%
            </small>
          </div>
          <div className="budget-breakdown">
            <div>
              <span>식비</span>
              <strong>{formatCurrency(stats.foodSpend)}원</strong>
              <small>{foodPercent.toFixed(0)}%</small>
            </div>
            <div>
              <span>생필품/생활비</span>
              <strong>{formatCurrency(stats.livingSpend)}원</strong>
              <small>{livingPercent.toFixed(0)}%</small>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
