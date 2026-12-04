import { useCallback, useState } from 'react'
import { BookingGrid } from './components/BookingGrid'
import { BookingList } from './components/BookingList'
import { BookingModal } from './components/BookingModal'
import { DateNav } from './components/DateNav'
import { NowFree } from './components/NowFree'
import { Sidebar } from './components/Sidebar'
import { Toast } from './components/Toast'
import type { Booking, NewBooking } from './domain/bookings'
import { getFreeRoomsNow, type FreeRoom } from './domain/freeRooms'
import { ROOMS, type Room } from './domain/rooms'
import { addDays, minutesToTime, timeToMinutes, toDateKey } from './domain/slots'
import { useBookings } from './hooks/useBookings'
import { useNow } from './hooks/useNow'
import { useToast } from './hooks/useToast'
import { supabase } from './lib/supabase'

export default function App() {
  if (!supabase) return <SetupNotice />
  return <BookingApp />
}

function SetupNotice() {
  return (
    <div className="setup">
      <h2>Supabase 설정이 필요합니다</h2>
      <p>
        프로젝트 루트에 <code>.env.local</code> 파일을 만들고 아래 값을 채운 뒤 개발 서버를 다시 시작하세요.
      </p>
      <pre>{`VITE_SUPABASE_URL=https://xxxx.supabase.co\nVITE_SUPABASE_ANON_KEY=...`}</pre>
      <p>테이블은 <code>supabase/schema.sql</code>을 Supabase SQL Editor에서 실행해 만듭니다.</p>
    </div>
  )
}

function BookingApp() {
  const now = useNow()
  const [dateKey, setDateKey] = useState(() => toDateKey(new Date()))
  const todayKey = toDateKey(now)
  const { bookings, loading, loadError, addBooking, updateBooking, removeBooking } = useBookings(dateKey)
  // "지금 빈 방"은 다른 날짜를 보고 있어도 항상 오늘 기준
  const today = useBookings(todayKey)
  const freeNow = getFreeRoomsNow(ROOMS, today.bookings, now)
  const [draft, setDraft] = useState<{ room: Room; date: string; start: string; end?: string } | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const toast = useToast()
  const roomName = (id: string) => ROOMS.find((r) => r.id === id)?.name ?? ''

  const selected = bookings.find((b) => b.id === selectedId)
  const closeDraft = useCallback(() => setDraft(null), [])
  const closeDetail = useCallback(() => setSelectedId(null), [])

  const handleSubmit = async (input: NewBooking) => {
    // 오늘 즉시 예약은 오늘 예약 목록 기준으로 검사·저장
    const add = input.date === dateKey ? addBooking : today.addBooking
    const error = await add(input)
    if (!error) {
      setDraft(null)
      toast.show(`${roomName(input.roomId)} ${input.start}–${input.end} 예약됨`)
    }
    return error
  }

  const handleQuickBook = (free: FreeRoom, minutes: 30 | 60) => {
    const end = minutesToTime(timeToMinutes(free.slotStart) + minutes)
    setDraft({ room: free.room, date: todayKey, start: free.slotStart, end })
  }

  const handleUpdate = async (id: string, input: NewBooking) => {
    const error = await updateBooking(id, input)
    if (!error) {
      setSelectedId(null)
      toast.show(`예약을 수정했습니다 (${input.start}–${input.end})`)
    }
    return error
  }

  const handleCancelBooking = async (id: string) => {
    const done = await removeBooking(id)
    if (done) {
      setSelectedId(null)
      toast.show('예약을 취소했습니다')
    }
    return done
  }

  return (
    <div className="app">
      <Sidebar>
        <NowFree data={freeNow} loading={today.loading} onQuickBook={handleQuickBook} />
        <BookingList
          dateKey={dateKey}
          bookings={bookings}
          rooms={ROOMS}
          now={now}
          loading={loading}
          onSelect={(b) => setSelectedId(b.id)}
        />
      </Sidebar>
      <main className="main">
        <DateNav
          dateKey={dateKey}
          isToday={dateKey === toDateKey(now)}
          onPrev={() => setDateKey((d) => addDays(d, -1))}
          onNext={() => setDateKey((d) => addDays(d, 1))}
          onToday={() => setDateKey(toDateKey(new Date()))}
        />
        {loadError && (
          <div className="banner error-banner" role="alert">
            예약을 불러오지 못했습니다: {loadError}
          </div>
        )}
        <div className={`grid-area${loading ? ' grid-loading' : ''}`} aria-busy={loading}>
          <BookingGrid
            rooms={ROOMS}
            dateKey={dateKey}
            bookings={bookings}
            now={now}
            onSelectSlot={(room, start) => setDraft({ room, date: dateKey, start })}
            onSelectBooking={(b: Booking) => setSelectedId(b.id)}
          />
        </div>
      </main>

      {draft && (
        <BookingModal
          key={`new|${draft.room.id}|${draft.date}|${draft.start}|${draft.end ?? ''}`}
          mode="create"
          room={draft.room}
          date={draft.date}
          start={draft.start}
          initialEnd={draft.end}
          bookings={draft.date === dateKey ? bookings : today.bookings}
          now={now}
          onSubmit={handleSubmit}
          onClose={closeDraft}
        />
      )}

      {selected && (
        <BookingModal
          key={`edit|${selected.id}`}
          mode="edit"
          room={ROOMS.find((r) => r.id === selected.roomId) ?? ROOMS[0]}
          booking={selected}
          bookings={bookings}
          now={now}
          onSubmit={(input) => handleUpdate(selected.id, input)}
          onCancelBooking={handleCancelBooking}
          onClose={closeDetail}
        />
      )}
      <Toast message={toast.message} />
    </div>
  )
}
