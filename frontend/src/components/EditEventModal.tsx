import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, Save, X } from 'lucide-react';
import { ApiError, apiClient } from '@/api/client';
import {
  EventFormFields,
  splitIsoToDateAndTime,
  validateAndBuildEventPayload,
  type EventFormValues,
} from '@/components/EventFormFields';
import type { EventItem } from '@/types/api';

interface EditEventModalProps {
  event: EventItem;
  token: string;
  onClose: () => void;
  onUpdated: (updated: EventItem) => void;
}

export function EditEventModal({
  event,
  token,
  onClose,
  onUpdated,
}: EditEventModalProps) {
  const [values, setValues] = useState<EventFormValues>(() => {
    const { date, time } = splitIsoToDateAndTime(event.dateTime);
    return {
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      date,
      time,
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    };
  });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSubmitting, onClose]);

  const handleFieldChange = (field: keyof EventFormValues, value: string) => {
    setError(null);
    setValues((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const { payload, error: validationError } =
      validateAndBuildEventPayload(values);
    if (validationError || !payload) {
      setError(validationError ?? 'Invalid event fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = await apiClient.updateEvent(token, event.id, payload);
      onUpdated(updated);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to update event. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-event-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-xl rounded-2xl border border-white/15 bg-zinc-950/95 p-6 shadow-[0_25px_90px_rgba(0,0,0,0.85)]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              Update Event
            </p>
            <h2
              id="edit-event-title"
              className="mt-1 font-instrument text-3xl tracking-tight text-white"
            >
              Edit {event.name}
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
          <EventFormFields
            idPrefix="edit-event"
            values={values}
            onChange={handleFieldChange}
          />

          <div className="flex items-center gap-3 pt-2">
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
              disabled={isSubmitting}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-[0_6px_20px_rgba(123,57,252,0.4)] hover:bg-[#6a28eb] disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>{isSubmitting ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

