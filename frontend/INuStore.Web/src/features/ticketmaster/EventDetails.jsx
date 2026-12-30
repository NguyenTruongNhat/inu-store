import { CalendarDays, MapPin } from "lucide-react";
import { formatDate } from "@/lib/display.js";

export default function EventDetails({ startsAtUtc, location }) {
  return (
    <div className="grid gap-1 text-sm text-muted-foreground">
      <p className="flex items-center gap-2">
        <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
        {formatDate(startsAtUtc)}
      </p>
      <p className="flex items-center gap-2">
        <MapPin className="size-4 shrink-0" aria-hidden="true" />
        {location}
      </p>
    </div>
  );
}
