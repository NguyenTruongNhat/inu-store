import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Ticket } from "lucide-react";
import { Link } from "react-router";
import { EmptyState, PageHeading } from "@/components/ConsolePage.jsx";
import {
  FilterSelect,
  Pager,
  QueryState,
  SearchForm,
} from "@/components/ListControls.jsx";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { eventCategories } from "@/features/ticket-management/eventSchema.js";
import { useListParams } from "@/hooks/use-list-params.js";
import { formatPrice } from "@/lib/display.js";
import { ticketingKeys } from "@/lib/ticketing.js";
import { searchEvents } from "./api.js";
import EventDetails from "./EventDetails.jsx";

const categoryOptions = eventCategories.map((value) => ({
  value,
  label: value,
}));

function EventCard({ event }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <Badge variant="secondary">{event.category}</Badge>
        <CardTitle className="mt-2 wrap-anywhere">
          <h2>{event.name}</h2>
        </CardTitle>
        <CardDescription>{event.performerName}</CardDescription>
      </CardHeader>
      <CardContent>
        <EventDetails
          startsAtUtc={event.startsAtUtc}
          location={`${event.venueName}, ${event.city}`}
        />
      </CardContent>
      <CardFooter className="mt-auto flex-wrap justify-between gap-2">
        <span className="font-medium">
          {event.minPrice === null
            ? "No tickets"
            : "From " + formatPrice(event.minPrice)}
        </span>
        <Button asChild>
          <Link to={"/ticketmaster/events/" + event.id}>
            View seats<span className="sr-only"> for {event.name}</span>
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}

export default function EventCatalogPage() {
  const accountId = useAuthStore((state) => state.session?.account.id);
  const { page, getFilter, setFilter, setPage } = useListParams();
  const filters = {
    page,
    term: getFilter("term"),
    category: getFilter("category"),
  };
  const list = useQuery({
    queryKey: [...ticketingKeys(accountId), "catalog", filters],
    queryFn: ({ signal }) => searchEvents(filters, { signal }),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <PageHeading
        title="TicketMaster"
        description="Find an event and book your seat."
        action={
          <Button asChild variant="outline">
            <Link to="/ticketmaster/bookings">
              <Ticket data-icon="inline-start" aria-hidden="true" />
              My bookings
            </Link>
          </Button>
        }
      />
      <div className="flex flex-wrap items-end gap-3">
        <SearchForm
          label="Search events"
          placeholder="Event or performer"
          value={filters.term}
          onSearch={(value) => setFilter("term", value)}
        />
        <FilterSelect
          label="Category"
          allLabel="All categories"
          value={filters.category}
          options={categoryOptions}
          onChange={(value) => setFilter("category", value)}
        />
      </div>
      <QueryState query={list} label="events">
        {list.data?.totalCount ? (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {list.data.items.map((event) => (
              <li key={event.id}>
                <EventCard event={event} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState>No upcoming events match your search.</EmptyState>
        )}
        {list.data && (
          <Pager
            page={page}
            data={list.data}
            label="events"
            onChange={setPage}
          />
        )}
      </QueryState>
    </>
  );
}
