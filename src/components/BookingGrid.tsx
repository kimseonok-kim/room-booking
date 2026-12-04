import type { Booking } from '../domain/bookings'
import type { Room } from '../domain/rooms'
import { currentSlotStart, isPastSlot, SLOT_MINUTES, SLOTS, timeToMinutes, toDateKey } from '../domain/slots'

interface Props {
  rooms: Room[]
  dateKey: string
  /** 선택된 날짜의 예약만 */
  bookings: Booking[]
  now: Date
  onSelectSlot: (room: Room, start: string) => void
  onSelectBooking: (booking: Booking) => void
}

export function BookingGrid({ rooms, dateKey, bookings, now, onSelectSlot, onSelectBooking }: Props) {
  // "roomId|HH:mm" → 그 칸에서 시작하는 예약 / 예약에 덮인 칸
  const startsAt = new Map<string, Booking>()
  const covered = new Set<string>()
  for (const b of bookings) {
    startsAt.set(`${b.roomId}|${b.start}`, b)
    for (let m = timeToMinutes(b.start) + SLOT_MINUTES; m < timeToMinutes(b.end); m += SLOT_MINUTES) {
      covered.add(`${b.roomId}|${SLOTS.find((s) => timeToMinutes(s) === m)}`)
    }
  }
  const nowSlot = dateKey === toDateKey(now) ? currentSlotStart(now) : null

  return (
    <div className="grid-wrap">
      <table className="grid">
        <thead>
          <tr>
            <th className="time" />
            {rooms.map((room) => (
              <th key={room.id}>
                {room.name}
                <small>
                  {room.capacity}인{room.equipment.length > 0 && ` · ${room.equipment.join('·')}`}
                </small>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SLOTS.map((slot) => {
            const isHour = slot.endsWith(':00')
            const past = isPastSlot(dateKey, slot, now)
            return (
              <tr key={slot} className={slot === nowSlot ? 'now-row' : undefined}>
                <td className="time">{isHour ? slot : ''}</td>
                {rooms.map((room) => {
                  const key = `${room.id}|${slot}`
                  if (covered.has(key)) return null
                  const booking = startsAt.get(key)
                  if (booking) {
                    const span = (timeToMinutes(booking.end) - timeToMinutes(booking.start)) / SLOT_MINUTES
                    return (
                      <td key={room.id} className={`booked${past ? ' is-past' : ''}`} rowSpan={span}>
                        <button
                          type="button"
                          className="block"
                          aria-label={`${booking.title}, ${booking.bookerName}, ${booking.start}부터 ${booking.end}까지, 상세 보기`}
                          onClick={() => onSelectBooking(booking)}
                        >
                          <b>{booking.title}</b>
                          <span>{booking.bookerName} · {booking.start}–{booking.end}</span>
                        </button>
                      </td>
                    )
                  }
                  return (
                    <td key={room.id} className={`cell${isHour ? ' hour' : ''}${past ? ' past' : ''}`}>
                      <button
                        type="button"
                        className="cell-btn"
                        disabled={past}
                        aria-label={`${room.name} ${slot} ${past ? '지난 슬롯' : '빈 슬롯, 예약하기'}`}
                        onClick={() => onSelectSlot(room, slot)}
                      />
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
