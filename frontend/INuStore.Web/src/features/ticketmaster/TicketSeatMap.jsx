import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const seatStyles = {
  Available: "border-border bg-background text-foreground hover:bg-muted",
  Selected:
    "border-primary bg-primary text-primary-foreground hover:bg-primary/80",
  Yours: "border-2 border-primary bg-muted text-foreground dark:border-primary",
  Held: "border-border border-dashed bg-muted text-muted-foreground",
  Sold: "border-border bg-muted text-muted-foreground line-through",
};

const seatLabels = {
  Available: "Available",
  Selected: "Selected",
  Yours: "Your hold",
  Held: "Held",
  Sold: "Sold",
};

function groupByRow(seats) {
  const rows = new Map();
  for (const seat of seats) {
    if (!rows.has(seat.row)) rows.set(seat.row, []);
    rows.get(seat.row).push(seat);
  }
  return [...rows];
}

export default function TicketSeatMap({
  seats,
  selectedTicketId,
  yourTicketIds,
  disabled,
  onSelect,
}) {
  function displayStatus({ ticketId, status }) {
    if (status === "Held" && yourTicketIds.includes(ticketId)) return "Yours";
    if (status === "Available" && ticketId === selectedTicketId)
      return "Selected";
    return status;
  }

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>
          <h2>Seat map</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="grid min-w-0 gap-4">
        <div className="overflow-x-auto pb-1">
          <div className="mx-auto flex w-max min-w-full flex-col items-center gap-2 px-1 pb-1">
            <p className="mb-2 w-full rounded-lg border bg-muted px-3 py-2 text-center text-xs font-medium text-muted-foreground">
              Stage
            </p>
            {groupByRow(seats).map(([row, rowSeats]) => (
              <div
                key={row}
                role="group"
                aria-label={"Row " + row}
                className="flex items-center gap-1.5"
              >
                <span
                  aria-hidden="true"
                  className="w-5 text-xs text-muted-foreground"
                >
                  {row}
                </span>
                {rowSeats.map((seat) => {
                  const status = displayStatus(seat);
                  const name = seat.row + seat.number;
                  return (
                    <Button
                      key={seat.ticketId}
                      type="button"
                      variant={status === "Selected" ? "default" : "outline"}
                      className={cn(
                        "h-9 w-11 px-0 text-xs disabled:opacity-80",
                        seatStyles[status],
                      )}
                      aria-label={`Seat ${name}, ${seatLabels[status].toLowerCase()}`}
                      aria-pressed={status === "Selected"}
                      disabled={disabled || seat.status !== "Available"}
                      onClick={() => onSelect(seat.ticketId)}
                    >
                      {name}
                    </Button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <ul className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
          {Object.entries(seatLabels).map(([status, label]) => (
            <li key={status} className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={cn("size-3 rounded-sm border", seatStyles[status])}
              />
              {label}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
