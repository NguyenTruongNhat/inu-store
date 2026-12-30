import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { ConfirmAction } from "@/components/ConsoleOverlays.jsx";
import { PageHeading } from "@/components/ConsolePage.jsx";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { ticketingError, ticketingKeys } from "@/lib/ticketing.js";
import { DetailList, QueryState } from "@/components/ListControls.jsx";
import { deleteVenue, getVenueById, updateVenue } from "./api.js";
import VenueEditor from "./VenueEditor.jsx";
import VenueSeatMap from "./VenueSeatMap.jsx";

const listPath = "/ticketing/venues";

export default function VenueDetailPage() {
  const venueId = Number(useParams().venueId);
  const navigate = useNavigate();
  const location = useLocation();
  const accountId = useAuthStore((state) => state.session?.account.id);
  const keys = ticketingKeys(accountId);
  const client = useQueryClient();
  const returnFocus = useRef(null);
  const [mode, setMode] = useState(null);
  // Return to the list with the search the user came from.
  const listUrl = listPath + (location.state?.listSearch ?? "");
  const detail = useQuery({
    queryKey: [...keys, "venue", venueId],
    queryFn: ({ signal }) => getVenueById(venueId, { signal }),
    retry: false,
  });
  const removal = useMutation({
    mutationFn: deleteVenue,
    onSuccess: async () => {
      toast.success("Venue deleted.");
      // Refresh only the list because this venue can no longer be loaded.
      await client.invalidateQueries({ queryKey: [...keys, "venues"] });
      navigate(listUrl, { replace: true });
    },
  });
  const venue = detail.data;
  const rowCount = new Set(venue?.seats.map(({ row }) => row)).size;

  async function save(values) {
    await updateVenue(venueId, values);
    toast.success("Venue updated.");
    setMode(null);
    await client.invalidateQueries({ queryKey: keys });
  }

  return (
    <>
      <PageHeading
        title={venue?.name ?? "Venue details"}
        description="Review the venue and its seats."
        action={
          venue && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setMode("edit")}>
                Edit venue
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  removal.reset();
                  setMode("delete");
                }}
              >
                Delete venue
              </Button>
            </div>
          )
        }
      >
        <Link
          className="w-fit text-sm underline underline-offset-4"
          to={listUrl}
        >
          Back to venues
        </Link>
      </PageHeading>
      <QueryState query={detail} label="venue">
        {venue && (
          <>
            <Card>
              <CardHeader>
                <CardTitle>
                  <h2>Venue details</h2>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <DetailList
                  items={[
                    ["City", venue.city],
                    ["Address", venue.address],
                    [
                      "Seats",
                      `${venue.seatCount} in ${rowCount} ${rowCount === 1 ? "row" : "rows"}`,
                    ],
                  ]}
                />
              </CardContent>
            </Card>
            <Card className="min-w-0">
              <CardHeader>
                <CardTitle>
                  <h2>Seats</h2>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <VenueSeatMap seats={venue.seats} />
              </CardContent>
            </Card>
          </>
        )}
      </QueryState>
      {mode === "edit" && venue && (
        <VenueEditor
          venue={venue}
          returnFocus={returnFocus}
          onSave={save}
          onClose={() => setMode(null)}
        />
      )}
      {mode === "delete" && venue && (
        <ConfirmAction
          title="Delete venue"
          returnFocus={returnFocus}
          danger
          pending={removal.isPending}
          error={removal.isError && ticketingError(removal.error)}
          confirmLabel={removal.isPending ? "Deleting…" : "Delete venue"}
          onClose={() => setMode(null)}
          onConfirm={() => removal.mutate(venueId)}
        >
          <p>
            Delete <strong>{venue.name}</strong> and its {venue.seatCount}{" "}
            seats?
          </p>
        </ConfirmAction>
      )}
    </>
  );
}
