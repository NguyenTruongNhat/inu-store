import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { ConfirmAction, EditorSheet } from "@/components/ConsoleOverlays.jsx";
import {
  CreateButton,
  EmptyState,
  PageHeading,
} from "@/components/ConsolePage.jsx";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { ticketingError, ticketingKeys } from "@/lib/ticketing.js";
import { formatDate } from "@/lib/display.js";
import {
  DetailList,
  FilterSelect,
  QueryState,
  SearchForm,
} from "@/components/ListControls.jsx";
import { useListParams } from "@/hooks/use-list-params.js";
import {
  createEvent,
  deleteEvent,
  getEvents,
  getPerformers,
  getVenues,
  updateEvent,
} from "./api.js";
import EventEditor from "./EventEditor.jsx";
import { eventCategories } from "./eventSchema.js";

function EventTable({ events, onSelect }) {
  return (
    <Table scrollLabel="Events table" className="min-w-[60rem]">
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Category</TableHead>
          <TableHead>Venue</TableHead>
          <TableHead>Performer</TableHead>
          <TableHead>Starts at</TableHead>
          <TableHead className="text-right">Booked</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {events.map((event) => (
          <TableRow key={event.id}>
            <TableCell className="max-w-64 whitespace-normal wrap-anywhere">
              <Button
                variant="link"
                size="sm"
                className="h-auto justify-start px-0 text-left whitespace-normal"
                onClick={() => onSelect(event)}
              >
                {event.name}
              </Button>
            </TableCell>
            <TableCell>
              <Badge variant="outline">{event.category}</Badge>
            </TableCell>
            <TableCell className="max-w-52 whitespace-normal wrap-anywhere">
              {event.venueName}
            </TableCell>
            <TableCell className="max-w-52 whitespace-normal wrap-anywhere">
              {event.performerName}
            </TableCell>
            <TableCell>{formatDate(event.startsAtUtc)}</TableCell>
            <TableCell className="text-right tabular-nums">
              {event.bookedCount} / {event.ticketCount}
            </TableCell>
            <TableCell className="text-right">
              <Button size="sm" variant="outline" asChild>
                <Link to={"/ticketing/tickets?eventId=" + event.id}>
                  View tickets<span className="sr-only"> for {event.name}</span>
                </Link>
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default function EventsPage() {
  const accountId = useAuthStore((state) => state.session?.account.id);
  const keys = ticketingKeys(accountId);
  const client = useQueryClient();
  const returnFocus = useRef(null);
  const [panel, setPanel] = useState(null);
  const { getFilter, setFilter } = useListParams();
  const search = getFilter("search");
  const category = getFilter("category");
  const venueId = getFilter("venueId");
  const list = useQuery({
    queryKey: [...keys, "events"],
    queryFn: getEvents,
    retry: false,
  });
  const venueList = useQuery({
    queryKey: [...keys, "venues"],
    queryFn: getVenues,
    retry: false,
  });
  const performerList = useQuery({
    queryKey: [...keys, "performers"],
    queryFn: getPerformers,
    retry: false,
  });
  const removal = useMutation({
    mutationFn: deleteEvent,
    onSuccess: async () => {
      toast.success("Event deleted.");
      // Refresh first so focus does not return to a row that is removed.
      await client.invalidateQueries({ queryKey: keys });
      setPanel(null);
    },
  });
  const event = panel?.event;
  // The form needs both lists before it can show its options.
  const optionsQuery = venueList.isSuccess ? performerList : venueList;
  const events = (list.data ?? []).filter(
    (item) =>
      item.name.toLowerCase().includes(search.toLowerCase()) &&
      (!category || item.category === category) &&
      (!venueId || String(item.venueId) === venueId),
  );

  function show(mode) {
    removal.reset();
    setPanel({ mode, event });
  }
  function closeEditor() {
    if (event) show("view");
    else setPanel(null);
  }
  async function save(values) {
    if (event) await updateEvent(event.id, values);
    else await createEvent(values);
    toast.success(event ? "Event updated." : "Event created.");
    setPanel(null);
    await client.invalidateQueries({ queryKey: keys });
  }

  return (
    <>
      <PageHeading
        title="Events"
        description="Schedule events and create tickets."
        action={
          <CreateButton onClick={() => setPanel({ mode: "edit" })}>
            Create event
          </CreateButton>
        }
      />
      <Card className="min-w-0">
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <SearchForm
              label="Search events"
              placeholder="Event name"
              value={search}
              onSearch={(value) => setFilter("search", value)}
            />
            <FilterSelect
              label="Category"
              allLabel="All categories"
              value={category}
              options={eventCategories.map((value) => ({
                value,
                label: value,
              }))}
              onChange={(value) => setFilter("category", value)}
            />
            <FilterSelect
              label="Venue"
              allLabel="All venues"
              value={venueId}
              options={(venueList.data ?? []).map(({ id, name }) => ({
                value: String(id),
                label: name,
              }))}
              onChange={(value) => setFilter("venueId", value)}
            />
          </div>
          <QueryState query={list} label="events">
            {events.length ? (
              <EventTable
                events={events}
                onSelect={(selected) =>
                  setPanel({ mode: "view", event: selected })
                }
              />
            ) : (
              <EmptyState>
                {search || category || venueId
                  ? "No events match your filters."
                  : "No events to display."}
              </EmptyState>
            )}
            <p className="text-sm text-muted-foreground" role="status">
              {events.length} events
            </p>
          </QueryState>
        </CardContent>
      </Card>
      {panel?.mode === "view" && (
        <EditorSheet
          title="Event details"
          returnFocus={returnFocus}
          onClose={() => setPanel(null)}
        >
          <DetailList
            items={[
              ["Name", event.name],
              ["Category", event.category],
              ["Venue", event.venueName],
              ["Performer", event.performerName],
              ["Starts at", formatDate(event.startsAtUtc)],
              [
                "Tickets",
                `${event.bookedCount} of ${event.ticketCount} booked`,
              ],
              ["Description", event.description || "No description"],
            ]}
          />
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => show("edit")}>Edit event</Button>
            <Button variant="outline" asChild>
              <Link to={"/ticketing/tickets?eventId=" + event.id}>
                View tickets
              </Link>
            </Button>
            <Button variant="destructive" onClick={() => show("delete")}>
              Delete event
            </Button>
          </div>
        </EditorSheet>
      )}
      {panel?.mode === "edit" &&
        (venueList.isSuccess && performerList.isSuccess ? (
          <EventEditor
            event={event}
            venues={venueList.data}
            performers={performerList.data}
            returnFocus={returnFocus}
            onSave={save}
            onClose={closeEditor}
          />
        ) : (
          <EditorSheet
            title={event ? "Edit event" : "Create event"}
            returnFocus={returnFocus}
            onClose={closeEditor}
          >
            <QueryState query={optionsQuery} label="form options" />
          </EditorSheet>
        ))}
      {panel?.mode === "delete" && (
        <ConfirmAction
          title="Delete event"
          returnFocus={returnFocus}
          danger
          pending={removal.isPending}
          error={removal.isError && ticketingError(removal.error)}
          confirmLabel={removal.isPending ? "Deleting…" : "Delete event"}
          onClose={() => show("view")}
          onConfirm={() => removal.mutate(event.id)}
        >
          <p>
            Delete <strong>{event.name}</strong> and its {event.ticketCount}{" "}
            tickets?
          </p>
        </ConfirmAction>
      )}
    </>
  );
}
