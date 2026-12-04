export interface Room {
  id: string
  name: string
  capacity: number
  equipment: string[]
}

/** 고정 회의실 목록 (관리 화면은 v2) */
export const ROOMS: Room[] = [
  { id: 'large', name: '대회의실', capacity: 12, equipment: ['TV', '화상'] },
  { id: 'medium', name: '중회의실', capacity: 8, equipment: ['TV'] },
  { id: 'small-a', name: '소회의실 A', capacity: 4, equipment: [] },
  { id: 'small-b', name: '소회의실 B', capacity: 4, equipment: ['화이트보드'] },
]
