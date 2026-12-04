interface Props {
  bookerName: string
}

export function Sidebar({ bookerName }: Props) {
  return (
    <aside className="sidebar">
      <div className="brand">ROOM BOOKING</div>
      <div className="now-head">
        <span className="dot" />
        지금 빈 방
      </div>
      {/* M5에서 빈 방 목록 + 즉시 예약 구현 */}
      <div className="placeholder">빈 방 목록이 여기에 표시됩니다.</div>
      <div className="booker">
        예약자: <b>{bookerName || '–'}</b>
      </div>
    </aside>
  )
}
