import { useState } from 'react';
import { Clock, MapPin, Ticket, Users } from 'lucide-react';
import { motion } from 'motion/react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { formatPrice } from '@/lib/utils';
import type { EventItem } from '@/types/api';

function getCategoryCoverUrl(category: string): string {
  const lower = category.toLowerCase();
  if (lower.includes('concert') || lower.includes('music')) {
    return 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=900&q=80';
  }
  if (lower.includes('conference') || lower.includes('tech')) {
    return 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80';
  }
  if (lower.includes('sport')) {
    return 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=900&q=80';
  }
  if (
    lower.includes('theatre') ||
    lower.includes('theater') ||
    lower.includes('comedy')
  ) {
    return 'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=900&q=80';
  }
  return 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=80';
}

interface EventCard24Props {
  event: EventItem;
  index?: number;
  onBook: (event: EventItem) => void;
}

export function EventCard24({ event, index = 0, onBook }: EventCard24Props) {
  const [imageError, setImageError] = useState(false);

  const eventDate = new Date(event.dateTime);
  const monthBadge = eventDate
    .toLocaleString(undefined, { month: 'short' })
    .toUpperCase();
  const dayBadge = String(eventDate.getDate()).padStart(2, '0');
  const formattedTime = eventDate.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const isStarted = eventDate <= new Date();
  const isSoldOut = event.seatsAvailable === 0;
  const isDisabled = isStarted || isSoldOut;
  const ctaLabel = isStarted
    ? 'Event Started'
    : isSoldOut
      ? 'Sold Out'
      : 'Book';

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.25) }}
      className="h-full"
    >
      <Card className="group flex h-full flex-col overflow-hidden transition duration-300 hover:border-primary/45 hover:shadow-[0_18px_50px_rgba(123,57,252,0.18)]">
        {/* Cover Image + Floating Date Badge */}
        <div className="relative h-44 w-full overflow-hidden bg-[radial-gradient(circle_at_top_right,_rgba(123,57,252,0.45),_#121218_75%)]">
          {!imageError ? (
            <img
              src={getCategoryCoverUrl(event.category)}
              alt={`${event.name} cover`}
              onError={() => setImageError(true)}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Ticket className="h-12 w-12 text-primary/40" />
            </div>
          )}

          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/25 to-black/30"
          />

          {/* Floating top-left MONTH / DAY badge */}
          <div className="absolute top-3 left-3 flex flex-col items-center rounded-xl border border-white/20 bg-black/75 px-2.5 py-1.5 text-center backdrop-blur-md">
            <span className="text-[10px] font-bold tracking-wider text-primary">
              {monthBadge}
            </span>
            <span className="font-cabin text-base font-bold leading-none text-white">
              {dayBadge}
            </span>
          </div>

          {/* Top-right eventCode + category pill */}
          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            <Badge
              variant="outline"
              className="rounded-md bg-black/70 font-mono text-[10px] backdrop-blur-md"
            >
              {event.eventCode}
            </Badge>
            <Badge className="bg-primary/80 text-white border-primary/60 backdrop-blur-md">
              {event.category}
            </Badge>
          </div>
        </div>

        {/* Body */}
        <CardContent className="flex-1 pt-5">
          <h2 className="font-instrument text-3xl leading-tight tracking-tight text-white">
            {event.name}
          </h2>

          <div className="mt-4 space-y-2 text-xs text-zinc-300">
            <div className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span>{formattedTime}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="truncate">{event.venue}</span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span>
                <strong className="text-white">{event.seatsAvailable}</strong>{' '}
                {event.seatsAvailable === 1 ? 'seat' : 'seats'} available
              </span>
            </div>
          </div>
        </CardContent>

        <Separator />

        {/* Footer Price + Spring CTA */}
        <CardFooter className="justify-between pt-4">
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Ticket Price
            </span>
            <span className="font-cabin text-xl font-bold text-white">
              {formatPrice(event.ticketPrice)}
            </span>
          </div>

          <motion.button
            type="button"
            disabled={isDisabled}
            onClick={() => onBook(event)}
            whileHover={isDisabled ? undefined : { scale: 1.03 }}
            whileTap={isDisabled ? undefined : { scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            className={
              isDisabled
                ? 'inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-zinc-800/80 px-4 py-2 text-sm font-semibold text-zinc-400 cursor-not-allowed'
                : 'inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-[0_6px_20px_rgba(123,57,252,0.4)] hover:bg-[#6a28eb] cursor-pointer'
            }
          >
            <Ticket className="h-4 w-4" />
            <span>{ctaLabel}</span>
          </motion.button>
        </CardFooter>
      </Card>
    </motion.div>
  );
}

