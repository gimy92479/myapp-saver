export const STORAGE_KEYS = {
  budget: 'grocery_note_v1_budget',
  history: 'grocery_note_v1_history',
  checklist: 'grocery_note_v1_checklist',
  checklistDetails: 'grocery_note_v1_checklist_details',
  myStores: 'grocery_note_v1_my_stores',
  defaultStore: 'grocery_note_v1_default_store',
  customProducts: 'grocery_note_v1_custom_products',
  ledger: 'grocery_note_v1_ledger',
  apiCache: 'grocery_note_v1_api_cache',
} as const

export function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return fallback
    return JSON.parse(raw) as T
  } catch {
    try {
      window.localStorage.removeItem(key)
    } catch {
      // Storage can be unavailable in privacy mode.
    }
    return fallback
  }
}

export function writeStorage<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch (error) {
    if (error instanceof DOMException && error.name === 'QuotaExceededError') {
      return false
    }
    return false
  }
}

export function removeStorage(key: string): boolean {
  try {
    window.localStorage.removeItem(key)
    return true
  } catch {
    return false
  }
}
