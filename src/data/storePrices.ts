import fallbackPrices from './fallbackPrices.json'
import type { MyStore, StoreProductPrice, Unit } from '../types'
import { normalizeItemName } from '../utils/calculations'

type FallbackPrice = { price: number; unit: Unit }
const fallback = fallbackPrices as Record<string, FallbackPrice>

const brandFactors: Record<string, number> = {
  이마트: 1,
  홈플러스: 0.97,
  롯데마트: 1.03,
}

function hashStore(storeId: string): number {
  return [...storeId].reduce((sum, char) => sum + char.charCodeAt(0), 0)
}

export function getStoreProductPrices(
  itemName: string,
  unit: Unit,
  stores: MyStore[],
  fallbackOverride?: { price: number; amount: number },
): StoreProductPrice[] {
  const normalized = normalizeItemName(itemName)
  const base = fallbackOverride
    ? {
        price: fallbackOverride.price,
        unit,
      }
    : fallback[normalized]
  if (!base || base.unit !== unit) return []

  const updatedAt = '2026-12-14T00:00:00.000Z'
  return stores.map((store) => {
      const hash = hashStore(store.id)
      const variation = ((hash % 9) - 4) / 100
      const factor = (brandFactors[store.brand] ?? 1) + variation
      const price = Math.round(base.price * factor)
      const amount =
        fallbackOverride?.amount ??
        (unit === 'g' || unit === 'ml' ? 100 : 1)
      const unitPrice = (price / amount) * (unit === 'g' || unit === 'ml' ? 100 : 1)
      return {
        storeId: store.id,
        itemName: normalized,
        productName: itemName.trim(),
        price,
        amount,
        unit,
        unitPrice,
        isSale: hash % 4 === 0,
        updatedAt,
        expenseGroup:
          unit === 'roll' || unit === 'sheet' || unit === 'pack'
            ? '생필품/생활비'
            : '식비',
        category:
          unit === 'roll' || unit === 'sheet' || unit === 'pack'
            ? '생활잡화/기타'
            : '신선식품',
        storeName: store.name,
        source: 'fallback',
        sourceLabel: '기준 시세',
      }
    })
}

export function getStoreCatalog(): Array<{
  itemName: string
  unit: Unit
}> {
  return Object.entries(fallback)
    .filter(([, quote]) => quote && quote.unit)
    .map(([itemName, quote]) => ({
      itemName,
      unit: quote.unit,
    }))
}
