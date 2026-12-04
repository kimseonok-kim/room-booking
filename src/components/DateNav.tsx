import { formatDateLabel } from '../domain/slots'

interface Props {
  dateKey: string
  isToday: boolean
  onPrev: () => void
  onNext: () => void
  onToday: () => void
}

export function DateNav({ dateKey, isToday, onPrev, onNext, onToday }: Props) {
  return (
    <div className="datenav">
      <button className="icon-btn" aria-label="이전 날" onClick={onPrev}>◀</button>
      <div className="date">{formatDateLabel(dateKey)}</div>
      <button className="icon-btn" aria-label="다음 날" onClick={onNext}>▶</button>
      <button className="btn" onClick={onToday} disabled={isToday}>오늘</button>
    </div>
  )
}
