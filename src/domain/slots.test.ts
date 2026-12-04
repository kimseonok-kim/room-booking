import { describe, expect, it } from 'vitest'
import { addDays, buildSlots, formatDateLabel, minutesToTime, SLOTS, timeToMinutes, toDateKey } from './slots'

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
