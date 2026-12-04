import type { Booking, NewBooking } from './bookings'

/** public.bookings 테이블의 행 */
export interface BookingRow {
  id: string
  room_id: string
  date: string
  /** Postgres time → "HH:mm:ss" */
  start_time: string
  end_time: string
  title: string
  booker_name: string
  created_at: string
}

export function fromRow(row: BookingRow): Booking {
  return {
    id: row.id,
    roomId: row.room_id,
    date: row.date,
    start: row.start_time.slice(0, 5),
    end: row.end_time.slice(0, 5),
    title: row.title,
    bookerName: row.booker_name,
    createdAt: Date.parse(row.created_at),
  }
}

export function toInsert(input: NewBooking) {
  return {
    room_id: input.roomId,
    date: input.date,
    start_time: input.start,
    end_time: input.end,
    title: input.title.trim(),
    booker_name: input.bookerName.trim(),
  }
}

/** 수정 가능한 컬럼만 (회의실·날짜는 바꿀 수 없음) */
export function toUpdate(input: Pick<NewBooking, 'start' | 'end' | 'title' | 'bookerName'>) {
  return {
    start_time: input.start,
    end_time: input.end,
    title: input.title.trim(),
    booker_name: input.bookerName.trim(),
  }
}

/** Postgres insufficient_privilege — 테이블 권한 없음 */
export const PG_INSUFFICIENT_PRIVILEGE = '42501'

/** Postgres exclusion_violation — 겹치는 예약 */
export const PG_EXCLUSION_VIOLATION = '23P01'
