import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Ticket,
  X,
  XCircle,
} from 'lucide-react';
import { ApiError, apiClient } from '@/api/client';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { TicketCard } from '@/components/ui/ticket-card';
import { formatPrice } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from '@/context/RouterContext';
import type { BookingWithEventItem } from '@/types/api';

export function MyBookingsPage() {
  const { token, isAuthenticated, logout } = useAuth();
  const { navigate } = useRouter();

  const [bookings, setBookings] = useState<BookingWithEventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [bookingToCancel, setBookingToCancel] =
    useState<BookingWithEventItem | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [ticketModalBooking, setTicketModalBooking] =
    useState<BookingWithEventItem | null>(null);

  const loadBookings = useCallback(async () => {
    if (!token) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const data = await apiClient.getMyBookings(token);
      setBookings(data);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          logout();
          navigate('/login', { replace: true });
          return;
        }
        setError(err.message);
      } else {
        setError('Failed to load your bookings.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { replace: true });
      return;
    }
    void loadBookings();
  }, [isAuthenticated, navigate, loadBookings]);

  const handleConfirmCancel = async () => {
    if (!token || !bookingToCancel) {
      return;
    }

    setIsCancelling(true);
    setCancelError(null);

    try {
      const updated = await apiClient.cancelBooking(token, bookingToCancel.id);
      setBookings((prev) =>
        prev.map((item) =>
          item.id === bookingToCancel.id
            ? { ...item, status: updated.status }
            : item
        )
      );
      setSuccessMessage(
        `Cancelled ${bookingToCancel.tickets} ticket(s) for "${bookingToCancel.event.name}". Seats have been restored.`
      );
      setBookingToCancel(null);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          logout();
          navigate('/login', { replace: true });
          return;
        }
        setCancelError(err.message);
      } else {
        setCancelError('Unable to cancel booking. Please try again.');
      }
    } finally {
      setIsCancelling(false);
    }
  };

  if (!isAuthenticated || !token) {
    return null;
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            Your Reservations
          </p>
          <h1 className="mt-1 font-instrument text-4xl tracking-tight text-white sm:text-5xl">
            My Bookings
          </h1>
          <p className="mt-1.5 font-cabin text-sm text-muted-foreground">
            View your past and upcoming reservations, open your digital pass, or cancel eligible tickets before showtime.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/events')}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl border border-white/10 bg-secondary px-4 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-700 cursor-pointer"
        >
          <Ticket className="h-3.5 w-3.5 text-primary" />
          <span>Browse Events</span>
        </button>
      </div>

      {successMessage && (
        <div
          role="status"
          className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            aria-label="Dismiss notification"
            className="rounded p-0.5 text-emerald-300 hover:bg-emerald-500/20 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="rounded p-0.5 text-red-300 hover:bg-red-500/20 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="mt-8 space-y-4">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-36 animate-pulse rounded-2xl border border-white/10 bg-zinc-900/40"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-white/10 bg-zinc-900/40 p-12 text-center backdrop-blur-xl">
          <Ticket className="mx-auto h-10 w-10 text-zinc-500" />
          <h2 className="mt-4 font-cabin text-lg font-semibold text-white">
            No bookings yet
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Explore upcoming events to reserve your first tickets.
          </p>
          <button
            type="button"
            onClick={() => navigate('/events')}
            className="mt-6 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-[#6a28eb] cursor-pointer"
          >
            Explore Upcoming Events
          </button>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {bookings.map((booking) => {
            const isConfirmed = booking.status === 'confirmed';
            const isBeforeEvent =
              new Date(booking.event.dateTime) > new Date();
            const canCancel = isConfirmed && isBeforeEvent;

            return (
              <article
                key={booking.id}
                className="rounded-2xl border border-white/10 bg-zinc-900/55 p-6 backdrop-blur-xl transition hover:border-white/20"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md border border-white/10 bg-black/50 px-2 py-0.5 font-mono text-[11px] text-zinc-300">
                        {booking.event.eventCode}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          isConfirmed
                            ? 'border border-emerald-500/35 bg-emerald-500/15 text-emerald-200'
                            : 'border border-zinc-600/50 bg-zinc-800/80 text-zinc-300'
                        }`}
                      >
                        {isConfirmed ? (
                          <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                        ) : (
                          <XCircle className="h-3 w-3 text-zinc-400" />
                        )}
                        <span>{booking.status}</span>
                      </span>
                    </div>

                    <h2 className="font-instrument text-3xl tracking-tight text-white">
                      {booking.event.name}
                    </h2>

                    <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-zinc-300">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-primary" />
                        {booking.event.venue}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-primary" />
                        Event: {new Date(booking.event.dateTime).toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-zinc-400">
                        <Clock className="h-3.5 w-3.5 text-zinc-500" />
                        Booked: {new Date(booking.bookedAt).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between gap-3 border-t border-white/10 pt-4 sm:border-t-0 sm:pt-0">
                    <div className="text-left sm:text-right">
                      <span className="block text-xs text-muted-foreground">
                        {booking.tickets}{' '}
                        {booking.tickets === 1 ? 'ticket' : 'tickets'}
                      </span>
                      <span className="font-cabin text-2xl font-bold text-white">
                        {formatPrice(booking.totalPrice)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setTicketModalBooking(booking)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/15 px-3.5 py-2 text-xs font-semibold text-purple-200 transition hover:bg-primary/30 hover:text-white cursor-pointer"
                      >
                        <Ticket className="h-3.5 w-3.5" />
                        <span>View Ticket</span>
                      </button>

                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => {
                            setCancelError(null);
                            setBookingToCancel(booking);
                          }}
                          className="rounded-xl border border-red-500/35 bg-red-500/15 px-3.5 py-2 text-xs font-semibold text-red-200 transition hover:bg-red-500/25 cursor-pointer"
                        >
                          Cancel Booking
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {ticketModalBooking && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="virtual-ticket-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setTicketModalBooking(null);
            }
          }}
        >
          <div className="w-full max-w-xl rounded-3xl border border-white/15 bg-[#0b080d] p-6 sm:p-8 shadow-[0_25px_90px_rgba(0,0,0,0.9)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="virtual-ticket-title"
                  className="font-instrument text-3xl tracking-tight text-white"
                >
                  Virtual Event Pass
                </h2>
                <p className="text-xs text-muted-foreground">
                  Tap the perforated ticket stub to tear and detach.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTicketModalBooking(null)}
                aria-label="Close virtual ticket"
                className="rounded-lg border border-white/10 bg-zinc-900 p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 flex justify-center">
              <TicketCard
                bookingId={ticketModalBooking.id}
                eventCode={ticketModalBooking.event.eventCode}
                eventName={ticketModalBooking.event.name}
                venue={ticketModalBooking.event.venue}
                dateTime={ticketModalBooking.event.dateTime}
                tickets={ticketModalBooking.tickets}
                totalPrice={ticketModalBooking.totalPrice}
                status={ticketModalBooking.status}
              />
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setTicketModalBooking(null)}
                className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-[#6a28eb] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {bookingToCancel && (
        <ConfirmDialog
          title="Cancel Booking"
          description={`Are you sure you want to cancel ${bookingToCancel.tickets} ticket(s) for "${bookingToCancel.event.name}"? Your seats will be released for other guests.`}
          confirmLabel="Confirm Cancellation"
          cancelLabel="Keep Booking"
          isLoading={isCancelling}
          error={cancelError}
          onConfirm={() => void handleConfirmCancel()}
          onCancel={() => {
            if (!isCancelling) {
              setBookingToCancel(null);
            }
          }}
        />
      )}
    </main>
  );
}
