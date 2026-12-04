import { useState } from 'react'
import type { Booking } from '../domain/bookings'
import type { Room } from '../domain/rooms'
import { formatDateLabel } from '../domain/slots'
import { Modal } from './Modal'

interface Props {
  booking: Booking
  room: Room | undefined
  onCancelBooking: (id: string) => Promise<boolean>
  onClose: () => void
}

export function DetailModal({ booking, room, onCancelBooking, onClose }: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleCancel = async () => {
    const ok = window.confirm(
      `'${booking.title}' 예약을 취소할까요?\n${room?.name ?? ''} ${booking.start}–${booking.end}`,
    )
    if (!ok) return
    setBusy(true)
    const done = await onCancelBooking(booking.id)
    setBusy(false)
    if (!done) setError('취소하지 못했습니다. 네트워크 연결을 확인하고 다시 시도해주세요.')
  }

  return (
    <Modal labelledBy="detail-title" onClose={onClose}>
      <h3 id="detail-title">{booking.title}</h3>
      <dl className="detail">
        <dt>회의실</dt>
        <dd>{room ? `${room.name} (${room.capacity}인)` : '알 수 없음'}</dd>
        <dt>날짜</dt>
        <dd>{formatDateLabel(booking.date)}</dd>
        <dt>시간</dt>
        <dd>{booking.start} – {booking.end}</dd>
        <dt>예약자</dt>
        <dd>{booking.bookerName}</dd>
      </dl>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        <button type="button" className="btn danger" onClick={handleCancel} disabled={busy}>
          {busy ? '취소 중…' : '예약 취소'}
        </button>
        <button type="button" className="btn primary" onClick={onClose} autoFocus>닫기</button>
      </div>
    </Modal>
  )
}
