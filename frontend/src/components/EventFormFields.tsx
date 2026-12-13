import { DatePicker } from '@/components/ui/calendar';
import type { EventPayload } from '@/types/api';

export const QUICK_CATEGORIES = ['Concert', 'Conference', 'Sports', 'Theatre'] as const;

export interface EventFormValues {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  date: string;
  time: string;
  ticketPrice: string;
  seatsAvailable: string;
}

export const EMPTY_EVENT_FORM: EventFormValues = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'Concert',
  date: '',
  time: '19:00',
  ticketPrice: '',
  seatsAvailable: '',
};

export function splitIsoToDateAndTime(isoDate: string): {
  date: string;
  time: string;
} {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return { date: '', time: '19:00' };
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    date: `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`,
    time: `${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`,
  };
}

export function validateAndBuildEventPayload(
  values: EventFormValues
): { payload?: EventPayload; error?: string } {
  const eventCode = values.eventCode.trim();
  const name = values.name.trim();
  const venue = values.venue.trim();
  const category = values.category.trim();

  if (!eventCode) {
    return { error: 'Event code is required.' };
  }
  if (!name) {
    return { error: 'Event name is required.' };
  }
  if (!venue) {
    return { error: 'Venue is required.' };
  }
  if (!category) {
    return { error: 'Category is required.' };
  }
  if (!values.date) {
    return { error: 'Event date is required.' };
  }
  if (!/^\d{2}:\d{2}$/.test(values.time)) {
    return { error: 'Event time is required.' };
  }

  const parsedDate = new Date(`${values.date}T${values.time}:00`);
  if (Number.isNaN(parsedDate.getTime())) {
    return { error: 'Please select a valid date and time.' };
  }

  const ticketPrice =
    values.ticketPrice.trim() === '' ? Number.NaN : Number(values.ticketPrice);
  if (!Number.isFinite(ticketPrice) || ticketPrice < 0) {
    return { error: 'Ticket price must be a non-negative number.' };
  }

  const seatsAvailable =
    values.seatsAvailable.trim() === ''
      ? Number.NaN
      : Number(values.seatsAvailable);
  if (!Number.isInteger(seatsAvailable) || seatsAvailable < 0) {
    return { error: 'Seats available must be a non-negative whole number.' };
  }

  return {
    payload: {
      eventCode,
      name,
      venue,
      category,
      dateTime: parsedDate.toISOString(),
      ticketPrice,
      seatsAvailable,
    },
  };
}

interface EventFormFieldsProps {
  idPrefix: string;
  values: EventFormValues;
  onChange: (field: keyof EventFormValues, value: string) => void;
}

export function EventFormFields({
  idPrefix,
  values,
  onChange,
}: EventFormFieldsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <label
          htmlFor={`${idPrefix}-code`}
          className="block text-xs font-medium text-zinc-300"
        >
          Event Code
        </label>
        <input
          id={`${idPrefix}-code`}
          type="text"
          value={values.eventCode}
          onChange={(e) => onChange('eventCode', e.target.value)}
          placeholder="e.g. EVT-2026"
          className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-primary focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-name`}
          className="block text-xs font-medium text-zinc-300"
        >
          Event Name
        </label>
        <input
          id={`${idPrefix}-name`}
          type="text"
          value={values.name}
          onChange={(e) => onChange('name', e.target.value)}
          placeholder="e.g. Midnight Symphony"
          className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-primary focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-venue`}
          className="block text-xs font-medium text-zinc-300"
        >
          Venue
        </label>
        <input
          id={`${idPrefix}-venue`}
          type="text"
          value={values.venue}
          onChange={(e) => onChange('venue', e.target.value)}
          placeholder="e.g. Royal Concert Hall"
          className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-primary focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label
            htmlFor={`${idPrefix}-date`}
            className="block text-xs font-medium text-zinc-300"
          >
            Event Date
          </label>
          <DatePicker
            id={`${idPrefix}-date`}
            value={values.date}
            onChange={(nextDate) => onChange('date', nextDate)}
            placeholder="Pick date"
            className="mt-1.5"
          />
        </div>
        <div>
          <label
            htmlFor={`${idPrefix}-time`}
            className="block text-xs font-medium text-zinc-300"
          >
            Start Time
          </label>
          <input
            id={`${idPrefix}-time`}
            type="time"
            value={values.time}
            onChange={(e) => onChange('time', e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white focus:border-primary focus:outline-none [color-scheme:dark]"
          />
        </div>
      </div>

      <div className="sm:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor={`${idPrefix}-category`}
            className="block text-xs font-medium text-zinc-300"
          >
            Category
          </label>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => onChange('category', cat)}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition cursor-pointer ${
                  values.category === cat
                    ? 'bg-primary text-white'
                    : 'border border-white/10 bg-black/40 text-zinc-300 hover:border-primary/40 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
        <input
          id={`${idPrefix}-category`}
          type="text"
          value={values.category}
          onChange={(e) => onChange('category', e.target.value)}
          placeholder="Concert, Conference, Sports, Theatre..."
          className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-primary focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-price`}
          className="block text-xs font-medium text-zinc-300"
        >
          Ticket Price ($)
        </label>
        <input
          id={`${idPrefix}-price`}
          type="number"
          min={0}
          step="0.01"
          value={values.ticketPrice}
          onChange={(e) => onChange('ticketPrice', e.target.value)}
          placeholder="49.99"
          className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-primary focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-seats`}
          className="block text-xs font-medium text-zinc-300"
        >
          Seats Available
        </label>
        <input
          id={`${idPrefix}-seats`}
          type="number"
          min={0}
          step={1}
          value={values.seatsAvailable}
          onChange={(e) => onChange('seatsAvailable', e.target.value)}
          placeholder="150"
          className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-primary focus:outline-none"
        />
      </div>
    </div>
  );
}
