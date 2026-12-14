import type {
  CalculatedProduct,
  ExpenseCategory,
  ExpenseGroup,
  ProductInput,
  Promotion,
  Unit,
} from '../types'
import {
  formatCurrency,
  getProductValidation,
  getUnitShortLabel,
} from '../utils/calculations'

interface ProductCardProps {
  label: 'A' | 'B'
  value: ProductInput
  result: CalculatedProduct | null
  isWinner: boolean
  onChange: (next: ProductInput) => void
  onConfirm: () => void
}

export function ProductCard({
  label,
  value,
  result,
  isWinner,
  onChange,
  onConfirm,
}: ProductCardProps) {
  const validation = getProductValidation(value)
  const unitLabel = getUnitShortLabel(value.unit)

  function update<K extends keyof ProductInput>(key: K, next: ProductInput[K]) {
    onChange({ ...value, [key]: next })
  }

  return (
    <article className={`product-card ${isWinner ? 'is-winner' : ''}`}>
      <div className="card-heading">
        <span className="product-label">상품 {label}</span>
        {isWinner && <span className="winner-badge">최저가</span>}
      </div>

      <label className="field">
        <span>품목명</span>
        <input
          value={value.name}
          onChange={(event) => update('name', event.target.value)}
          placeholder="예: 닭가슴살"
        />
      </label>

      <div className="field-row">
        <label className="field">
          <span>가격 (원)</span>
          <input
            inputMode="decimal"
            value={value.price}
            onChange={(event) => update('price', event.target.value)}
            placeholder="0"
          />
        </label>
        <label className="field">
          <span>용량/수량</span>
          <div className="input-with-unit">
            <input
              inputMode="decimal"
              value={value.quantity}
              onChange={(event) => update('quantity', event.target.value)}
              placeholder="0"
            />
            <select
              aria-label="단위"
              value={value.unit}
              onChange={(event) => update('unit', event.target.value as Unit)}
            >
              <option value="g">g</option>
              <option value="ml">ml</option>
              <option value="ea">개</option>
              <option value="roll">롤</option>
              <option value="sheet">매(장)</option>
              <option value="pack">팩/세트</option>
            </select>
          </div>

        </label>
      </div>

      <div className="pricing-options">
        <label className="field">
          <span>대분류</span>
          <select
            value={value.expenseGroup}
            onChange={(event) => {
              const expenseGroup = event.target.value as ExpenseGroup
              onChange({
                ...value,
                expenseGroup,
                category:
                  expenseGroup === '식비'
                    ? '신선식품'
                    : '세탁/주방세제',
              })
            }}
          >
            <option value="식비">식비</option>
            <option value="생필품/생활비">생필품/생활비</option>
          </select>
        </label>
        <label className="field">
          <span>세부 카테고리</span>
          <select
            value={value.category}
            onChange={(event) =>
              update('category', event.target.value as ExpenseCategory)
            }
          >
            {value.expenseGroup === '식비' ? (
              <>
                <option value="신선식품">신선식품</option>
                <option value="가공식품/간식">가공식품/간식</option>
                <option value="외식/배달">외식/배달</option>
              </>
            ) : (
              <>
                <option value="세탁/주방세제">세탁/주방세제</option>
                <option value="욕실/위생용품">욕실/위생용품</option>
                <option value="생활잡화/기타">생활잡화/기타</option>
              </>
            )}
          </select>
        </label>
      </div>

      <div className="pricing-options">
        <label className="field">
          <span>묶음 행사</span>
          <select
            value={value.promotion}
            onChange={(event) =>
              update('promotion', event.target.value as Promotion)
            }
          >
            <option value="none">없음</option>
            <option value="1+1">1+1</option>
            <option value="2+1">2+1</option>
          </select>
        </label>
        <label className="field">
          <span>할인율 (%)</span>
          <input
            inputMode="decimal"
            value={value.discountPercent}
            onChange={(event) =>
              update('discountPercent', event.target.value)
            }
            placeholder="0"
          />
        </label>
      </div>

      <div className="unit-price-box">
        <span>{result?.unitLabel ?? '단위 가격'}</span>
        <strong>
          {result ? `${formatCurrency(result.unitPrice)}원` : '—'}
        </strong>
        <small>{unitLabel} 기준</small>
        {result && (
          <small>
            실지불 {formatCurrency(result.effectivePaidPrice)}원 · 총{' '}
            {result.effectiveQuantity}
            {unitLabel}
          </small>
        )}
      </div>

      {validation && <p className="validation">{validation}</p>}

      <button
        type="button"
        className="primary-button"
        disabled={Boolean(validation)}
        onClick={onConfirm}
      >
        상품 {label} 구매 확정
      </button>
    </article>
  )
}
