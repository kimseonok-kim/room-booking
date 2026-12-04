import { useCallback, useState } from 'react'

const STORAGE_KEY = 'room-booking:booker'

/** 마지막으로 입력한 예약자 이름을 기억한다 */
export function useBookerName() {
  const [name, setName] = useState(() => localStorage.getItem(STORAGE_KEY) ?? '')

  const saveName = useCallback((next: string) => {
    const trimmed = next.trim()
    setName(trimmed)
    localStorage.setItem(STORAGE_KEY, trimmed)
  }, [])

  return [name, saveName] as const
}
