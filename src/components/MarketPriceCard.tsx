import { useEffect, useState } from 'react'
import type { Unit } from '../types'
import { formatCurrency, getUnitLabel } from '../utils/calculations'
import { fetchMarketPrice } from '../utils/priceApi'

interface MarketPriceCardProps {
  itemName: string
  unit: Unit
}

export function MarketPriceCard({ itemName, unit }: MarketPriceCardProps) {
  const [status, setStatus] = useState<'loading' | 'ready'>('loading')
  const [message, setMessage] = useState('')
  const [price, setPrice] = useState<number | null>(null)
  const [source, setSource] = useState('')

  useEffect(() => {
    let active = true
    setStatus('loading')
    setPrice(null)

    fetchMarketPrice(itemName).then((result) => {
      if (!active) return
      setStatus('ready')
      setPrice(result.quote?.price ?? null)
      setSource(
        result.source === 'api'
          ? '공공 API'
          : result.source === 'cache'
            ? '24시간 캐시'
            : '내장 시세',
      )
      setMessage(result.message ?? '')
    })

    return () => {
      active = false
    }
  }, [itemName])

  const unitText = getUnitLabel(unit)

  return (
    <section className="market-card">
      <div>
        <span className="eyebrow">공공 물가 시세</span>
        <h2>{itemName.trim() || '품목을 입력하세요'}</h2>
      </div>
      {status === 'loading' ? (
        <p className="muted">시세를 확인하는 중…</p>
      ) : price ? (
        <div className="market-price">
          <strong>{formatCurrency(price)}원</strong>
          <span>{unitText} 기준 · {source}</span>
        </div>
      ) : (
        <p className="muted">{message || '표시할 시세가 없습니다.'}</p>
      )}
      {message && price && <p className="market-note">{message}</p>}
    </section>
  )
}
