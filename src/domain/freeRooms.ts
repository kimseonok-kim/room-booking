import type { Booking } from './bookings'
import type { Room } from './rooms'
import { CLOSE_HOUR, currentSlotStart, minutesToTime, OPEN_HOUR, timeToMinutes, toDateKey } from './slots'

export interface FreeRoom {
  room: Room
  /** 지금 예약하면 시작되는 시각 (현재 30분 칸의 시작) */
  slotStart: string
  /** 다음 예약 시작 또는 운영 종료 "HH:mm" */
  until: string
  /** 실제 현재 시각부터 until까지 남은 분 */
  minutesLeft: number
  /** 지금 칸부터 예약할 수 있는 최대 길이(분) */
  maxBookable: number
}

export type FreeRoomsNow =
  | { status: 'closed' }
  | { status: 'open'; slotStart: string; rooms: FreeRoom[] }

/** 오늘 예약 목록으로 "지금 비어 있는 방"을 계산한다 */
export function getFreeRoomsNow(rooms: Room[], bookings: Booking[], now: Date): FreeRoomsNow {
  const nowMin = now.getHours() * 60 + now.getMinutes()
  if (nowMin < OPEN_HOUR * 60 || nowMin >= CLOSE_HOUR * 60) return { status: 'closed' }

  const today = toDateKey(now)
  const slotStart = currentSlotStart(now)
  const slotMin = timeToMinutes(slotStart)
  const todays = bookings.filter((b) => b.date === today)

  const free: FreeRoom[] = []
  for (const room of rooms) {
    const mine = todays.filter((b) => b.roomId === room.id)
    const busy = mine.some((b) => timeToMinutes(b.start) <= slotMin && slotMin < timeToMinutes(b.end))
    if (busy) continue
    const untilMin = mine
      .map((b) => timeToMinutes(b.start))
      .filter((m) => m > slotMin)
      .reduce((min, m) => Math.min(min, m), CLOSE_HOUR * 60)
    free.push({
      room,
      slotStart,
      until: minutesToTime(untilMin),
      minutesLeft: untilMin - nowMin,
      maxBookable: untilMin - slotMin,
    })
  }
  // 오래 쓸 수 있는 방 먼저
  free.sort((a, b) => b.maxBookable - a.maxBookable)
  return { status: 'open', slotStart, rooms: free }
}
