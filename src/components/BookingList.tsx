import type { Booking } from '../domain/bookings'
import type { Room } from '../domain/rooms'
import { formatDateLabel, timeToMinutes, toDateKey } from '../domain/slots'

interface Props {
  dateKey: string
  bookings: Booking[]
  rooms: Room[]
  now: Date
  loading: boolean
  onSelect: (booking: Booking) => void
}

/** 선택한 날짜의 예약 목록 (시간순). 클릭하면 상세 모달 */
export function BookingList({ dateKey, bookings, rooms, now, loading, onSelect }: Props) {
  const sorted = [...bookings].sort(
    (a, b) => timeToMinutes(a.start) - timeToMinutes(b.start) || a.roomId.localeCompare(b.roomId),
  )
  const today = toDateKey(now)
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const isEnded = (b: Booking) =>
    b.date < today || (b.date === today && timeToMinutes(b.end) <= nowMin)
  const isOngoing = (b: Booking) =>
    b.date === today && timeToMinutes(b.start) <= nowMin && nowMin < timeToMinutes(b.end)
  const roomName = (id: string) => rooms.find((r) => r.id === id)?.name ?? id

  return (
    <section className="booking-list" aria-labelledby="booking-list-title">
      <div className="section-head">
        <span id="booking-list-title">예약 목록</span>
        {!loading && <span className="count">{sorted.length}</span>}
      </div>
      <div className="section-sub">{formatDateLabel(dateKey)}</div>

      {loading ? (
        <div className="placeholder">불러오는 중…</div>
      ) : sorted.length === 0 ? (
        <div className="placeholder">이 날은 예약이 없습니다.<br />그리드에서 빈 칸을 눌러 예약하세요.</div>
      ) : (
        <ul>
          {sorted.map((b) => (
            <li key={b.id}>
              <button
                type="button"
                className={`list-item${isEnded(b) ? ' ended' : ''}${isOngoing(b) ? ' ongoing' : ''}`}
                onClick={() => onSelect(b)}
                aria-label={`${b.start}부터 ${b.end}까지 ${roomName(b.roomId)}, ${b.title}, ${b.bookerName}, 상세 보기`}
              >
                <span className="li-time">
                  {b.start}–{b.end}
                  {isOngoing(b) && <em className="badge">진행 중</em>}
                </span>
                <span className="li-title">{b.title}</span>
                <span className="li-meta">{roomName(b.roomId)} · {b.bookerName}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
