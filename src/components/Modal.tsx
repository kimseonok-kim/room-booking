import { useEffect, type ReactNode } from 'react'

interface Props {
  labelledBy: string
  onClose: () => void
  children: ReactNode
  as?: 'div' | 'form'
  onSubmit?: (e: React.FormEvent) => void
}

/** 오버레이 + Esc/바깥 클릭 닫기 공통 모달 */
export function Modal({ labelledBy, onClose, children, as = 'div', onSubmit }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const Tag = as
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <Tag className="modal" role="dialog" aria-modal="true" aria-labelledby={labelledBy} onSubmit={onSubmit}>
        {children}
      </Tag>
    </div>
  )
}
