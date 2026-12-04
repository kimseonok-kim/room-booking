import { useCallback, useState } from 'react'
import { BookingGrid } from './components/BookingGrid'
import { BookingModal } from './components/BookingModal'
import { DateNav } from './components/DateNav'
import { DetailModal } from './components/DetailModal'
import { Sidebar } from './components/Sidebar'
import type { Booking, NewBooking } from './domain/bookings'
import { ROOMS, type Room } from './domain/rooms'
import { addDays, toDateKey } from './domain/slots'
import { useBookerName } from './hooks/useBookerName'
import { useBookings } from './hooks/useBookings'
import { useNow } from './hooks/useNow'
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
  const { bookings, loading, loadError, addBooking, removeBooking } = useBookings(dateKey)
  const [bookerName, saveBookerName] = useBookerName()
  const [draft, setDraft] = useState<{ room: Room; start: string } | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const selected = bookings.find((b) => b.id === selectedId)
  const closeDraft = useCallback(() => setDraft(null), [])
  const closeDetail = useCallback(() => setSelectedId(null), [])

  const handleSubmit = async (input: NewBooking) => {
    const error = await addBooking(input)
    if (!error) {
      saveBookerName(input.bookerName)
      setDraft(null)
    }
    return error
  }

  const handleCancelBooking = async (id: string) => {
    const done = await removeBooking(id)
    if (done) setSelectedId(null)
    return done
  }

  return (
    <div className="app">
      <Sidebar bookerName={bookerName} />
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
            onSelectSlot={(room, start) => setDraft({ room, start })}
            onSelectBooking={(b: Booking) => setSelectedId(b.id)}
          />
        </div>
      </main>

      {draft && (
        <BookingModal
          room={draft.room}
          date={dateKey}
          start={draft.start}
          bookings={bookings}
          defaultName={bookerName}
          onSubmit={handleSubmit}
          onClose={closeDraft}
        />
      )}

      {selected && (
        <DetailModal
          booking={selected}
          room={ROOMS.find((r) => r.id === selected.roomId)}
          onCancelBooking={handleCancelBooking}
          onClose={closeDetail}
        />
      )}
    </div>
  )
}
