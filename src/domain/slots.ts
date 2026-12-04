export const OPEN_HOUR = 9
export const CLOSE_HOUR = 19
export const SLOT_MINUTES = 30

/** "HH:mm" 슬롯 시작 시각 목록 (09:00 ~ 18:30) */
export function buildSlots(
  open = OPEN_HOUR,
  close = CLOSE_HOUR,
  step = SLOT_MINUTES,
): string[] {
  const slots: string[] = []
  for (let m = open * 60; m < close * 60; m += step) slots.push(minutesToTime(m))
  return slots
}

export const SLOTS = buildSlots()

export function minutesToTime(total: number): string {
  const h = Math.floor(total / 60)
  const m = total % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

/** 로컬 시간 기준 "YYYY-MM-DD" */
export function toDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDays(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  return toDateKey(new Date(y, m - 1, d + days))
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

/** "2026.12.04 (금)" */
export function formatDateLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  const wd = WEEKDAYS[new Date(y, m - 1, d).getDay()]
  return `${dateKey.replaceAll('-', '.')} (${wd})`
}
