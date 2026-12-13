import { useState } from 'react';
import { formatPrice } from '@/lib/utils';
import type { BookingStatus } from '@/types/api';
import './ticket-card.css';

interface TicketCardProps {
  bookingId: string;
  eventCode: string;
  eventName: string;
  venue: string;
  dateTime: string;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
}

export function TicketCard({
  bookingId,
  eventCode,
  eventName,
  venue,
  dateTime,
  tickets,
  totalPrice,
  status,
}: TicketCardProps) {
  const [isTorn, setIsTorn] = useState(false);

  const parsedDate = new Date(dateTime);
  const formattedKickerDate = parsedDate
    .toLocaleString(undefined, {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
    .toUpperCase();

  const shortId = bookingId.slice(0, 8).toUpperCase();

  return (
    <div className={isTorn ? 'tk tk--torn' : 'tk'}>
      <div className="tk__main">
        <div className="tk__notch tk__notch--t" aria-hidden="true" />
        <div className="tk__notch tk__notch--b" aria-hidden="true" />

        <div className="tk__kicker">
          {formattedKickerDate} &bull; {eventCode}
        </div>
        <h3 className="tk__event">{eventName}</h3>
        <p className="tk__venue">{venue}</p>

        <dl className="tk__seat">
          <div>
            <dt>Tickets</dt>
            <dd>{tickets}</dd>
          </div>
          <div>
            <dt>Total Paid</dt>
            <dd>{formatPrice(totalPrice)}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd style={{ textTransform: 'uppercase' }}>{status}</dd>
          </div>
        </dl>
      </div>

      <button
        type="button"
        onClick={() => setIsTorn((prev) => !prev)}
        aria-pressed={isTorn}
        title="Click to detach ticket stub"
        className="tk__stub"
      >
        <span className="tk__stub-label">
          {tickets === 1 ? 'ADMIT ONE' : `ADMIT ${tickets}`}
        </span>
        <div className="tk__bars" aria-hidden="true" />
        <span className="tk__code">
          {eventCode}-{shortId}
        </span>
        <span className="tk__hint">
          {isTorn ? '✓ Detached' : 'Tap to tear'}
        </span>
      </button>
    </div>
  );
}

