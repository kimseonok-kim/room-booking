import { describe, expect, it } from 'vitest'
import { fromRow, toInsert } from './bookingRow'

describe('booking row mapping', () => {
  it('DB 행 → Booking (time의 초 단위 제거)', () => {
    expect(
      fromRow({
        id: 'a', room_id: 'large', date: '2026-12-04', start_time: '10:00:00', end_time: '11:30:00',
        title: '주간회의', booker_name: '홍길동', created_at: '2026-12-04T01:00:00+00:00',
      }),
    ).toEqual({
      id: 'a', roomId: 'large', date: '2026-12-04', start: '10:00', end: '11:30',
      title: '주간회의', bookerName: '홍길동', createdAt: Date.parse('2026-12-04T01:00:00Z'),
    })
  })

  it('입력 → insert 행 (앞뒤 공백 제거)', () => {
    expect(
      toInsert({ roomId: 'medium', date: '2026-12-05', start: '09:00', end: '09:30', title: ' 1on1 ', bookerName: ' 김 ' }),
    ).toEqual({ room_id: 'medium', date: '2026-12-05', start_time: '09:00', end_time: '09:30', title: '1on1', booker_name: '김' })
  })
})
