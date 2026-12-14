import { useState } from 'react'
import type {
  ChecklistItem,
  ExpenseCategory,
  ExpenseGroup,
  Unit,
} from '../types'
import { formatCurrency } from '../utils/calculations'

interface ChecklistPanelProps {
  items: ChecklistItem[]
  onAdd: (item: Omit<ChecklistItem, 'id' | 'checked'>) => void
  onUpdate: (id: string, patch: Partial<ChecklistItem>) => void
  onDelete: (id: string) => void
  onBulkConfirm: () => void
}

export function ChecklistPanel({
  items,
  onAdd,
  onUpdate,
  onDelete,
  onBulkConfirm,
}: ChecklistPanelProps) {
  const [name, setName] = useState('')
  const [quantity, setQuantity] = useState('')
  const [unit, setUnit] = useState<Unit>('g')
  const [expenseGroup, setExpenseGroup] =
    useState<ExpenseGroup>('식비')
  const [category, setCategory] =
    useState<ExpenseCategory>('신선식품')
  const [estimatedPrice, setEstimatedPrice] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState<ChecklistItem | null>(null)

  const parsedQuantity = Number(quantity)
  const parsedPrice = Number(estimatedPrice)
  const valid =
    name.trim() !== '' &&
    Number.isFinite(parsedQuantity) &&
    parsedQuantity > 0 &&
    Number.isFinite(parsedPrice) &&
    parsedPrice > 0

  function submit() {
    if (!valid) return
    onAdd({
      name: name.trim(),
      quantity: parsedQuantity,
      unit,
      estimatedPrice: parsedPrice,
      expenseGroup,
      category,
    })
    setName('')
    setQuantity('')
    setEstimatedPrice('')
  }

  function beginEdit(item: ChecklistItem) {
    setEditingId(item.id)
    setEditDraft({ ...item })
  }

  function cancelEdit() {
    setEditingId(null)
    setEditDraft(null)
  }

  function saveEdit() {
    if (!editingId || !editDraft) return
    const nameValid = editDraft.name.trim().length > 0
    const quantityValid =
      Number.isFinite(editDraft.quantity) && editDraft.quantity > 0
    const priceValid =
      Number.isFinite(editDraft.estimatedPrice) &&
      editDraft.estimatedPrice >= 0
    if (!nameValid || !quantityValid || !priceValid) return

    onUpdate(editingId, {
      name: editDraft.name.trim(),
      quantity: editDraft.quantity,
      unit: editDraft.unit,
      estimatedPrice: editDraft.estimatedPrice,
      expenseGroup: editDraft.expenseGroup,
      category: editDraft.category,
    })
    cancelEdit()
  }

  const editValid =
    editDraft !== null &&
    editDraft.name.trim().length > 0 &&
    Number.isFinite(editDraft.quantity) &&
    editDraft.quantity > 0 &&
    Number.isFinite(editDraft.estimatedPrice) &&
    editDraft.estimatedPrice >= 0

  const checkedCount = items.filter((item) => item.checked).length
  const checkedTotal = items.reduce(
    (sum, item) =>
      item.checked && Number.isFinite(item.estimatedPrice)
        ? sum + item.estimatedPrice
        : sum,
    0,
  )

  return (
    <section className="section-block checklist-panel">
      <div className="section-heading">
        <div>
          <span className="eyebrow">마트 전 체크리스트</span>
          <h2>살 품목과 예상 금액</h2>
        </div>
        <span className="section-caption">{checkedCount}개 체크됨</span>
      </div>

      <div className="checklist-form">
        <label className="field checklist-name">
          <span>품목명</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="예: 계란"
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
          <span>세부 카테고리</span>
          <select
            value={category}
            onChange={(event) =>
              setCategory(event.target.value as ExpenseCategory)
            }
          >
            {(expenseGroup === '식비'
              ? ['신선식품', '가공식품/간식', '외식/배달']
              : ['세탁/주방세제', '욕실/위생용품', '생활잡화/기타']
            ).map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>용량/수량</span>
          <div className="input-with-unit">
            <input
              inputMode="decimal"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              placeholder="0"
            />
            <select
              aria-label="단위"
              value={unit}
              onChange={(event) => setUnit(event.target.value as Unit)}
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
        <label className="field">
          <span>예상 금액</span>
          <input
            inputMode="decimal"
            value={estimatedPrice}
            onChange={(event) => setEstimatedPrice(event.target.value)}
            placeholder="0"
          />
        </label>
        <button
          type="button"
          className="checklist-add-button"
          disabled={!valid}
          onClick={submit}
        >
          품목 추가
        </button>
      </div>

      {items.length === 0 ? (
        <p className="empty-state">추가한 장보기 품목이 없습니다.</p>
      ) : (
        <ul className="checklist-list">
          {items.map((item) => (
            <li key={item.id} className={item.checked ? 'is-checked' : ''}>
              <input
                type="checkbox"
                checked={item.checked}
                onChange={() =>
                  onUpdate(item.id, { checked: !item.checked })
                }
                aria-label={`${item.name} 체크`}
              />
              {editingId === item.id && editDraft ? (
                <div className="checklist-edit-form">
                  <label className="field">
                    <span>품목명</span>
                    <input
                      value={editDraft.name}
                      onChange={(event) =>
                        setEditDraft({
                          ...editDraft,
                          name: event.target.value,
                        })
                      }
                    />
                  </label>
                  <label className="field">
                    <span>대분류</span>
                    <select
                      value={editDraft.expenseGroup ?? '식비'}
                      onChange={(event) => {
                        const expenseGroup =
                          event.target.value as ExpenseGroup
                        setEditDraft({
                          ...editDraft,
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
                      value={editDraft.category ?? '신선식품'}
                      onChange={(event) =>
                        setEditDraft({
                          ...editDraft,
                          category: event.target.value as ExpenseCategory,
                        })
                      }
                    >
                      {(editDraft.expenseGroup === '생필품/생활비'
                        ? ['세탁/주방세제', '욕실/위생용품', '생활잡화/기타']
                        : ['신선식품', '가공식품/간식', '외식/배달']
                      ).map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>용량/수량</span>
                    <div className="input-with-unit">
                      <input
                        inputMode="decimal"
                        value={editDraft.quantity}
                        onChange={(event) =>
                          setEditDraft({
                            ...editDraft,
                            quantity: Number(event.target.value),
                          })
                        }
                      />
                      <select
                        value={editDraft.unit}
                        onChange={(event) =>
                          setEditDraft({
                            ...editDraft,
                            unit: event.target.value as Unit,
                          })
                        }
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
                  <label className="field">
                    <span>예상 금액</span>
                    <input
                      inputMode="decimal"
                      value={editDraft.estimatedPrice}
                      onChange={(event) =>
                        setEditDraft({
                          ...editDraft,
                          estimatedPrice: Number(event.target.value),
                        })
                      }
                    />
                  </label>
                  <div className="checklist-edit-actions">
                    <button
                      type="button"
                      disabled={!editValid}
                      onClick={saveEdit}
                    >
                      수정 저장
                    </button>
                    <button type="button" onClick={cancelEdit}>
                      취소
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="checklist-item-info">
                    <b>{item.name}</b>
                    <span>
                      {item.expenseGroup ?? '식비'} ·{' '}
                      {item.category ?? '신선식품'}
                    </span>
                    <span>
                      {item.quantity}
                      {item.unit === 'ea' ? '개' : item.unit}
                    </span>
                  </div>
                  <label className="checklist-price-display">
                    <span>예상 금액</span>
                    <strong>{formatCurrency(item.estimatedPrice)}원</strong>
                  </label>
                  <div className="checklist-item-actions">
                    <button
                      type="button"
                      onClick={() => beginEdit(item)}
                    >
                      수정
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label={`${item.name} 삭제`}
                    >
                      삭제
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="checklist-total">
        <span>체크 항목 예상 합계</span>
        <strong>{formatCurrency(checkedTotal)}원</strong>
      </div>
      <button
        type="button"
        className="bulk-confirm-button"
        disabled={checkedCount === 0}
        onClick={onBulkConfirm}
      >
        체크 항목 구매 내역으로 일괄 확정
      </button>
    </section>
  )
}
