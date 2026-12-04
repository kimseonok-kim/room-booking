import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import {
  availableEndTimes,
  availableStartTimes,
  ERROR_MESSAGES,
  isBookingEnded,
  type Booking,
  type NewBooking,
  type ValidationError,
} from '../domain/bookings'
import type { Room } from '../domain/rooms'
import { formatDateLabel } from '../domain/slots'
import { Modal } from './Modal'

interface CreateProps {
  mode: 'create'
  room: Room
  date: string
  start: string
  /** 즉시 예약에서 미리 고른 종료 시각 */
  initialEnd?: string
}

interface EditProps {
  mode: 'edit'
  room: Room
  booking: Booking
  /** 성공하면 true */
  onCancelBooking: (id: string) => Promise<boolean>
}

type Props = (CreateProps | EditProps) & {
  bookings: Booking[]
  now: Date
  onSubmit: (input: NewBooking) => Promise<ValidationError | null>
  onClose: () => void
}

/** 새 예약(빈 칸으로 시작) / 기존 예약 수정(값이 채워진 상태) 공용 모달 */
export function BookingModal(props: Props) {
  const { room, bookings, now, onSubmit, onClose } = props
  const editing = props.mode === 'edit' ? props.booking : null
  const date = editing ? editing.date : (props as CreateProps).date
  const ended = editing ? isBookingEnded(editing, now) : false

  const [start, setStart] = useState(editing ? editing.start : (props as CreateProps).start)
  const endOptions = availableEndTimes(room.id, date, start, bookings, editing?.id)
  const initialEnd = props.mode === 'create' ? props.initialEnd : undefined
  const [end, setEnd] = useState(
    editing ? editing.end : initialEnd && endOptions.includes(initialEnd) ? initialEnd : (endOptions[0] ?? start),
  )
  const [title, setTitle] = useState(editing?.title ?? '')
  const [name, setName] = useState(editing?.bookerName ?? '')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<'save' | 'cancel' | null>(null)
  const titleRef = useRef<HTMLInputElement>(null)

  // 수정 시: 시작 시각 후보 (원래 시작은 지났어도 유지 가능)
  const startOptions = editing
    ? availableStartTimes(room.id, date, bookings, now, editing.id, editing.start)
    : [start]
  // 새 예약은 누른 칸으로 시작 고정, 끝난 예약은 읽기 전용
  const startLocked = !editing || ended

  useEffect(() => {
    if (!ended) titleRef.current?.focus()
  }, [ended])

  const changeStart = (next: string) => {
    setStart(next)
    const ends = availableEndTimes(room.id, date, next, bookings, editing?.id)
    if (!ends.includes(end)) setEnd(ends[0] ?? next)
    setError(null)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy || ended) return
    setBusy('save')
    const result = await onSubmit({ roomId: room.id, date, start, end, title, bookerName: name })
    setBusy(null)
    if (result) setError(ERROR_MESSAGES[result])
  }

  const handleCancelBooking = async () => {
    if (props.mode !== 'edit') return
    const ok = window.confirm(`'${props.booking.title}' 예약을 취소할까요?\n${room.name} ${props.booking.start}–${props.booking.end}`)
    if (!ok) return
    setBusy('cancel')
    const done = await props.onCancelBooking(props.booking.id)
    setBusy(null)
    if (!done) setError('취소하지 못했습니다. 네트워크 연결을 확인하고 다시 시도해주세요.')
  }

  // 한글 조합 중 Enter는 글자 확정용이므로 제출하지 않는다
  const blockImeEnter = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && e.nativeEvent.isComposing) e.preventDefault()
  }

  return (
    <Modal as="form" labelledBy="booking-title" onClose={onClose} onSubmit={handleSubmit}>
      <h3 id="booking-title">{editing ? (ended ? '예약 정보' : '예약 수정') : '새 예약'}</h3>
      <div className="meta">
        {room.name} · {formatDateLabel(date)}
      </div>
      {ended && <p className="notice">이미 끝난 예약은 수정할 수 없습니다.</p>}

      <label htmlFor="bk-start">시간</label>
      <div className="time-row">
        {startLocked ? (
          <span className="time-fixed" id="bk-start">{start}</span>
        ) : (
          <select id="bk-start" value={start} onChange={(e) => changeStart(e.target.value)} aria-label="시작 시간">
            {startOptions.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        )}
        <span>–</span>
        {ended ? (
          <span className="time-fixed">{end}</span>
        ) : (
          <select value={end} onChange={(e) => { setEnd(e.target.value); setError(null) }} aria-label="종료 시간">
            {endOptions.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        )}
      </div>

      <label htmlFor="bk-title">회의 제목 *</label>
      <input
        id="bk-title"
        autoComplete="off"
        ref={titleRef}
        value={title}
        maxLength={50}
        placeholder="예: 주간 회의"
        readOnly={ended}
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
        readOnly={ended}
        onChange={(e) => { setName(e.target.value); setError(null) }}
        onKeyDown={blockImeEnter}
      />

      {error && <p className="error" role="alert">{error}</p>}

      <div className="actions">
        {editing && (
          <button type="button" className="btn danger push-left" onClick={handleCancelBooking} disabled={busy !== null}>
            {busy === 'cancel' ? '취소 중…' : '예약 취소'}
          </button>
        )}
        <button type="button" className="btn" onClick={onClose}>닫기</button>
        {!ended && (
          <button type="submit" className="btn primary" disabled={busy !== null}>
            {busy === 'save' ? '저장 중…' : editing ? '저장' : '예약'}
          </button>
        )}
      </div>
    </Modal>
  )
}
