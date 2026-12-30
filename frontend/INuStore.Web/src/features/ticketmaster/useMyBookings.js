import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/features/auth/sessionStore.js";
import { ticketingKeys } from "@/lib/ticketing.js";
import { getMyBookings } from "./api.js";

function refreshDelay({ state }) {
  const bookings = state.data?.items ?? [];
  // The payment result arrives a few seconds after the customer pays.
  if (bookings.some(({ paymentStatus }) => paymentStatus === "Pending"))
    return 1500;
  // The API stops returning a held booking once it expires.
  if (bookings.some(({ status }) => status === "Pending")) return 4000;
  return false;
}

export function useMyBookings() {
  const accountId = useAuthStore((state) => state.session?.account.id);
  return useQuery({
    queryKey: [...ticketingKeys(accountId), "myBookings"],
    queryFn: getMyBookings,
    staleTime: 0,
    refetchInterval: refreshDelay,
    refetchOnWindowFocus: true,
  });
}
