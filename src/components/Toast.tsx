interface Props {
  message: string | null
}

/** 화면 아래 알림 메시지 (스크린 리더에도 읽힘) */
export function Toast({ message }: Props) {
  return (
    <div className={`toast${message ? ' show' : ''}`} role="status" aria-live="polite">
      {message}
    </div>
  )
}
