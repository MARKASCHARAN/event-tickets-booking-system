import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Plus,
  RotateCcw,
  Search,
  Ticket,
  X,
} from 'lucide-react';
import { ApiError, apiClient } from '@/api/client';
import { TicketBookingModal } from '@/components/TicketBookingModal';
import { DatePicker } from '@/components/ui/calendar';
import { EventCard24 } from '@/components/ui/card-24';
import { formatPrice } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from '@/context/RouterContext';
import type { BookingItem, EventItem, EventSearchParams } from '@/types/api';

const INITIAL_FILTERS: Required<EventSearchParams> = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

export function EventsDashboardPage() {
  const { token, isAuthenticated, isAdmin, logout } = useAuth();
  const { navigate } = useRouter();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] =
    useState<Required<EventSearchParams>>(INITIAL_FILTERS);
  const [activeFilters, setActiveFilters] =
    useState<Required<EventSearchParams>>(INITIAL_FILTERS);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(
    null
  );

  const loadEvents = useCallback(
    async (queryParams: EventSearchParams) => {
      if (!token) {
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const hasFilters = Object.values(queryParams).some(
          (val) => typeof val === 'string' && val.trim().length > 0
        );
        const data = hasFilters
          ? await apiClient.searchEvents(token, queryParams)
          : await apiClient.getUpcomingEvents(token);
        setEvents(data);
      } catch (err) {
        if (err instanceof ApiError) {
          if (err.status === 401) {
            logout();
            navigate('/login', { replace: true });
            return;
          }
          setError(err.message);
        } else {
          setError('Failed to load upcoming events.');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [token, logout, navigate]
  );

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { replace: true });
      return;
    }
    void loadEvents(activeFilters);
  }, [isAuthenticated, navigate, loadEvents, activeFilters]);

  const handleFilterChange = (
    field: keyof EventSearchParams,
    value: string
  ) => {
    setError(null);
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setConfirmationMessage(null);

    if (
      filters.startDate &&
      filters.endDate &&
      filters.startDate > filters.endDate
    ) {
      setError('Start date must be on or before end date.');
      return;
    }

    if (
      filters.minPrice !== '' &&
      filters.maxPrice !== '' &&
      Number(filters.minPrice) > Number(filters.maxPrice)
    ) {
      setError('Minimum price must be less than or equal to maximum price.');
      return;
    }

    setActiveFilters({ ...filters });
  };

  const handleResetFilters = () => {
    setError(null);
    setConfirmationMessage(null);
    setFilters(INITIAL_FILTERS);
    setActiveFilters(INITIAL_FILTERS);
  };

  const handleBookingSuccess = (booking: BookingItem, bookedEvent: EventItem) => {
    setConfirmationMessage(
      `Booked ${booking.tickets} ticket(s) for "${bookedEvent.name}" — Total paid: ${formatPrice(booking.totalPrice)}.`
    );
    void loadEvents(activeFilters);
  };

  if (!isAuthenticated || !token) {
    return null;
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            Live Inventory
          </p>
          <h1 className="mt-1 font-instrument text-4xl tracking-tight text-white sm:text-5xl">
            Upcoming Events
          </h1>
          <p className="mt-1.5 font-cabin text-sm text-muted-foreground">
            Filter upcoming events and book tickets with real-time seat availability.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="text-xs font-medium text-muted-foreground">
            Showing <span className="font-semibold text-white">{events.length}</span>{' '}
            upcoming event{events.length === 1 ? '' : 's'}
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-[0_6px_20px_rgba(123,57,252,0.4)] transition hover:bg-[#6a28eb] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Create Event</span>
            </button>
          )}
        </div>
      </div>

      {/* Multi-Criteria Search & Filter Bar */}
      <form
        onSubmit={handleSearch}
        className="relative z-20 mt-8 rounded-2xl border border-white/10 bg-zinc-900/55 p-5 backdrop-blur-xl"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="search-name"
              className="block text-xs font-medium text-zinc-300"
            >
              Event Name
            </label>
            <input
              id="search-name"
              type="text"
              value={filters.name}
              onChange={(e) => handleFilterChange('name', e.target.value)}
              placeholder="e.g. Rock Festival"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="search-venue"
              className="block text-xs font-medium text-zinc-300"
            >
              Venue
            </label>
            <input
              id="search-venue"
              type="text"
              value={filters.venue}
              onChange={(e) => handleFilterChange('venue', e.target.value)}
              placeholder="e.g. Madison Square Garden"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="search-category"
              className="block text-xs font-medium text-zinc-300"
            >
              Category
            </label>
            <input
              id="search-category"
              type="text"
              value={filters.category}
              onChange={(e) => handleFilterChange('category', e.target.value)}
              placeholder="e.g. Concert, Sports, Conference"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-primary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="search-min-price"
                className="block text-xs font-medium text-zinc-300"
              >
                Min Price (₹)
              </label>
              <input
                id="search-min-price"
                type="number"
                min={0}
                step="0.01"
                value={filters.minPrice}
                onChange={(e) => handleFilterChange('minPrice', e.target.value)}
                placeholder="0"
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="search-max-price"
                className="block text-xs font-medium text-zinc-300"
              >
                Max Price (₹)
              </label>
              <input
                id="search-max-price"
                type="number"
                min={0}
                step="0.01"
                value={filters.maxPrice}
                onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
                placeholder="2000"
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="search-start-date"
              className="block text-xs font-medium text-zinc-300"
            >
              Start Date
            </label>
            <DatePicker
              id="search-start-date"
              value={filters.startDate}
              onChange={(val) => handleFilterChange('startDate', val)}
              placeholder="From date"
              className="mt-1.5"
            />
          </div>

          <div>
            <label
              htmlFor="search-end-date"
              className="block text-xs font-medium text-zinc-300"
            >
              End Date
            </label>
            <DatePicker
              id="search-end-date"
              value={filters.endDate}
              onChange={(val) => handleFilterChange('endDate', val)}
              placeholder="To date"
              className="mt-1.5"
            />
          </div>

          <div className="flex items-end gap-2.5 sm:col-span-2">
            <button
              type="submit"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-[0_6px_20px_rgba(123,57,252,0.35)] transition hover:bg-[#6a28eb] cursor-pointer"
            >
              <Search className="h-4 w-4" />
              <span>Search Events</span>
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-secondary px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:bg-zinc-700 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset Filters</span>
            </button>
          </div>
        </div>
      </form>

      {/* Confirmation Feedback */}
      {confirmationMessage && (
        <div
          role="status"
          className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{confirmationMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setConfirmationMessage(null)}
            aria-label="Dismiss confirmation"
            className="rounded p-0.5 text-emerald-300 hover:bg-emerald-500/20 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Dismissible Error Banner */}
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

      {/* Events Grid */}
      {isLoading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-96 animate-pulse rounded-2xl border border-white/10 bg-zinc-900/40"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-white/10 bg-zinc-900/40 p-12 text-center backdrop-blur-xl">
          <Ticket className="mx-auto h-10 w-10 text-zinc-500" />
          <h2 className="mt-4 font-cabin text-lg font-semibold text-white">
            No upcoming events found
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Try adjusting your search filters or check back later for newly published events.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((ev, index) => (
            <EventCard24
              key={ev.id}
              event={ev}
              index={index}
              onBook={(item) => setSelectedEvent(item)}
            />
          ))}
        </div>
      )}

      {selectedEvent && (
        <TicketBookingModal
          event={selectedEvent}
          token={token}
          onClose={() => setSelectedEvent(null)}
          onSuccess={handleBookingSuccess}
          onViewBookings={() => navigate('/bookings')}
        />
      )}
    </main>
  );
}
