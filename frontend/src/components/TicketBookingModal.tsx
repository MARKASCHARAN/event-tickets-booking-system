import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  Ticket,
  X,
} from 'lucide-react';
import { ApiError, apiClient } from '@/api/client';
import { TicketCard } from '@/components/ui/ticket-card';
import { formatPrice } from '@/lib/utils';
import type { BookingItem, EventItem } from '@/types/api';

interface TicketBookingModalProps {
  event: EventItem;
  token: string;
  onClose: () => void;
  onSuccess: (booking: BookingItem, event: EventItem) => void;
  onViewBookings?: () => void;
}

export function TicketBookingModal({
  event,
  token,
  onClose,
  onSuccess,
  onViewBookings,
}: TicketBookingModalProps) {
  const [rawTickets, setRawTickets] = useState('1');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(
    null
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSubmitting, onClose]);

  const parsedTickets = Number(rawTickets);
  const isWholeNumber =
    rawTickets.trim() !== '' &&
    Number.isInteger(parsedTickets) &&
    parsedTickets >= 1 &&
    parsedTickets <= event.seatsAvailable;

  const liveTotal = isWholeNumber ? event.ticketPrice * parsedTickets : 0;

  const handleStep = (delta: number) => {
    setError(null);
    const current = Number.isInteger(parsedTickets) ? parsedTickets : 1;
    const next = Math.min(event.seatsAvailable, Math.max(1, current + delta));
    setRawTickets(String(next));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isWholeNumber) {
      setError(
        `Please enter a whole number between 1 and ${event.seatsAvailable}.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const booking = await apiClient.bookTickets(token, event.id, parsedTickets);
      setConfirmedBooking(booking);
      onSuccess(booking, event);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to complete booking. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (confirmedBooking) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ticket-confirmed-title"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onClose();
          }
        }}
      >
        <div className="w-full max-w-xl rounded-3xl border border-white/15 bg-[#0b080d] p-6 sm:p-8 shadow-[0_25px_90px_rgba(0,0,0,0.9)]">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/35 bg-emerald-500/15 text-emerald-400">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <div>
                <h2
                  id="ticket-confirmed-title"
                  className="font-instrument text-3xl tracking-tight text-white"
                >
                  Booking Confirmed
                </h2>
                <p className="text-xs text-muted-foreground">
                  Your seats are reserved. Tap the ticket stub to detach it.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-lg border border-white/10 bg-zinc-900 p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-6 flex justify-center">
            <TicketCard
              bookingId={confirmedBooking.id}
              eventCode={event.eventCode}
              eventName={event.name}
              venue={event.venue}
              dateTime={event.dateTime}
              tickets={confirmedBooking.tickets}
              totalPrice={confirmedBooking.totalPrice}
              status={confirmedBooking.status}
            />
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-center gap-3">
            {onViewBookings && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewBookings();
                }}
                className="w-full sm:flex-1 rounded-xl border border-white/15 bg-secondary px-4 py-2.5 text-sm font-semibold text-zinc-100 hover:bg-zinc-700 cursor-pointer"
              >
                View My Bookings
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:flex-1 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-[0_6px_20px_rgba(123,57,252,0.4)] hover:bg-[#6a28eb] cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-zinc-950/95 p-6 shadow-[0_25px_90px_rgba(0,0,0,0.85)]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded-full border border-primary/40 bg-primary/15 px-2.5 py-0.5 text-[11px] font-semibold text-purple-200">
              {event.eventCode}
            </span>
            <h2
              id="booking-modal-title"
              className="mt-2 font-instrument text-3xl tracking-tight text-white"
            >
              {event.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="rounded-lg border border-white/10 bg-zinc-900 p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2 rounded-xl border border-white/10 bg-zinc-900/60 p-3.5 text-xs text-zinc-300">
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-primary" />
            <span>{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 text-primary" />
            <span>{new Date(event.dateTime).toLocaleString()}</span>
          </div>
          <div className="flex items-center justify-between pt-1 border-t border-white/10">
            <span>
              Ticket Price:{' '}
              <strong className="text-white">
                {formatPrice(event.ticketPrice)}
              </strong>
            </span>
            <span>
              Available:{' '}
              <strong className="text-white">{event.seatsAvailable}</strong>
            </span>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start justify-between gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="Dismiss error"
              className="rounded p-0.5 text-red-300 hover:bg-red-500/20 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div>
            <label
              htmlFor="ticket-quantity"
              className="block text-xs font-medium text-zinc-300"
            >
              Number of Tickets (1 – {event.seatsAvailable})
            </label>
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                disabled={isSubmitting || (isWholeNumber && parsedTickets <= 1)}
                aria-label="Decrease tickets"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-zinc-900 text-zinc-200 hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                id="ticket-quantity"
                type="number"
                min={1}
                max={event.seatsAvailable}
                step={1}
                value={rawTickets}
                onChange={(e) => {
                  setError(null);
                  setRawTickets(e.target.value);
                }}
                className="h-10 w-full rounded-xl border border-white/10 bg-black/60 px-3 text-center text-sm font-semibold text-white focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleStep(1)}
                disabled={
                  isSubmitting ||
                  (isWholeNumber && parsedTickets >= event.seatsAvailable)
                }
                aria-label="Increase tickets"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-zinc-900 text-zinc-200 hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            {!isWholeNumber && (
              <p className="mt-1.5 text-xs text-amber-300">
                Enter a whole number between 1 and {event.seatsAvailable}.
              </p>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-primary/30 bg-primary/10 px-4 py-3">
            <span className="text-xs font-medium text-zinc-200">
              Total Price
            </span>
            <span className="font-cabin text-xl font-bold text-white">
              {formatPrice(liveTotal)}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 rounded-xl border border-white/10 bg-secondary px-4 py-2.5 text-sm font-medium text-zinc-200 hover:bg-zinc-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !isWholeNumber}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-[0_6px_20px_rgba(123,57,252,0.4)] hover:bg-[#6a28eb] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Ticket className="h-4 w-4" />
              <span>{isSubmitting ? 'Booking...' : 'Confirm Booking'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
