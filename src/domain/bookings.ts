import { CLOSE_HOUR, isPastSlot, minutesToTime, SLOT_MINUTES, timeToMinutes } from './slots'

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

/** 같은 방·같은 날짜에서 [start, end) 구간이 겹치는 예약이 있는가 */
export function isOverlapping(
  candidate: Pick<Booking, 'roomId' | 'date' | 'start' | 'end'>,
  bookings: Booking[],
): boolean {
  const s = timeToMinutes(candidate.start)
  const e = timeToMinutes(candidate.end)
  return bookings.some(
    (b) =>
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
): string[] {
  const s = timeToMinutes(start)
  const nextStart = bookings
    .filter((b) => b.roomId === roomId && b.date === date && timeToMinutes(b.start) > s)
    .map((b) => timeToMinutes(b.start))
    .reduce((min, m) => Math.min(min, m), CLOSE_HOUR * 60)

  const ends: string[] = []
  for (let m = s + SLOT_MINUTES; m <= nextStart; m += SLOT_MINUTES) ends.push(minutesToTime(m))
  return ends
}

export type ValidationError = 'EMPTY_TITLE' | 'EMPTY_NAME' | 'INVALID_RANGE' | 'PAST' | 'OVERLAP' | 'SAVE_FAILED'

export function validateBooking(
  input: NewBooking,
  bookings: Booking[],
  now: Date = new Date(),
): ValidationError | null {
  if (!input.title.trim()) return 'EMPTY_TITLE'
  if (!input.bookerName.trim()) return 'EMPTY_NAME'
  if (timeToMinutes(input.end) <= timeToMinutes(input.start)) return 'INVALID_RANGE'
  if (isPastSlot(input.date, input.start, now)) return 'PAST'
  if (isOverlapping(input, bookings)) return 'OVERLAP'
  return null
}

export const ERROR_MESSAGES: Record<ValidationError, string> = {
  EMPTY_TITLE: '회의 제목을 입력해주세요.',
  EMPTY_NAME: '예약자 이름을 입력해주세요.',
  INVALID_RANGE: '종료 시간이 시작 시간보다 늦어야 합니다.',
  PAST: '이미 지난 시간은 예약할 수 없습니다.',
  OVERLAP: '이미 예약된 시간과 겹칩니다. (방금 다른 사람이 예약했을 수 있어요)',
  SAVE_FAILED: '저장하지 못했습니다. 네트워크 연결을 확인하고 다시 시도해주세요.',
}
