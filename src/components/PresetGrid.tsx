import type { Preset } from '../types'
import { getUnitLabel } from '../utils/calculations'

interface PresetGridProps {
  presets: Preset[]
  checklist: string[]
  onApply: (preset: Preset) => void
  onToggleChecklist: (presetId: string) => void
}

export function PresetGrid({
  presets,
  checklist,
  onApply,
  onToggleChecklist,
}: PresetGridProps) {
  return (
    <section className="section-block preset-section">
      <div className="section-heading">
        <div>
          <span className="eyebrow">자취생 20선</span>
          <h2>원클릭 프리셋</h2>
        </div>
        <span className="section-caption">눌러서 품목·단위 입력</span>
      </div>
      <div className="preset-grid">
        {presets.map((preset) => {
          const checked = checklist.includes(preset.id)
          return (
            <div className="preset-card" key={preset.id}>
              <button
                type="button"
                className="preset-apply"
                onClick={() => onApply(preset)}
              >
                <span>{preset.emoji}</span>
                <b>{preset.name}</b>
                <small>
                  {getUnitLabel(preset.unit)}
                </small>
              </button>
              <button
                type="button"
                className={`checklist-button ${checked ? 'is-checked' : ''}`}
                onClick={() => onToggleChecklist(preset.id)}
                aria-label={`${preset.name} 장보기 체크리스트 ${checked ? '해제' : '담기'}`}
              >
                {checked ? '담김' : '담기'}
              </button>
            </div>
          )
        })}
      </div>
    </section>
  )
}
