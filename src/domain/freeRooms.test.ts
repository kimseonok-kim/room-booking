import { describe, expect, it } from 'vitest'
import type { Booking } from './bookings'
import { getFreeRoomsNow } from './freeRooms'
import type { Room } from './rooms'

const rooms: Room[] = [
  { id: 'a', name: 'A', capacity: 4, equipment: [] },
  { id: 'b', name: 'B', capacity: 8, equipment: [] },
  { id: 'c', name: 'C', capacity: 12, equipment: [] },
]
const bk = (roomId: string, start: string, end: string, date = '2026-12-04'): Booking => ({
  id: `${roomId}${start}`, roomId, date, start, end, title: 't', bookerName: 'n', createdAt: 0,
})
const bookings = [bk('a', '13:00', '14:00'), bk('b', '14:30', '15:30'), bk('c', '13:30', '13:45'), bk('c', '13:00', '13:30', '2026-12-05')]

describe('getFreeRoomsNow', () => {
  it('지금 칸이 빈 방만, 다음 예약까지 남은 시간과 함께', () => {
    const r = getFreeRoomsNow(rooms, bookings, new Date(2026, 11, 4, 13, 47))
    expect(r.status).toBe('open')
    if (r.status !== 'open') return
    expect(r.slotStart).toBe('13:30')
    expect(r.rooms.map((f) => f.room.id)).toEqual(['b'])
    expect(r.rooms[0]).toMatchObject({ until: '14:30', minutesLeft: 43, maxBookable: 60 })
  })

  it('뒤에 예약이 없으면 19:00까지, 오래 쓸 수 있는 방이 먼저', () => {
    const r = getFreeRoomsNow(rooms, bookings, new Date(2026, 11, 4, 10, 5))
    if (r.status !== 'open') throw new Error('open expected')
    expect(r.rooms.map((f) => f.room.id)).toEqual(['b', 'c', 'a'])
    expect(r.rooms[0]).toMatchObject({ until: '14:30', maxBookable: 270 })
  })

  it('운영 시간 밖이면 closed', () => {
    expect(getFreeRoomsNow(rooms, bookings, new Date(2026, 11, 4, 8, 59)).status).toBe('closed')
    expect(getFreeRoomsNow(rooms, bookings, new Date(2026, 11, 4, 19, 0)).status).toBe('closed')
  })
})
