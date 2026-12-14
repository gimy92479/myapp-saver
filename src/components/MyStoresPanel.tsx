import type { MyStore } from '../types'
import { StoreMapModal } from './StoreMapModal'

interface MyStoresPanelProps {
  stores: MyStore[]
  mapOpen: boolean
  onOpenMap: () => void
  onCloseMap: () => void
  onAdd: (store: MyStore) => void
  onRemove: (id: string) => void
}

export function MyStoresPanel({
  stores,
  mapOpen,
  onOpenMap,
  onCloseMap,
  onAdd,
  onRemove,
}: MyStoresPanelProps) {
  return (
    <>
      <section className="section-block my-stores-panel">
        <div className="section-heading">
          <div>
            <span className="eyebrow">나의 마트</span>
            <h2>자주 가는 마트 관리</h2>
          </div>
          <span className="section-caption">{stores.length}/5곳 등록</span>
        </div>

        {stores.length === 0 ? (
          <div className="store-empty-state">
            <strong>아직 나의 마트가 없습니다</strong>
            <span>지도에서 자주 가는 마트를 최대 5곳까지 등록해 보세요.</span>
            <button type="button" onClick={onOpenMap}>
              지도에서 나의 마트 설정하기
            </button>
          </div>
        ) : (
          <div className="my-store-list">
            {stores.map((store) => (
              <article key={store.id}>
                <div>
                  <span>{store.brand}</span>
                  <b>{store.name}</b>
                  <small>{store.address}</small>
                </div>
                <button
                  type="button"
                  onClick={() => onRemove(store.id)}
                  aria-label={`${store.name} 삭제`}
                >
                  삭제
                </button>
              </article>
            ))}
          </div>
        )}

        {stores.length > 0 && (
          <button
            type="button"
            className="open-map-button"
            disabled={stores.length >= 5}
            onClick={onOpenMap}
          >
            지도에서 마트 찾기
          </button>
        )}
      </section>

      <StoreMapModal
        open={mapOpen}
        stores={stores}
        onClose={onCloseMap}
        onAdd={onAdd}
      />
    </>
  )
}
