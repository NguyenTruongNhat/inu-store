import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { toast } from "sonner";
import {
  CreateButton,
  EmptyState,
  PageHeading,
} from "@/components/ConsolePage.jsx";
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
import { createVenue, getVenues, ticketingKeys } from "./api.js";
import { sampleDataNote } from "./display.js";
import { QueryState, SearchForm } from "./ListControls.jsx";
import { useListParams } from "./useListParams.js";
import VenueEditor from "./VenueEditor.jsx";

function VenueTable({ venues }) {
  const { search } = useLocation();
  return (
    <Table scrollLabel="Venues table" className="min-w-[40rem]">
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>City</TableHead>
          <TableHead>Address</TableHead>
          <TableHead className="text-right">Seats</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {venues.map((venue) => (
          <TableRow key={venue.id}>
            <TableCell className="max-w-64 whitespace-normal wrap-anywhere">
              <Link
                className="font-medium underline underline-offset-4"
                to={"/ticketing/venues/" + venue.id}
                state={{ listSearch: search }}
              >
                {venue.name}
              </Link>
            </TableCell>
            <TableCell>{venue.city}</TableCell>
            <TableCell className="max-w-72 whitespace-normal wrap-anywhere text-muted-foreground">
              {venue.address}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {venue.seatCount}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default function VenuesPage() {
  const accountId = useAuthStore((state) => state.session?.account.id);
  const keys = ticketingKeys(accountId);
  const client = useQueryClient();
  const returnFocus = useRef(null);
  const [creating, setCreating] = useState(false);
  const { getFilter, setFilter } = useListParams();
  const search = getFilter("search");
  const list = useQuery({
    queryKey: [...keys, "venues"],
    queryFn: getVenues,
    retry: false,
  });
  const text = search.toLowerCase();
  const venues = (list.data ?? []).filter(
    ({ name, city }) =>
      name.toLowerCase().includes(text) || city.toLowerCase().includes(text),
  );

  async function save(values) {
    await createVenue(values);
    toast.success("Venue created.");
    setCreating(false);
    await client.invalidateQueries({ queryKey: keys });
  }

  return (
    <>
      <PageHeading
        title="Venues"
        description={"Manage venues and their seats. " + sampleDataNote}
        action={
          <CreateButton onClick={() => setCreating(true)}>
            Create venue
          </CreateButton>
        }
      />
      <Card className="min-w-0">
        <CardContent className="flex flex-col gap-4">
          <SearchForm
            label="Search venues"
            placeholder="Name or city"
            value={search}
            onSearch={(value) => setFilter("search", value)}
          />
          <QueryState query={list} label="venues">
            {venues.length ? (
              <VenueTable venues={venues} />
            ) : (
              <EmptyState>
                {search
                  ? "No venues match your search."
                  : "No venues to display."}
              </EmptyState>
            )}
            <p className="text-sm text-muted-foreground" role="status">
              {venues.length} venues
            </p>
          </QueryState>
        </CardContent>
      </Card>
      {creating && (
        <VenueEditor
          returnFocus={returnFocus}
          onSave={save}
          onClose={() => setCreating(false)}
        />
      )}
    </>
  );
}
