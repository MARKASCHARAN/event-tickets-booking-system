import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  MapPin,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { ApiError, apiClient } from '@/api/client';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EditEventModal } from '@/components/EditEventModal';
import {
  EMPTY_EVENT_FORM,
  EventFormFields,
  validateAndBuildEventPayload,
  type EventFormValues,
} from '@/components/EventFormFields';
import { formatPrice } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from '@/context/RouterContext';
import type { EventItem } from '@/types/api';

export function AdminDashboardPage() {
  const { token, isAuthenticated, isAdmin, logout } = useAuth();
  const { navigate } = useRouter();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoadingEvents, setIsLoadingEvents] = useState(true);
  const [formValues, setFormValues] =
    useState<EventFormValues>(EMPTY_EVENT_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const [manageError, setManageError] = useState<string | null>(null);

  const [seatInputs, setSeatInputs] = useState<Record<string, string>>({});
  const [addingSeatsId, setAddingSeatsId] = useState<string | null>(null);

  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<EventItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadUpcomingEvents = useCallback(async () => {
    if (!token) {
      return;
    }

    setIsLoadingEvents(true);
    setManageError(null);

    try {
      const data = await apiClient.getUpcomingEvents(token);
      setEvents(data);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          logout();
          navigate('/login');
          return;
        }
        setManageError(err.message);
      } else {
        setManageError('Failed to load events.');
      }
    } finally {
      setIsLoadingEvents(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { replace: true });
      return;
    }
    if (!isAdmin) {
      navigate('/events', { replace: true });
      return;
    }
    void loadUpcomingEvents();
  }, [isAuthenticated, isAdmin, navigate, loadUpcomingEvents]);

  const handleFormChange = (field: keyof EventFormValues, value: string) => {
    setFormError(null);
    setFormValues((prev) => {
      if (field === 'date' && value && !prev.time) {
        return { ...prev, date: value, time: '19:00' };
      }
      return { ...prev, [field]: value };
    });
  };

  const handleCreateEvent = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) {
      return;
    }

    setFormError(null);
    setBannerMessage(null);

    const { payload, error } = validateAndBuildEventPayload(formValues);
    if (error || !payload) {
      setFormError(error ?? 'Invalid event fields.');
      return;
    }

    setIsCreating(true);
    try {
      const created = await apiClient.createEvent(token, payload);
      setFormValues(EMPTY_EVENT_FORM);
      setBannerMessage(
        `Created "${created.name}" (${created.eventCode}) with ${created.seatsAvailable} seats.`
      );
      await loadUpcomingEvents();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          logout();
          navigate('/login');
          return;
        }
        setFormError(err.message);
      } else {
        setFormError('Unable to create event. Please try again.');
      }
    } finally {
      setIsCreating(false);
    }
  };

  const handleAddSeats = async (eventItem: EventItem) => {
    if (!token) {
      return;
    }

    setManageError(null);
    setBannerMessage(null);

    const raw = seatInputs[eventItem.id] ?? '';
    const seats = raw.trim() === '' ? Number.NaN : Number(raw);
    if (!Number.isInteger(seats) || seats < 1) {
      setManageError(
        `Enter a whole number of seats (>= 1) to add to "${eventItem.name}".`
      );
      return;
    }

    setAddingSeatsId(eventItem.id);
    try {
      const updated = await apiClient.addEventSeats(token, eventItem.id, seats);
      setEvents((prev) =>
        prev.map((ev) => (ev.id === updated.id ? updated : ev))
      );
      setSeatInputs((prev) => ({ ...prev, [eventItem.id]: '' }));
      setBannerMessage(
        `Added ${seats} seat(s) to "${updated.name}". Available seats: ${updated.seatsAvailable}.`
      );
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          logout();
          navigate('/login');
          return;
        }
        setManageError(err.message);
      } else {
        setManageError('Unable to add seats. Please try again.');
      }
    } finally {
      setAddingSeatsId(null);
    }
  };

  const handleEventUpdated = (updated: EventItem) => {
    setEditingEvent(null);
    setBannerMessage(`Updated event "${updated.name}" (${updated.eventCode}).`);
    void loadUpcomingEvents();
  };

  const handleConfirmDelete = async () => {
    if (!token || !deletingEvent) {
      return;
    }

    setIsDeleting(true);
    setDeleteError(null);
    setManageError(null);

    try {
      await apiClient.deleteEvent(token, deletingEvent.id);
      setEvents((prev) => prev.filter((ev) => ev.id !== deletingEvent.id));
      setBannerMessage(`Deleted event "${deletingEvent.name}".`);
      setDeletingEvent(null);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          logout();
          navigate('/login');
          return;
        }
        setDeleteError(err.message);
        setManageError(err.message);
      } else {
        setDeleteError('Unable to delete event. Please try again.');
      }
    } finally {
      setIsDeleting(false);
    }
  };

  if (!isAuthenticated || !isAdmin || !token) {
    return null;
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Organizer Console</span>
          </p>
          <h1 className="mt-1 font-instrument text-4xl tracking-tight text-white sm:text-5xl">
            Admin Panel
          </h1>
          <p className="mt-1.5 font-cabin text-sm text-muted-foreground">
            Create upcoming events, adjust pricing or schedules, and add seat capacity in real time.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/events')}
          className="self-start sm:self-auto rounded-xl border border-white/10 bg-secondary px-4 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-700 cursor-pointer"
        >
          View Public Catalog
        </button>
      </div>

      {bannerMessage && (
        <div
          role="status"
          className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{bannerMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerMessage(null)}
            className="text-xs text-emerald-300 hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Create Event Form Section */}
      <section className="relative z-20 mt-8 rounded-2xl border border-white/10 bg-zinc-900/55 p-6 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-instrument text-3xl tracking-tight text-white">
              Create New Event
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Each event requires a unique event code, scheduled date/time, price, and initial seat inventory.
            </p>
          </div>
        </div>

        {formError && (
          <div
            role="alert"
            className="mt-4 flex items-start justify-between gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{formError}</span>
            </div>
            <button
              type="button"
              onClick={() => setFormError(null)}
              aria-label="Dismiss error"
              className="rounded p-0.5 text-red-300 hover:bg-red-500/20 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <form onSubmit={handleCreateEvent} className="mt-5 space-y-5">
          <EventFormFields
            idPrefix="create-event"
            values={formValues}
            onChange={handleFormChange}
          />

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isCreating}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-[0_6px_22px_rgba(123,57,252,0.4)] transition hover:bg-[#6a28eb] disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>{isCreating ? 'Creating Event...' : 'Create Event'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Manage Events List / Table */}
      <section className="mt-10">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-instrument text-3xl tracking-tight text-white">
              Manage Upcoming Events
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Add seats, update event metadata, or delete events without existing bookings.
            </p>
          </div>
          <span className="text-xs text-muted-foreground">
            <strong className="text-white">{events.length}</strong> upcoming
          </span>
        </div>

        {manageError && (
          <div
            role="alert"
            className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
              <span>{manageError}</span>
            </div>
            <button
              type="button"
              onClick={() => setManageError(null)}
              aria-label="Dismiss error"
              className="rounded p-0.5 text-red-300 hover:bg-red-500/20 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {isLoadingEvents ? (
          <div className="mt-5 space-y-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl border border-white/10 bg-zinc-900/40"
              />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-white/10 bg-zinc-900/40 p-10 text-center backdrop-blur-xl">
            <p className="font-cabin text-base font-medium text-white">
              No upcoming events created yet.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Use the Create New Event form above to publish your first event.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {events.map((ev) => (
              <article
                key={ev.id}
                className="rounded-2xl border border-white/10 bg-zinc-900/55 p-5 backdrop-blur-xl transition hover:border-white/20"
              >
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  {/* Event Metadata */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md border border-white/10 bg-black/50 px-2 py-0.5 font-mono text-[11px] text-zinc-300">
                        {ev.eventCode}
                      </span>
                      <span className="rounded-full border border-primary/40 bg-primary/15 px-2.5 py-0.5 text-xs font-medium text-purple-200">
                        {ev.category}
                      </span>
                      <span className="font-cabin text-sm font-bold text-white">
                        {formatPrice(ev.ticketPrice)}
                      </span>
                    </div>

                    <h3 className="font-instrument text-2xl tracking-tight text-white">
                      {ev.name}
                    </h3>

                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-zinc-300">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-primary" />
                        {ev.venue}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-primary" />
                        {new Date(ev.dateTime).toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-primary" />
                        <strong className="text-white">{ev.seatsAvailable}</strong>{' '}
                        seats available
                      </span>
                    </div>
                  </div>

                  {/* Three Action Controls per Event */}
                  <div className="flex flex-wrap items-center gap-2.5 border-t border-white/10 pt-4 lg:border-t-0 lg:pt-0">
                    {/* 1. + Add Seats */}
                    <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-black/50 p-1">
                      <input
                        type="number"
                        min={1}
                        step={1}
                        aria-label={`Seats to add for ${ev.name}`}
                        value={seatInputs[ev.id] ?? ''}
                        onChange={(e) => {
                          setManageError(null);
                          setSeatInputs((prev) => ({
                            ...prev,
                            [ev.id]: e.target.value,
                          }));
                        }}
                        placeholder="+ Seats"
                        className="w-24 rounded-lg bg-transparent px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={addingSeatsId === ev.id}
                        onClick={() => void handleAddSeats(ev)}
                        className="inline-flex items-center gap-1 rounded-lg bg-primary/25 border border-primary/40 px-3 py-1.5 text-xs font-semibold text-purple-100 transition hover:bg-primary hover:text-white disabled:opacity-50 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{addingSeatsId === ev.id ? 'Adding...' : 'Add'}</span>
                      </button>
                    </div>

                    {/* 2. Edit */}
                    <button
                      type="button"
                      onClick={() => setEditingEvent(ev)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-secondary px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-700 hover:text-white cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>

                    {/* 3. Delete */}
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError(null);
                        setDeletingEvent(ev);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/35 bg-red-500/15 px-3.5 py-2 text-xs font-semibold text-red-200 transition hover:bg-red-500/25 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {editingEvent && (
        <EditEventModal
          event={editingEvent}
          token={token}
          onClose={() => setEditingEvent(null)}
          onUpdated={handleEventUpdated}
        />
      )}

      {deletingEvent && (
        <ConfirmDialog
          title="Delete Event"
          description={`Are you sure you want to delete "${deletingEvent.name}" (${deletingEvent.eventCode})? Events with existing bookings cannot be deleted.`}
          confirmLabel="Delete Event"
          cancelLabel="Cancel"
          isLoading={isDeleting}
          error={deleteError}
          onConfirm={() => void handleConfirmDelete()}
          onCancel={() => {
            if (!isDeleting) {
              setDeletingEvent(null);
            }
          }}
        />
      )}
    </main>
  );
}

