import type { MyStore, StoreProductPrice, Unit } from '../types'
import { normalizeItemName } from './calculations'
import { readStorage, STORAGE_KEYS, writeStorage } from './storage'

export const PUBLIC_PRICE_API_ENDPOINT =
  'https://api.odcloud.kr/api/consumer-price/v1/prices'

const CACHE_TTL_MS = 24 * 60 * 60 * 1000

type PublicPrice = Pick<
  StoreProductPrice,
  'price' | 'amount' | 'unit' | 'unitPrice' | 'isSale' | 'updatedAt'
>

interface CacheEntry {
  timestamp: number
  quote: PublicPrice
}

function normalizeUnit(value: unknown): Unit | null {
  if (
    value === 'g' ||
    value === 'ml' ||
    value === 'ea' ||
    value === 'roll' ||
    value === 'sheet' ||
    value === 'pack'
  ) {
    return value
  }
  if (value === '개') return 'ea'
  if (value === '롤') return 'roll'
  if (value === '매' || value === '장') return 'sheet'
  if (value === '팩' || value === '세트') return 'pack'
  return null
}

function numberValue(record: Record<string, unknown>, names: string[]) {
  for (const name of names) {
    const value = record[name]
    const parsed =
      typeof value === 'number' ? value : value === undefined ? NaN : Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return null
}

function stringValue(record: Record<string, unknown>, names: string[]) {
  for (const name of names) {
    const value = record[name]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return ''
}

function collectRows(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    return payload.flatMap((item) =>
      item && typeof item === 'object'
        ? collectRows(item)
        : [],
    )
  }
  if (!payload || typeof payload !== 'object') return []
  const record = payload as Record<string, unknown>
  const rows: Record<string, unknown>[] = []
  const keys = [
    'item',
    'items',
    'row',
    'rows',
    'data',
    'result',
    'body',
    'response',
  ]

  for (const key of keys) {
    const value = record[key]
    if (Array.isArray(value)) {
      rows.push(
        ...value.filter(
          (item): item is Record<string, unknown> =>
            Boolean(item) && typeof item === 'object' && !Array.isArray(item),
        ),
      )
    } else if (value && typeof value === 'object') {
      rows.push(...collectRows(value))
    }
  }

  if (
    record.goodName !== undefined ||
    record.itemName !== undefined ||
    record.productName !== undefined ||
    record.goodPrice !== undefined ||
    record.price !== undefined
  ) {
    rows.push(record)
  }
  return rows
}

function normalizeMatch(value: string) {
  return value.toLowerCase().replace(/[\s\-_/().]/g, '')
}

function parsePublicPrice(
  payload: unknown,
  store: MyStore,
  itemName: string,
  unit: Unit,
): PublicPrice | null {
  const serialized = JSON.stringify(payload)
  if (
    serialized.includes('NO_OPENAPI_SERVICE_ERROR') ||
    serialized.includes('resultCode":"12') ||
    serialized.includes('resultCode":12')
  ) {
    return null
  }

  const normalizedItem = normalizeItemName(itemName)
  const normalizedStore = normalizeMatch(store.name)
  const rows = collectRows(payload)

  for (const row of rows) {
    const apiItem = normalizeItemName(
      stringValue(row, [
        'goodName',
        'itemName',
        'productName',
        'name',
        'goodInspectName',
      ]),
    )
    if (apiItem && apiItem !== normalizedItem) continue

    const apiStore = normalizeMatch(
      stringValue(row, [
        'storeName',
        'martName',
        'marketName',
        'placeName',
        'shopName',
        'goodStoreName',
      ]),
    )
    if (
      apiStore &&
      !apiStore.includes(normalizedStore) &&
      !normalizedStore.includes(apiStore)
    ) {
      continue
    }

    const apiUnit = normalizeUnit(
      row.unit ?? row.unitType ?? row.goodUnit ?? row.saleUnit,
    )
    if (apiUnit && apiUnit !== unit) continue

    const directUnitPrice = numberValue(row, [
      'unitPrice',
      'baseUnitPrice',
      'averageUnitPrice',
    ])
    const price = numberValue(row, [
      'goodPrice',
      'price',
      'salePrice',
      'averagePrice',
      'avgPrice',
    ])
    const amount =
      numberValue(row, [
        'goodAmount',
        'amount',
        'quantity',
        'contentAmount',
        'unitAmount',
      ]) ?? (unit === 'g' || unit === 'ml' ? 100 : 1)

    if (directUnitPrice === null && (price === null || price <= 0)) continue
    const unitPrice =
      directUnitPrice ??
      (price !== null && amount > 0
        ? (price / amount) * (unit === 'g' || unit === 'ml' ? 100 : 1)
        : null)
    if (unitPrice === null || unitPrice <= 0) continue

    const saleValue = stringValue(row, [
      'saleYn',
      'isSale',
      'discountYn',
      'sale',
    ]).toLowerCase()
    const isSale =
      saleValue === 'y' ||
      saleValue === 'yes' ||
      saleValue === 'true' ||
      saleValue === '1'

    return {
      price: price ?? unitPrice,
      amount,
      unit,
      unitPrice,
      isSale,
      updatedAt:
        stringValue(row, ['updatedAt', 'inspectDate', 'goodInspectDate']) ||
        new Date().toISOString(),
    }
  }

  return null
}

export async function fetchPublicStorePrice(
  store: MyStore,
  itemName: string,
  unit: Unit,
): Promise<PublicPrice | null> {
  const apiUrl =
    (import.meta.env.VITE_PRICE_API_URL as string | undefined) ||
    (import.meta.env.VITE_PUBLIC_PRICE_API_URL as string | undefined) ||
    PUBLIC_PRICE_API_ENDPOINT
  const apiKey =
    (import.meta.env.VITE_PRICE_API_KEY as string | undefined) ||
    (import.meta.env.VITE_PUBLIC_PRICE_API_KEY as string | undefined)
  if (!apiKey) return null

  const cacheKey = `store:${store.consumerStoreId}:${normalizeItemName(itemName)}:${unit}`
  const storedCache = readStorage<unknown>(STORAGE_KEYS.apiCache, {})
  const cache =
    storedCache && typeof storedCache === 'object' && !Array.isArray(storedCache)
      ? (storedCache as Record<string, CacheEntry>)
      : {}
  const cached = cache[cacheKey]
  if (
    cached?.quote &&
    cached.timestamp &&
    Date.now() - cached.timestamp < CACHE_TTL_MS
  ) {
    return cached.quote
  }

  try {
    const requestUrl = new URL(apiUrl)
    requestUrl.searchParams.set('serviceKey', apiKey)
    requestUrl.searchParams.set('item', itemName.trim())
    requestUrl.searchParams.set('store', store.name)
    requestUrl.searchParams.set('storeName', store.name)
    requestUrl.searchParams.set('type', 'json')

    const response = await fetch(requestUrl.toString(), {
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) return null
    const payload: unknown = await response.json()
    const parsed = parsePublicPrice(payload, store, itemName, unit)
    if (!parsed) return null

    writeStorage(STORAGE_KEYS.apiCache, {
      ...cache,
      [cacheKey]: { timestamp: Date.now(), quote: parsed },
    })
    return parsed
  } catch {
    return null
  }
}
