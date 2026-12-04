import { useCallback, useEffect, useRef, useState } from 'react'
import { fromRow, PG_EXCLUSION_VIOLATION, PG_INSUFFICIENT_PRIVILEGE, toInsert, toUpdate, type BookingRow } from '../domain/bookingRow'
import { validateBooking, type Booking, type NewBooking, type ValidationError } from '../domain/bookings'
import { supabase } from '../lib/supabase'

/** DB 오류 코드 → 화면 오류 */
function toError(code: string | undefined): ValidationError {
  if (code === PG_EXCLUSION_VIOLATION) return 'OVERLAP'
  if (code === PG_INSUFFICIENT_PRIVILEGE) return 'NO_PERMISSION'
  return 'SAVE_FAILED'
}

/**
 * 선택한 날짜의 예약을 Supabase에서 불러오고, 실시간으로 다른 사람의 변경을 반영한다.
 */
export function useBookings(dateKey: string) {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const dateRef = useRef(dateKey)
  dateRef.current = dateKey

  const upsertLocal = useCallback((b: Booking) => {
    if (b.date !== dateRef.current) return
    setBookings((prev) => (prev.some((x) => x.id === b.id) ? prev : [...prev, b]))
  }, [])

  const replaceLocal = useCallback((b: Booking) => {
    setBookings((prev) => prev.map((x) => (x.id === b.id ? b : x)))
  }, [])

  const removeLocal = useCallback((id: string) => {
    setBookings((prev) => prev.filter((b) => b.id !== id))
  }, [])

  // 날짜가 바뀌면 다시 불러오기
  useEffect(() => {
    if (!supabase) return
    let cancelled = false
    setLoading(true)
    setLoadError(null)
    supabase
      .from('bookings')
      .select('*')
      .eq('date', dateKey)
      .order('start_time')
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) {
          setLoadError(error.message)
          setBookings([])
        } else {
          setBookings((data as BookingRow[]).map(fromRow))
        }
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [dateKey])

  // 실시간 구독 (DELETE 이벤트는 필터를 걸 수 없어 전체 구독 후 날짜로 거른다)
  useEffect(() => {
    const client = supabase
    if (!client) return
    const channel = client
      // 같은 날짜를 여러 곳에서 구독하거나(StrictMode 재실행 포함) 해도 충돌하지 않게 구독마다 고유 이름
      .channel(`bookings-${dateKey}-${crypto.randomUUID()}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'bookings' }, (payload) =>
        upsertLocal(fromRow(payload.new as BookingRow)),
      )
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'bookings' }, (payload) =>
        replaceLocal(fromRow(payload.new as BookingRow)),
      )
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'bookings' }, (payload) => {
        const id = (payload.old as Partial<BookingRow>).id
        if (id) removeLocal(id)
      })
      .subscribe()
    return () => {
      client.removeChannel(channel)
    }
  }, [dateKey, upsertLocal, replaceLocal, removeLocal])

  /** 성공하면 null, 실패하면 오류 코드 */
  const addBooking = useCallback(
    async (input: NewBooking): Promise<ValidationError | null> => {
      const invalid = validateBooking(input, bookings)
      if (invalid) return invalid
      if (!supabase) return 'SAVE_FAILED'
      const { data, error } = await supabase.from('bookings').insert(toInsert(input)).select().single()
      if (error) return toError(error.code)
      upsertLocal(fromRow(data as BookingRow))
      return null
    },
    [bookings, upsertLocal],
  )

  /** 회의실·날짜는 그대로, 시간·제목·예약자만 수정. 성공하면 null */
  const updateBooking = useCallback(
    async (id: string, input: NewBooking): Promise<ValidationError | null> => {
      const original = bookings.find((b) => b.id === id)
      if (!original) return 'SAVE_FAILED'
      const invalid = validateBooking(input, bookings, new Date(), {
        excludeId: id,
        originalStart: original.start,
      })
      if (invalid) return invalid
      if (!supabase) return 'SAVE_FAILED'
      const { data, error } = await supabase
        .from('bookings')
        .update(toUpdate(input))
        .eq('id', id)
        .select()
        .single()
      if (error) return toError(error.code)
      replaceLocal(fromRow(data as BookingRow))
      return null
    },
    [bookings, replaceLocal],
  )

  /** 성공하면 true */
  const removeBooking = useCallback(
    async (id: string): Promise<boolean> => {
      if (!supabase) return false
      const { error } = await supabase.from('bookings').delete().eq('id', id)
      if (error) return false
      removeLocal(id)
      return true
    },
    [removeLocal],
  )

  return { bookings, loading, loadError, addBooking, updateBooking, removeBooking }
}
