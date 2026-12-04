import { useEffect, useRef, type FormEvent, type ReactNode } from 'react'

interface Props {
  labelledBy: string
  onClose: () => void
  children: ReactNode
  as?: 'div' | 'form'
  onSubmit?: (e: FormEvent) => void
}

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'

/** 오버레이 + Esc/바깥 클릭 닫기 + Tab 포커스 가두기 + 닫으면 원래 위치로 포커스 복귀 */
export function Modal({ labelledBy, onClose, children, as = 'div', onSubmit }: Props) {
  const ref = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    return () => opener?.focus?.()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
        return
      }
      if (e.key !== 'Tab' || !ref.current) return
      const items = Array.from(ref.current.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (items.length === 0) return
      const first = items[0]
      const last = items.at(-1)!
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const Tag = as
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <Tag
        ref={(el: HTMLElement | null) => { ref.current = el }}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        onSubmit={onSubmit}
      >
        {children}
      </Tag>
    </div>
  )
}
