import { useEffect, useState } from 'react'

/** 현재 시각. intervalMs마다 갱신 (지난 칸·현재 시각 선·빈 방 계산용) */
export function useNow(intervalMs = 60_000): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs)
    return () => window.clearInterval(id)
  }, [intervalMs])
  return now
}
