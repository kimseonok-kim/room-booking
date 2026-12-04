import { describe, expect, it } from 'vitest'
import { availableEndTimes, availableStartTimes, isBookingEnded, isOverlapping, validateBooking, type Booking } from './bookings'

const b = (start: string, end: string, roomId = 'r1', date = '2026-12-04'): Booking => ({
  id: `${roomId}-${start}`, roomId, date, start, end, title: '회의', bookerName: '홍길동', createdAt: 0,
})

const existing = [b('10:00', '11:00'), b('14:00', '15:00')]

describe('isOverlapping', () => {
  it('구간이 겹치면 true', () => {
    expect(isOverlapping(b('10:30', '11:30'), existing)).toBe(true)
    expect(isOverlapping(b('09:30', '10:30'), existing)).toBe(true)
    expect(isOverlapping(b('09:00', '12:00'), existing)).toBe(true)
  })

  it('경계가 맞닿기만 하면 false', () => {
    expect(isOverlapping(b('09:00', '10:00'), existing)).toBe(false)
    expect(isOverlapping(b('11:00', '14:00'), existing)).toBe(false)
  })

  it('다른 방·다른 날짜는 무관', () => {
    expect(isOverlapping(b('10:00', '11:00', 'r2'), existing)).toBe(false)
    expect(isOverlapping(b('10:00', '11:00', 'r1', '2026-12-05'), existing)).toBe(false)
  })
})

describe('availableEndTimes', () => {
  it('다음 예약 시작 전까지만 고를 수 있다', () => {
    expect(availableEndTimes('r1', '2026-12-04', '11:00', existing)).toEqual([
      '11:30', '12:00', '12:30', '13:00', '13:30', '14:00',
    ])
  })

  it('뒤에 예약이 없으면 19:00까지', () => {
    expect(availableEndTimes('r1', '2026-12-04', '18:00', existing)).toEqual(['18:30', '19:00'])
  })
})

describe('validateBooking', () => {
  const input = { roomId: 'r1', date: '2026-12-04', start: '12:00', end: '13:00', title: '주간회의', bookerName: '홍길동' }

  const now = new Date(2026, 11, 4, 9, 10)

  it('정상 입력은 null', () => {
    expect(validateBooking(input, existing, now)).toBeNull()
  })

  it('지난 시간은 거부', () => {
    expect(validateBooking(input, existing, new Date(2026, 11, 4, 12, 40))).toBe('PAST')
    expect(validateBooking({ ...input, date: '2026-12-03' }, existing, now)).toBe('PAST')
  })

  it('공백 제목·이름, 겹침을 거부', () => {
    expect(validateBooking({ ...input, title: '   ' }, existing, now)).toBe('EMPTY_TITLE')
    expect(validateBooking({ ...input, bookerName: '' }, existing, now)).toBe('EMPTY_NAME')
    expect(validateBooking({ ...input, start: '10:30' }, existing, now)).toBe('OVERLAP')
  })
})

describe('수정 (edit)', () => {
  const now = new Date(2026, 11, 4, 10, 15)
  const self = existing[0] // r1 10:00–11:00 (진행 중)

  it('자기 자신과는 겹침으로 보지 않는다', () => {
    expect(isOverlapping({ ...self, end: '11:30' }, existing, self.id)).toBe(false)
    expect(isOverlapping({ ...self, end: '14:30' }, existing, self.id)).toBe(true)
  })

  it('종료 시간은 자기 자신을 빼고 다음 예약 전까지', () => {
    expect(availableEndTimes('r1', '2026-12-04', '10:00', existing, self.id).at(-1)).toBe('14:00')
  })

  it('시작 시간 후보: 지난 칸·다른 예약 칸 제외, 원래 시작은 유지', () => {
    const starts = availableStartTimes('r1', '2026-12-04', existing, now, self.id, '10:00')
    expect(starts[0]).toBe('10:00')
    expect(starts).not.toContain('09:30')
    expect(starts).not.toContain('14:00')
    expect(starts).toContain('15:00')
  })

  it('진행 중 예약은 시작을 그대로 두면 지난 시간이어도 수정 가능', () => {
    const input = { roomId: 'r1', date: '2026-12-04', start: '10:00', end: '11:30', title: '연장', bookerName: '홍길동' }
    const later = new Date(2026, 11, 4, 10, 45)
    expect(validateBooking(input, existing, later, { excludeId: self.id, originalStart: '10:00' })).toBeNull()
    expect(validateBooking({ ...input, start: '09:30' }, existing, later, { excludeId: self.id, originalStart: '10:00' })).toBe('PAST')
  })

  it('끝난 예약 판정', () => {
    expect(isBookingEnded({ date: '2026-12-04', end: '10:00' }, now)).toBe(true)
    expect(isBookingEnded({ date: '2026-12-04', end: '11:00' }, now)).toBe(false)
    expect(isBookingEnded({ date: '2026-12-03', end: '18:00' }, now)).toBe(true)
    expect(isBookingEnded({ date: '2026-12-05', end: '09:30' }, now)).toBe(false)
  })
})
