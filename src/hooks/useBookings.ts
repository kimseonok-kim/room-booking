import { useCallback, useEffect, useRef, useState } from 'react'
import { fromRow, PG_EXCLUSION_VIOLATION, toInsert, type BookingRow } from '../domain/bookingRow'
import { validateBooking, type Booking, type NewBooking, type ValidationError } from '../domain/bookings'
import { supabase } from '../lib/supabase'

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
      .channel('bookings-changes')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'bookings' }, (payload) =>
        upsertLocal(fromRow(payload.new as BookingRow)),
      )
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'bookings' }, (payload) => {
        const id = (payload.old as Partial<BookingRow>).id
        if (id) removeLocal(id)
      })
      .subscribe()
    return () => {
      client.removeChannel(channel)
    }
  }, [upsertLocal, removeLocal])

  /** 성공하면 null, 실패하면 오류 코드 */
  const addBooking = useCallback(
    async (input: NewBooking): Promise<ValidationError | null> => {
      const invalid = validateBooking(input, bookings)
      if (invalid) return invalid
      if (!supabase) return 'SAVE_FAILED'
      const { data, error } = await supabase.from('bookings').insert(toInsert(input)).select().single()
      if (error) return error.code === PG_EXCLUSION_VIOLATION ? 'OVERLAP' : 'SAVE_FAILED'
      upsertLocal(fromRow(data as BookingRow))
      return null
    },
    [bookings, upsertLocal],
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

  return { bookings, loading, loadError, addBooking, removeBooking }
}
