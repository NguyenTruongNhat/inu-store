export default function VenueSeatMap({ seats }) {
  const rows = new Map();
  for (const seat of seats) {
    if (!rows.has(seat.row)) rows.set(seat.row, []);
    rows.get(seat.row).push(seat);
  }

  return (
    <div
      role="region"
      aria-label="Seat map"
      tabIndex={0}
      className="overflow-x-auto pb-2"
    >
      <div className="mx-auto flex w-max min-w-full flex-col items-center gap-2">
        <p className="mb-2 w-full rounded-lg border bg-muted px-3 py-2 text-center text-xs font-medium text-muted-foreground">
          Stage
        </p>
        {[...rows].map(([row, rowSeats]) => (
          <div key={row} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="w-5 text-xs font-medium text-muted-foreground"
            >
              {row}
            </span>
            <ul aria-label={"Row " + row} className="flex gap-1.5">
              {rowSeats.map((seat) => (
                <li
                  key={seat.id}
                  className="grid h-8 w-10 place-items-center rounded-md border bg-background text-xs tabular-nums"
                >
                  {seat.row}
                  {seat.number}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
