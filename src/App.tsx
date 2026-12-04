import { useState } from 'react'
import { BookingGrid } from './components/BookingGrid'
import { DateNav } from './components/DateNav'
import { Sidebar } from './components/Sidebar'
import { ROOMS } from './domain/rooms'
import { addDays, toDateKey } from './domain/slots'

export default function App() {
  const [dateKey, setDateKey] = useState(() => toDateKey(new Date()))

  return (
    <div className="app">
      <Sidebar />
      <main className="main">
        <DateNav
          dateKey={dateKey}
          onPrev={() => setDateKey((d) => addDays(d, -1))}
          onNext={() => setDateKey((d) => addDays(d, 1))}
          onToday={() => setDateKey(toDateKey(new Date()))}
        />
        <BookingGrid rooms={ROOMS} />
      </main>
    </div>
  )
}
