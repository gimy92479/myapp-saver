interface KakaoPlace {
  id: string
  place_name: string
  address_name?: string
  road_address_name?: string
  x: string
  y: string
}

interface KakaoPlacesPagination {
  hasNextPage: boolean
  nextPage(): void
}

interface KakaoLatLng {
  getLat(): number
  getLng(): number
}

interface KakaoMap {
  setCenter(position: KakaoLatLng): void
  setLevel(level: number): void
}

interface KakaoMarker {
  setMap(map: KakaoMap | null): void
}

interface KakaoMarkerClusterer {
  addMarkers(markers: KakaoMarker[]): void
  clear(): void
}

interface KakaoMapApi {
  Map: new (
    container: HTMLElement,
    options: { center: KakaoLatLng; level: number },
  ) => KakaoMap
  LatLng: new (lat: number, lng: number) => KakaoLatLng
  Marker: new (options: {
    map: KakaoMap
    position: KakaoLatLng
    title?: string
  }) => KakaoMarker
  MarkerClusterer: new (options: {
    map: KakaoMap
    averageCenter?: boolean
    minLevel?: number
  }) => KakaoMarkerClusterer
  event: {
    addListener(
      target: KakaoMarker,
      eventName: string,
      handler: () => void,
    ): void
  }
  load(callback: () => void): void
  services: {
    Places: new () => {
      keywordSearch(
        keyword: string,
        callback: (
          places: KakaoPlace[],
          status: string,
          pagination: KakaoPlacesPagination,
        ) => void,
      ): void
    }
  }
}

interface KakaoSdk {
  maps: KakaoMapApi
}

interface Window {
  kakao?: KakaoSdk
}
