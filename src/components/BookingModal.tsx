import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { availableEndTimes, ERROR_MESSAGES, type Booking, type NewBooking, type ValidationError } from '../domain/bookings'
import type { Room } from '../domain/rooms'
import { formatDateLabel } from '../domain/slots'
import { Modal } from './Modal'

interface Props {
  room: Room
  date: string
  start: string
  bookings: Booking[]
  onSubmit: (input: NewBooking) => Promise<ValidationError | null>
  onClose: () => void
}

export function BookingModal({ room, date, start, bookings, onSubmit, onClose }: Props) {
  const endOptions = availableEndTimes(room.id, date, start, bookings)
  const [end, setEnd] = useState(endOptions[0] ?? start)
  const [title, setTitle] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const titleRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    titleRef.current?.focus()
  }, [])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    const result = await onSubmit({ roomId: room.id, date, start, end, title, bookerName: name })
    setSaving(false)
    if (result) setError(ERROR_MESSAGES[result])
  }

  // 한글 조합 중 Enter는 글자 확정용이므로 제출하지 않는다
  const blockImeEnter = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && e.nativeEvent.isComposing) e.preventDefault()
  }

  return (
    <Modal as="form" labelledBy="booking-title" onClose={onClose} onSubmit={handleSubmit}>
        <h3 id="booking-title">새 예약</h3>
        <div className="meta">
          {room.name} · {formatDateLabel(date)}
        </div>

        <label htmlFor="bk-time">시간</label>
        <div className="time-row" id="bk-time">
          <span className="time-fixed">{start}</span>
          <span>–</span>
          <select value={end} onChange={(e) => setEnd(e.target.value)} aria-label="종료 시간">
            {endOptions.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <label htmlFor="bk-title">회의 제목 *</label>
        <input
          id="bk-title"
          autoComplete="off"
          ref={titleRef}
          value={title}
          maxLength={50}
          placeholder="예: 주간 회의"
          onChange={(e) => { setTitle(e.target.value); setError(null) }}
          onKeyDown={blockImeEnter}
        />

        <label htmlFor="bk-name">예약자 *</label>
        <input
          id="bk-name"
          autoComplete="off"
          value={name}
          maxLength={20}
          placeholder="이름"
          onChange={(e) => { setName(e.target.value); setError(null) }}
          onKeyDown={blockImeEnter}
        />

        {error && <p className="error" role="alert">{error}</p>}

        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>취소</button>
          <button type="submit" className="btn primary" disabled={saving}>
            {saving ? '저장 중…' : '예약'}
          </button>
        </div>
    </Modal>
  )
}
