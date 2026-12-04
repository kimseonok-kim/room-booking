import { CLOSE_HOUR, isPastSlot, minutesToTime, SLOT_MINUTES, SLOTS, timeToMinutes, toDateKey } from './slots'

export interface Booking {
  id: string
  roomId: string
  /** "YYYY-MM-DD" */
  date: string
  /** "HH:mm" (포함) */
  start: string
  /** "HH:mm" (제외) */
  end: string
  title: string
  bookerName: string
  createdAt: number
}

export type NewBooking = Omit<Booking, 'id' | 'createdAt'>

/** 같은 방·같은 날짜에서 [start, end) 구간이 겹치는 예약이 있는가 (excludeId: 수정 중인 자기 자신 제외) */
export function isOverlapping(
  candidate: Pick<Booking, 'roomId' | 'date' | 'start' | 'end'>,
  bookings: Booking[],
  excludeId?: string,
): boolean {
  const s = timeToMinutes(candidate.start)
  const e = timeToMinutes(candidate.end)
  return bookings.some(
    (b) =>
      b.id !== excludeId &&
      b.roomId === candidate.roomId &&
      b.date === candidate.date &&
      timeToMinutes(b.start) < e &&
      s < timeToMinutes(b.end),
  )
}

/** start에서 시작할 때 고를 수 있는 종료 시각 목록 (다음 예약 또는 운영 종료까지) */
export function availableEndTimes(
  roomId: string,
  date: string,
  start: string,
  bookings: Booking[],
  excludeId?: string,
): string[] {
  const s = timeToMinutes(start)
  const nextStart = bookings
    .filter((b) => b.id !== excludeId && b.roomId === roomId && b.date === date && timeToMinutes(b.start) > s)
    .map((b) => timeToMinutes(b.start))
    .reduce((min, m) => Math.min(min, m), CLOSE_HOUR * 60)

  const ends: string[] = []
  for (let m = s + SLOT_MINUTES; m <= nextStart; m += SLOT_MINUTES) ends.push(minutesToTime(m))
  return ends
}

/**
 * 수정할 때 고를 수 있는 시작 시각: 다른 예약에 덮이지 않고 지나지 않은 칸.
 * keep(원래 시작 시각)은 이미 지났어도 유지할 수 있다 (진행 중인 예약).
 */
export function availableStartTimes(
  roomId: string,
  date: string,
  bookings: Booking[],
  now: Date,
  excludeId?: string,
  keep?: string,
): string[] {
  const others = bookings.filter((b) => b.id !== excludeId && b.roomId === roomId && b.date === date)
  return SLOTS.filter((slot) => {
    if (slot !== keep && isPastSlot(date, slot, now)) return false
    const m = timeToMinutes(slot)
    return !others.some((b) => timeToMinutes(b.start) <= m && m < timeToMinutes(b.end))
  })
}

/** 이미 끝난 예약인가 (끝난 예약은 수정 불가) */
export function isBookingEnded(b: Pick<Booking, 'date' | 'end'>, now: Date): boolean {
  const today = toDateKey(now)
  if (b.date !== today) return b.date < today
  return timeToMinutes(b.end) <= now.getHours() * 60 + now.getMinutes()
}

export type ValidationError = 'EMPTY_TITLE' | 'EMPTY_NAME' | 'INVALID_RANGE' | 'PAST' | 'OVERLAP' | 'NO_PERMISSION' | 'SAVE_FAILED'

export interface EditContext {
  /** 수정 중인 예약 id (겹침 검사에서 제외) */
  excludeId: string
  /** 원래 시작 시각 — 바꾸지 않았다면 이미 지났어도 허용 (진행 중인 예약의 종료 시간 연장 등) */
  originalStart: string
}

export function validateBooking(
  input: NewBooking,
  bookings: Booking[],
  now: Date = new Date(),
  edit?: EditContext,
): ValidationError | null {
  if (!input.title.trim()) return 'EMPTY_TITLE'
  if (!input.bookerName.trim()) return 'EMPTY_NAME'
  if (timeToMinutes(input.end) <= timeToMinutes(input.start)) return 'INVALID_RANGE'
  if (input.start !== edit?.originalStart && isPastSlot(input.date, input.start, now)) return 'PAST'
  if (isOverlapping(input, bookings, edit?.excludeId)) return 'OVERLAP'
  return null
}

export const ERROR_MESSAGES: Record<ValidationError, string> = {
  EMPTY_TITLE: '회의 제목을 입력해주세요.',
  EMPTY_NAME: '예약자 이름을 입력해주세요.',
  INVALID_RANGE: '종료 시간이 시작 시간보다 늦어야 합니다.',
  PAST: '이미 지난 시간은 예약할 수 없습니다.',
  OVERLAP: '이미 예약된 시간과 겹칩니다. (방금 다른 사람이 예약했을 수 있어요)',
  NO_PERMISSION: 'DB 권한이 없어 저장하지 못했습니다. 관리자에게 Supabase 권한 설정을 요청하세요. (README 문제 해결 참고)',
  SAVE_FAILED: '저장하지 못했습니다. 네트워크 연결을 확인하고 다시 시도해주세요.',
}
