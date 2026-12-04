import { describe, expect, it } from 'vitest'
import { availableEndTimes, isOverlapping, validateBooking, type Booking } from './bookings'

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
