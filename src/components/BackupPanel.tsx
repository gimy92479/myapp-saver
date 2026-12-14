import { useRef, useState } from 'react'

interface BackupPanelProps {
  onExport: () => void
  onImport: (text: string) => string | null
}

export function BackupPanel({ onExport, onImport }: BackupPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState('')

  async function importFile(file: File | undefined) {
    if (!file) return
    try {
      const error = onImport(await file.text())
      setStatus(error ?? '백업을 복원했습니다.')
    } catch {
      setStatus('파일을 읽을 수 없습니다.')
    }
  }

  return (
    <section className="section-block backup-panel">
      <div className="section-heading">
        <div>
          <span className="eyebrow">데이터 백업</span>
          <h2>JSON 내보내기·가져오기</h2>
        </div>
        <span className="section-caption">localStorage 전체 복원</span>
      </div>
      <div className="backup-actions">
        <button type="button" onClick={onExport}>
          JSON 다운로드
        </button>
        <button type="button" onClick={() => inputRef.current?.click()}>
          백업 JSON 가져오기
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="application/json,.json"
          onChange={(event) => {
            void importFile(event.target.files?.[0])
            event.target.value = ''
          }}
        />
      </div>
      {status && <p className="backup-status">{status}</p>}
    </section>
  )
}
