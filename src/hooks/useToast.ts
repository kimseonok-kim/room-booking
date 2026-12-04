import { useCallback, useEffect, useRef, useState } from 'react'

/** 3초 뒤 사라지는 알림 메시지 */
export function useToast(durationMs = 3000) {
  const [message, setMessage] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const show = useCallback(
    (text: string) => {
      window.clearTimeout(timer.current)
      setMessage(text)
      timer.current = window.setTimeout(() => setMessage(null), durationMs)
    },
    [durationMs],
  )

  useEffect(() => () => window.clearTimeout(timer.current), [])
  return { message, show }
}
