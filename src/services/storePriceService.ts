import { getStoreProductPrices } from '../data/storePrices'
import type {
  MyStore,
  PurchaseHistory,
  StoreProductPrice,
  Unit,
} from '../types'
import { normalizeItemName } from '../utils/calculations'
import { fetchPublicStorePrice } from '../utils/publicStorePriceApi'

function getLatestRecord(
  history: PurchaseHistory[],
  store: MyStore,
  itemName: string,
  unit: Unit,
): PurchaseHistory | null {
  const normalizedItem = normalizeItemName(itemName)
  const normalizedStore = normalizeItemName(store.name)
  return (
    history
      .filter(
        (entry) =>
          normalizeItemName(entry.itemName) === normalizedItem &&
          entry.unit === unit &&
          (entry.storeId === store.id ||
            (entry.storeId === undefined &&
              entry.storeName !== undefined &&
              normalizeItemName(entry.storeName) === normalizedStore)),
      )
      .sort(
        (a, b) =>
          new Date(b.purchasedAt).getTime() -
          new Date(a.purchasedAt).getTime(),
      )[0] ?? null
  )
}

export async function getIntegratedStorePrices(
  stores: MyStore[],
  itemName: string,
  unit: Unit,
  history: PurchaseHistory[],
  fallbackOverride?: { price: number; amount: number },
): Promise<StoreProductPrice[]> {
  const fallbackPrices = getStoreProductPrices(
    itemName,
    unit,
    stores,
    fallbackOverride,
  )
  if (fallbackPrices.length === 0) return []

  return Promise.all(
    fallbackPrices.map(async (fallback) => {
      const store = stores.find((item) => item.id === fallback.storeId)
      if (!store) return fallback

      const record = getLatestRecord(history, store, itemName, unit)
      if (record) {
        return {
          ...fallback,
          price: record.price,
          amount: record.quantity,
          unitPrice: record.unitPrice,
          isSale: false,
          updatedAt: record.purchasedAt,
          storeName: store.name,
          source: 'my_record',
          sourceLabel: '내 기록',
        }

      }

      const publicPrice = await fetchPublicStorePrice(store, itemName, unit)
      if (!publicPrice) return fallback

      return {
        ...fallback,
        ...publicPrice,
        storeName: store.name,
        source: 'public_api',
        sourceLabel: '공공 시세',
      }
    }),
  )
}

export interface CartStoreTotal {
  storeId: string
  storeName: string
  total: number
  itemCount: number
  sourceCounts: Record<'my_record' | 'public_api' | 'fallback', number>
  items: StoreProductPrice[]
}

export async function getCartStoreTotals(
  stores: MyStore[],
  cartItems: Array<{
    name: string
    quantity: number
    unit: Unit
    estimatedPrice: number
    storeId?: string
  }>,
  history: PurchaseHistory[],
): Promise<CartStoreTotal[]> {
  if (stores.length === 0 || cartItems.length === 0) return []

  const itemResults = await Promise.all(
    cartItems.map(async (item) =>
      Promise.all(
        stores.map(async (store) => {
          const fallbackOverride =
            item.storeId === store.id &&
            Number.isFinite(item.estimatedPrice) &&
            item.estimatedPrice > 0
              ? {
                  price: item.estimatedPrice,
                  amount: item.quantity,
                }
              : undefined
          const results = await getIntegratedStorePrices(
            [store],
            item.name,
            item.unit,
            history,
            fallbackOverride,
          )
          return results[0]
        }),
      ),
    ),
  )

  return stores.map((store) => {
    const items = itemResults
      .map((results) => results[stores.indexOf(store)])
      .filter((result): result is StoreProductPrice => result !== undefined)
    const sourceCounts: CartStoreTotal['sourceCounts'] = {
      my_record: 0,
      public_api: 0,
      fallback: 0,
    }
    items.forEach((item) => {
      sourceCounts[item.source] += 1
    })

    return {
      storeId: store.id,
      storeName: store.name,
      total: items.reduce((sum, item) => sum + item.price, 0),
      itemCount: items.length,
      sourceCounts,
      items,
    }
  })
}
