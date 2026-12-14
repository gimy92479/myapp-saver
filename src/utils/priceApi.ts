import fallbackPrices from '../data/fallbackPrices.json'
import type { ApiCacheEntry, MarketPriceResult, Unit } from '../types'
import { normalizeItemName } from './calculations'
import { readStorage, STORAGE_KEYS, writeStorage } from './storage'

const CACHE_TTL_MS = 24 * 60 * 60 * 1000

type FallbackPrice = { price: number; unit: Unit }
const FALLBACK_PRICES = fallbackPrices as Record<string, FallbackPrice>

function normalizeUnit(value: unknown): Unit | null {
  if (value === 'g' || value === 'ml' || value === 'ea') return value
  if (value === 'roll' || value === 'sheet' || value === 'pack') return value
  if (value === '개') return 'ea'
  return null
}

function extractApiQuote(payload: unknown): MarketPriceResult['quote'] {
  if (!payload || typeof payload !== 'object') return null
  const source = payload as Record<string, unknown>
  const candidate =
    (source.data as Record<string, unknown> | undefined) ??
    (source.result as Record<string, unknown> | undefined) ??
    (source.item as Record<string, unknown> | undefined) ??
    source

  if (Array.isArray(candidate)) {
    return extractApiQuote(candidate[0])
  }
  if (!candidate || typeof candidate !== 'object') return null

  const record = candidate as Record<string, unknown>
  const rawPrice =
    record.averagePrice ??
    record.avgPrice ??
    record.unitPrice ??
    record.price ??
    record.average
  const price = typeof rawPrice === 'number' ? rawPrice : Number(rawPrice)
  const unit = normalizeUnit(record.unit ?? record.unitType)

  if (!Number.isFinite(price) || price <= 0 || !unit) return null
  return { price, unit, source: 'api' }
}

function getFallbackQuote(itemName: string): MarketPriceResult['quote'] {
  const fallback = FALLBACK_PRICES[normalizeItemName(itemName)]
  if (!fallback || !Number.isFinite(fallback.price) || fallback.price <= 0) return null
  return { price: fallback.price, unit: fallback.unit, source: 'fallback' }
}

export async function fetchMarketPrice(itemName: string): Promise<MarketPriceResult> {
  const normalized = normalizeItemName(itemName)
  if (!normalized) {
    return { quote: null, source: 'fallback', message: '품목명을 입력해 주세요.' }
  }

  const storedCache = readStorage<unknown>(STORAGE_KEYS.apiCache, {})
  const cache =
    storedCache && typeof storedCache === 'object' && !Array.isArray(storedCache)
      ? (storedCache as Record<string, ApiCacheEntry>)
      : {}
  const cached = cache[normalized]
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return {
      quote: { ...cached.quote, source: 'cache' },
      source: 'cache',
    }
  }

  const apiUrl = import.meta.env.VITE_PUBLIC_PRICE_API_URL as string | undefined
  const apiKey = import.meta.env.VITE_PUBLIC_PRICE_API_KEY as string | undefined

  if (apiUrl && apiKey) {
    try {
      const requestUrl = new URL(apiUrl)
      requestUrl.searchParams.set('item', itemName.trim())
      const response = await fetch(requestUrl.toString(), {
        headers: {
          Accept: 'application/json',
          'X-API-Key': apiKey,
          Authorization: `Bearer ${apiKey}`,
        },
      })
      if (!response.ok) throw new Error(`API response: ${response.status}`)

      const json: unknown = await response.json()
      const apiQuote = extractApiQuote(json)
      if (apiQuote) {
        const nextCache = {
          ...cache,
          [normalized]: { timestamp: Date.now(), quote: apiQuote },
        }
        writeStorage(STORAGE_KEYS.apiCache, nextCache)
        return { quote: apiQuote, source: 'api' }
      }
    } catch {
      // CORS, network, URL, and response errors fall through to fallback.
    }
  }

  const fallback = getFallbackQuote(itemName)
  return {
    quote: fallback,
    source: 'fallback',
    message: fallback ? '내장 평균 시세를 표시합니다.' : '지원하지 않는 품목입니다.',
  }
}
