import type { Room } from '../domain/rooms'
import { SLOTS } from '../domain/slots'

interface Props {
  rooms: Room[]
}

export function BookingGrid({ rooms }: Props) {
  return (
    <div className="grid-wrap">
      <table className="grid">
        <thead>
          <tr>
            <th className="time" />
            {rooms.map((room) => (
              <th key={room.id}>
                {room.name}
                <small>
                  {room.capacity}인{room.equipment.length > 0 && ` · ${room.equipment.join('·')}`}
                </small>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SLOTS.map((slot) => {
            const isHour = slot.endsWith(':00')
            return (
              <tr key={slot}>
                <td className="time">{isHour ? slot : ''}</td>
                {rooms.map((room) => (
                  <td
                    key={room.id}
                    className={`cell${isHour ? ' hour' : ''}`}
                    aria-label={`${room.name} ${slot} 빈 슬롯`}
                  />
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
