import type { ReactNode } from 'react'

interface Props {
  children?: ReactNode
}

export function Sidebar({ children }: Props) {
  return (
    <aside className="sidebar">
      <div className="brand">ROOM BOOKING</div>
      {children}
    </aside>
  )
}
