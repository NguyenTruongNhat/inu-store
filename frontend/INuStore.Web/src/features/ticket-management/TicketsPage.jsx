import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { EmptyState, PageHeading } from "@/components/ConsolePage.jsx";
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
import { ticketingKeys } from "@/lib/ticketing.js";
import { formatPrice } from "@/lib/display.js";
import {
  FilterSelect,
  Pager,
  QueryState,
  SearchForm,
  StatusBadge,
} from "@/components/ListControls.jsx";
import { useListParams } from "@/hooks/use-list-params.js";
import { getEvents, getTickets, updateTicketPrice } from "./api.js";
import TicketPriceEditor from "./TicketPriceEditor.jsx";

const statusOptions = ["Available", "Held", "Booked"].map((value) => ({
  value,
  label: value,
}));

function TicketTable({ tickets, onChangePrice }) {
  return (
    <Table scrollLabel="Tickets table" className="min-w-[40rem]">
      <TableHeader>
        <TableRow>
          <TableHead>Event</TableHead>
          <TableHead>Seat</TableHead>
          <TableHead className="text-right">Price</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {tickets.map((ticket) => (
          <TableRow key={ticket.id}>
            <TableCell className="max-w-64 whitespace-normal wrap-anywhere">
              {ticket.eventName}
            </TableCell>
            <TableCell className="font-medium">{ticket.seat}</TableCell>
            <TableCell className="text-right tabular-nums">
              {formatPrice(ticket.price)}
            </TableCell>
            <TableCell>
              <StatusBadge status={ticket.status} />
            </TableCell>
            <TableCell className="text-right">
              <Button
                size="sm"
                variant="outline"
                disabled={ticket.status !== "Available"}
                onClick={() => onChangePrice(ticket)}
              >
                Change price
                <span className="sr-only"> for seat {ticket.seat}</span>
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default function TicketsPage() {
  const accountId = useAuthStore((state) => state.session?.account.id);
  const keys = ticketingKeys(accountId);
  const client = useQueryClient();
  const returnFocus = useRef(null);
  const [editing, setEditing] = useState(null);
  const { page, getFilter, setFilter, setPage } = useListParams();
  const filters = {
    page,
    eventId: getFilter("eventId"),
    status: getFilter("status"),
    seat: getFilter("seat"),
  };
  const list = useQuery({
    queryKey: [...keys, "tickets", filters],
    queryFn: ({ signal }) => getTickets(filters, { signal }),
    placeholderData: keepPreviousData,
    // Held seats become available again when their booking expires.
    staleTime: 0,
    refetchInterval: 15_000,
    retry: false,
  });
  const eventList = useQuery({
    queryKey: [...keys, "events"],
    queryFn: getEvents,
    retry: false,
  });

  async function savePrice(ticketId, values) {
    await updateTicketPrice(ticketId, values);
    toast.success("Ticket price updated.");
    setEditing(null);
    await client.invalidateQueries({ queryKey: keys });
  }

  return (
    <>
      <PageHeading
        title="Tickets"
        description="Check seat availability and change prices."
      />
      <Card className="min-w-0">
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <SearchForm
              label="Find a seat"
              placeholder="For example: A5"
              value={filters.seat}
              onSearch={(value) => setFilter("seat", value)}
            />
            <FilterSelect
              label="Event"
              allLabel="All events"
              value={filters.eventId}
              options={(eventList.data ?? []).map(({ id, name }) => ({
                value: String(id),
                label: name,
              }))}
              onChange={(value) => setFilter("eventId", value)}
            />
            <FilterSelect
              label="Status"
              allLabel="All statuses"
              value={filters.status}
              options={statusOptions}
              onChange={(value) => setFilter("status", value)}
            />
          </div>
          <QueryState query={list} label="tickets">
            {list.data?.totalCount ? (
              <TicketTable
                tickets={list.data.items}
                onChangePrice={setEditing}
              />
            ) : (
              <EmptyState>No tickets match your filters.</EmptyState>
            )}
            {list.data && (
              <Pager
                page={page}
                data={list.data}
                label="tickets"
                onChange={setPage}
              />
            )}
          </QueryState>
        </CardContent>
      </Card>
      {editing && (
        <TicketPriceEditor
          ticket={editing}
          returnFocus={returnFocus}
          onSave={savePrice}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
