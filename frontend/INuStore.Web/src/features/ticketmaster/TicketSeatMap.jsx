import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { seatRows } from "./mockData.js";

const seatStyles = {
  available: "border-border bg-background text-foreground hover:bg-muted",
  selected:
    "border-primary bg-primary text-primary-foreground hover:bg-primary/80",
  held: "border-border border-dashed bg-muted text-muted-foreground",
  sold: "border-border bg-muted text-muted-foreground line-through",
};

const seatLabels = {
  available: "Còn trống",
  selected: "Đang chọn",
  held: "Đang giữ",
  sold: "Đã bán",
};

export default function TicketSeatMap({ statuses, selectedSeat, onSelect }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h3>Sơ đồ ghế</h3>
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="overflow-x-auto pb-1">
          <div className="mx-auto grid min-w-76 max-w-lg gap-2 px-1 pb-1">
            <p className="mb-2 rounded-lg border bg-muted px-3 py-2 text-center text-xs font-medium text-muted-foreground">
              Sân khấu
            </p>
            {seatRows.map(({ row, seats }) => (
              <div
                key={row}
                className="grid grid-cols-[1rem_repeat(8,minmax(0,1fr))] items-center gap-1 sm:gap-2"
              >
                <span
                  aria-hidden="true"
                  className="text-xs text-muted-foreground"
                >
                  {row}
                </span>
                {seats.map((seat) => {
                  const isSelected = seat === selectedSeat;
                  const status = isSelected ? "selected" : statuses[seat];
                  return (
                    <Button
                      key={seat}
                      type="button"
                      variant="outline"
                      className={cn(
                        "h-9 w-full min-w-0 px-0 text-xs disabled:opacity-80",
                        seatStyles[status],
                      )}
                      aria-label={`Ghế ${seat}, ${seatLabels[status].toLowerCase()}`}
                      aria-pressed={isSelected}
                      disabled={status === "held" || status === "sold"}
                      onClick={() => onSelect(seat)}
                    >
                      {seat}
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
