import { useEffect, useRef, useState } from 'react'
import { sampleStores } from '../data/sampleStores'
import type { MyStore } from '../types'

interface StoreMapModalProps {
  open: boolean
  stores: MyStore[]
  onClose: () => void
  onAdd: (store: MyStore) => void
}

type MapMode = 'loading' | 'kakao' | 'fallback'

const NATIONWIDE_REGIONS = [
  '서울',
  '부산',
  '대구',
  '인천',
  '광주',
  '대전',
  '울산',
  '세종',
  '경기',
  '강원',
  '충북',
  '충남',
  '전북',
  '전남',
  '경북',
  '경남',
  '제주',
] as const

const NATIONWIDE_BRANDS = [
  '이마트',
  '홈플러스',
  '롯데마트',
  '코스트코',
  '트레이더스',
  '메가마트',
  '노브랜드',
  '하나로마트',
] as const

function getKakaoSdk(): KakaoSdk | undefined {
  return window.kakao
}

function loadKakaoSdk(key: string): Promise<KakaoSdk> {
  return new Promise((resolve, reject) => {
    const existing = getKakaoSdk()
    if (existing) {
      existing.maps.load(() => resolve(existing))
      return
    }

    const script = document.createElement('script')
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&libraries=services,clusterer&autoload=false`
    script.async = true
    script.onload = () => {
      const sdk = getKakaoSdk()
      if (!sdk) {
        reject(new Error('Kakao SDK was not initialized'))
        return
      }
      sdk.maps.load(() => resolve(sdk))
    }
    script.onerror = () => reject(new Error('Kakao SDK failed to load'))
    document.head.appendChild(script)
  })
}

function inferBrand(name: string): string {
  if (name.includes('이마트')) return '이마트'
  if (name.includes('홈플러스')) return '홈플러스'
  if (name.includes('롯데마트')) return '롯데마트'
  if (name.includes('코스트코')) return '코스트코'
  if (name.includes('트레이더스')) return '트레이더스'
  if (name.includes('메가마트')) return '메가마트'
  if (name.includes('노브랜드')) return '노브랜드'
  if (name.includes('하나로마트')) return '하나로마트'
  return '대형마트'
}

function placeToStore(place: KakaoPlace): MyStore {
  return {
    id: `kakao-${place.id}`,
    name: place.place_name,
    brand: inferBrand(place.place_name),
    address: place.road_address_name ?? place.address_name ?? '주소 정보 없음',
    lat: Number(place.y),
    lng: Number(place.x),
    consumerStoreId: `kakao-${place.id}`,
    createdAt: new Date().toISOString(),
  }
}

function markerPosition(store: MyStore) {
  const x = Math.max(5, Math.min(95, ((store.lng - 126.8) / 2.4) * 100))
  const y = Math.max(5, Math.min(95, ((37.6 - store.lat) / 2.6) * 100))
  return { left: `${x}%`, top: `${y}%` }
}

function uniqueStores(stores: MyStore[]): MyStore[] {
  const seen = new Set<string>()
  return stores.filter((store) => {
    if (seen.has(store.consumerStoreId)) return false
    seen.add(store.consumerStoreId)
    return true
  })
}

export function StoreMapModal({
  open,
  stores,
  onClose,
  onAdd,
}: StoreMapModalProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const sdkRef = useRef<KakaoSdk | null>(null)
  const mapRef = useRef<KakaoMap | null>(null)
  const clustererRef = useRef<KakaoMarkerClusterer | null>(null)
  const markersRef = useRef<KakaoMarker[]>([])
  const [mode, setMode] = useState<MapMode>('loading')
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<MyStore[]>(sampleStores)
  const [selected, setSelected] = useState<MyStore | null>(sampleStores[0])
  const [notice, setNotice] = useState('')
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    if (!open) return
    const key = import.meta.env.VITE_KAKAO_MAP_KEY as string | undefined
    if (!key) {
      setMode('fallback')
      setResults(sampleStores)
      return
    }

    setMode('loading')
    loadKakaoSdk(key)
      .then((sdk) => {
        sdkRef.current = sdk
        setMode('kakao')
      })
      .catch(() => {
        sdkRef.current = null
        setMode('fallback')
        setNotice('카카오맵을 불러오지 못해 샘플 지도 모드로 표시합니다.')
      })
  }, [open])

  useEffect(() => {
    if (!open || mode !== 'kakao') return
    const sdk = sdkRef.current
    const container = mapContainerRef.current
    if (!sdk || !container) return

    const center = new sdk.maps.LatLng(37.5665, 126.978)
    mapRef.current = new sdk.maps.Map(container, {
      center,
      level: 8,
    })
  }, [open, mode])

  function clearMarkers() {
    clustererRef.current?.clear()
    clustererRef.current = null
    markersRef.current.forEach((marker) => marker.setMap(null))
    markersRef.current = []
  }

  function showKakaoResults(nextStores: MyStore[], nationwide = false) {
    const sdk = sdkRef.current
    const map = mapRef.current
    if (!sdk || !map) return
    clearMarkers()

    const markers = nextStores.map((store) => {
      const marker = new sdk.maps.Marker({
        map,
        position: new sdk.maps.LatLng(store.lat, store.lng),
        title: store.name,
      })
      sdk.maps.event.addListener(marker, 'click', () => setSelected(store))
      return marker
    })
    markersRef.current = markers
    clustererRef.current = new sdk.maps.MarkerClusterer({
      map,
      averageCenter: true,
      minLevel: 4,
    })
    clustererRef.current.addMarkers(markers)
    if (nationwide) {
      map.setCenter(new sdk.maps.LatLng(36.5, 127.8))
      map.setLevel(13)
    } else if (nextStores[0]) {
      map.setCenter(new sdk.maps.LatLng(nextStores[0].lat, nextStores[0].lng))
      map.setLevel(7)
    }
  }

  function searchFallback(keyword: string) {
    const normalized = keyword.trim().toLowerCase()
    const next = normalized
      ? sampleStores.filter((store) =>
          `${store.name} ${store.address} ${store.brand}`
            .toLowerCase()
            .includes(normalized),
        )
      : sampleStores
    setResults(next)
    setSelected(next[0] ?? null)
  }

  function searchKeywordPaged(keyword: string): Promise<MyStore[]> {
    const sdk = sdkRef.current
    if (!sdk) return Promise.resolve([])

    return new Promise((resolve) => {
      const places = new sdk.maps.services.Places()
      const collected: MyStore[] = []
      let page = 1

      const searchPage = () => {
        places.keywordSearch(
          keyword,
          (placesResult, status, pagination) => {
            if (status === 'OK') {
              collected.push(...placesResult.map(placeToStore))
            }

            if (
              status === 'OK' &&
              pagination.hasNextPage &&
              page < 3
            ) {
              page += 1
              pagination.nextPage()
              return
            }
            resolve(uniqueStores(collected))
          },
        )
      }

      searchPage()
    })
  }

  async function searchNationwide() {
    setSearching(true)
    setNotice('전국 매장을 검색하는 중입니다…')
    const keywords = NATIONWIDE_REGIONS.flatMap((region) => [
      `${region} 대형마트`,
      ...NATIONWIDE_BRANDS.map((brand) => `${region} ${brand}`),
    ])
    const batches = await Promise.all(
      keywords.map(async (keyword, index) => {
        const result = await searchKeywordPaged(keyword)
        setNotice(
          `전국 매장 검색 중… ${index + 1}/${keywords.length}`,
        )
        return result
      }),
    )
    const gathered = batches.flat()

    const next = uniqueStores(gathered)
    setSearching(false)
    if (next.length === 0) {
      setNotice('전국 검색 결과가 없어 샘플 매장으로 표시합니다.')
      setMode('fallback')
      searchFallback('')
      return
    }

    setResults(next)
    setSelected(next[0] ?? null)
    setNotice(`전국 매장 ${next.length}곳을 표시합니다.`)
    showKakaoResults(next, true)
  }

  async function search() {
    const keyword = query.trim()
    if (mode === 'fallback') {
      searchFallback(keyword)
      return
    }

    if (!sdkRef.current) {
      setMode('fallback')
      searchFallback(keyword)
      return
    }

    if (!keyword) {
      await searchNationwide()
      return
    }

    setSearching(true)
    setNotice('매장을 검색하는 중입니다…')
    const brandKeyword = NATIONWIDE_BRANDS.some((brand) =>
      keyword.includes(brand),
    )
    const next = await searchKeywordPaged(
      brandKeyword ? keyword : `${keyword} 대형마트`,
    )
    setSearching(false)
    if (next.length === 0) {
      setNotice('검색 결과가 없어 샘플 매장으로 표시합니다.')
      setMode('fallback')
      searchFallback(keyword)
      return
    }

    setResults(next)
    setSelected(next[0] ?? null)
    setNotice(`${next.length}곳의 매장을 표시합니다.`)
    showKakaoResults(next)
  }

  function addSelected() {
    if (!selected) return
    if (stores.some((store) => store.consumerStoreId === selected.consumerStoreId)) {
      setNotice('이미 나의 마트에 등록된 지점입니다.')
      return
    }
    if (stores.length >= 5) {
      setNotice('나의 마트는 최대 5곳까지 등록할 수 있습니다.')
      return
    }
    onAdd(selected)
    setNotice(`${selected.name}을(를) 나의 마트에 추가했습니다.`)
  }

  if (!open) return null

  return (
    <div className="map-modal-backdrop" role="presentation">
      <section className="map-modal" role="dialog" aria-modal="true">
        <div className="map-modal-header">
          <div>
            <span className="eyebrow">나의 마트 설정</span>
            <h2>지도에서 마트 찾기</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="지도 닫기">
            ×
          </button>
        </div>

        <div className="map-search-row">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') search()
            }}
            placeholder="지역명 또는 마트명"
          />
          <button type="button" onClick={() => void search()} disabled={searching}>
            {searching ? '검색 중…' : query.trim() ? '검색' : '전국 매장 보기'}
          </button>
        </div>

        {notice && <p className="map-notice">{notice}</p>}

        {mode === 'loading' ? (
          <div className="map-loading">지도를 불러오는 중…</div>
        ) : mode === 'kakao' ? (
          <div ref={mapContainerRef} className="kakao-map" />
        ) : (
          <div className="fallback-map">
            {results.map((store) => (
              <button
                key={store.id}
                type="button"
                className={selected?.id === store.id ? 'is-selected' : ''}
                style={markerPosition(store)}
                onClick={() => setSelected(store)}
                aria-label={store.name}
              >
                <span>{store.brand.slice(0, 1)}</span>
              </button>
            ))}
            <p>샘플 매장 지도 · 검색어로 지점을 필터링하세요</p>
          </div>
        )}

        <div className="map-result-layout">
          <div className="map-store-list">
            {results.map((store) => (
              <button
                key={store.id}
                type="button"
                className={selected?.id === store.id ? 'is-selected' : ''}
                onClick={() => setSelected(store)}
              >
                <b>{store.name}</b>
                <span>{store.address}</span>
              </button>
            ))}
            {results.length === 0 && (
              <p className="empty-state">검색 결과가 없습니다.</p>
            )}
          </div>

          {selected && (
            <div className="map-store-detail">
              <span>{selected.brand}</span>
              <b>{selected.name}</b>
              <small>{selected.address}</small>
              <button
                type="button"
                disabled={
                  stores.length >= 5 ||
                  stores.some(
                    (store) =>
                      store.consumerStoreId === selected.consumerStoreId,
                  )
                }
                onClick={addSelected}
              >
                나의 마트로 추가
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
