import type { FreeRoom, FreeRoomsNow } from '../domain/freeRooms'

interface Props {
  data: FreeRoomsNow
  loading: boolean
  onQuickBook: (free: FreeRoom, minutes: 30 | 60) => void
}

/** 사이드바 상단: 지금 비어 있는 방 + [30분]/[1시간] 바로 예약 */
export function NowFree({ data, loading, onQuickBook }: Props) {
  const count = data.status === 'open' ? data.rooms.length : 0

  return (
    <section className="now-free" aria-labelledby="now-free-title">
      <div className="now-head">
        <span className="dot" />
        <span id="now-free-title">지금 빈 방</span>
        {!loading && data.status === 'open' && <span className="count">{count}</span>}
      </div>

      {loading ? (
        <div className="placeholder">불러오는 중…</div>
      ) : data.status === 'closed' ? (
        <div className="placeholder">지금은 운영 시간(09:00~19:00)이 아닙니다.</div>
      ) : count === 0 ? (
        <div className="placeholder">지금 비어 있는 방이 없습니다.</div>
      ) : (
        <>
          <div className="section-sub">{data.slotStart}부터 예약됩니다</div>
          <ul className="free-list">
            {data.rooms.map((f) => (
              <li key={f.room.id} className="free-item">
                <div className="free-row">
                  <span className="free-name">{f.room.name}</span>
                  <span className="free-cap">{f.room.capacity}인</span>
                </div>
                <div className="free-until">
                  ~{f.until}까지 ({f.minutesLeft}분 여유)
                </div>
                <div className="btns">
                  <button
                    type="button"
                    className="btn primary"
                    onClick={() => onQuickBook(f, 30)}
                    aria-label={`${f.room.name} 지금부터 30분 예약`}
                  >
                    30분
                  </button>
                  <button
                    type="button"
                    className="btn"
                    disabled={f.maxBookable < 60}
                    onClick={() => onQuickBook(f, 60)}
                    aria-label={`${f.room.name} 지금부터 1시간 예약`}
                    title={f.maxBookable < 60 ? '다음 예약 전까지 1시간이 안 됩니다' : undefined}
                  >
                    1시간
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
