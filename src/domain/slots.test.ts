import { describe, expect, it } from 'vitest'
import { addDays, buildSlots, currentSlotStart, formatDateLabel, isPastSlot, minutesToTime, SLOTS, timeToMinutes, toDateKey } from './slots'

describe('slots', () => {
  it('09:00~18:30, 30분 단위 20칸', () => {
    expect(SLOTS).toHaveLength(20)
    expect(SLOTS[0]).toBe('09:00')
    expect(SLOTS.at(-1)).toBe('18:30')
  })

  it('간격을 바꿔 생성할 수 있다', () => {
    expect(buildSlots(9, 10, 15)).toEqual(['09:00', '09:15', '09:30', '09:45'])
  })

  it('시간 ↔ 분 변환', () => {
    expect(timeToMinutes('13:30')).toBe(810)
    expect(minutesToTime(810)).toBe('13:30')
  })
})

describe('dates', () => {
  it('로컬 날짜 키와 날짜 이동 (월/연 경계 포함)', () => {
    expect(toDateKey(new Date(2026, 11, 4))).toBe('2026-12-04')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('요일 포함 라벨', () => {
    expect(formatDateLabel('2026-12-04')).toBe('2026.12.04 (금)')
  })
})

describe('past slots', () => {
  const now = new Date(2026, 11, 4, 13, 47)

  it('현재 슬롯은 30분 단위 내림', () => {
    expect(currentSlotStart(now)).toBe('13:30')
    expect(currentSlotStart(new Date(2026, 11, 4, 9, 0))).toBe('09:00')
  })

  it('오늘: 현재 슬롯 이전만 지남, 진행 중 슬롯은 열림', () => {
    expect(isPastSlot('2026-12-04', '13:00', now)).toBe(true)
    expect(isPastSlot('2026-12-04', '13:30', now)).toBe(false)
    expect(isPastSlot('2026-12-04', '14:00', now)).toBe(false)
  })

  it('과거 날짜는 전부 지남, 미래 날짜는 전부 열림', () => {
    expect(isPastSlot('2026-12-03', '18:30', now)).toBe(true)
    expect(isPastSlot('2026-12-05', '09:00', now)).toBe(false)
  })
})
