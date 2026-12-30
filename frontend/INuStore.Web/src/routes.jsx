import { RotateCw } from "lucide-react";
import { lazy, Suspense } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router";
import { AccessDenied } from "@/components/ConsolePage.jsx";
import { Button } from "@/components/ui/button";
import { checkSession, useSessionStatus } from "@/features/auth/session.js";
import { selectIsAdmin, useAuthStore } from "@/features/auth/sessionStore.js";
import OverviewPage from "./features/overview/OverviewPage.jsx";

const ConsoleLayout = lazy(() => import("./layout/ConsoleLayout.jsx"));
const LoginPage = lazy(() => import("./features/auth/LoginPage.jsx"));
const RegisterPage = lazy(() => import("./features/auth/RegisterPage.jsx"));
const ProfilePage = lazy(() => import("./features/auth/ProfilePage.jsx"));
const UsersPage = lazy(() => import("./features/users/UsersPage.jsx"));
const UserDetailPage = lazy(
  () => import("./features/users/UserDetailPage.jsx"),
);
const RolePage = lazy(() => import("./features/roles/RolePage.jsx"));
const PermissionPage = lazy(
  () => import("./features/permissions/PermissionPage.jsx"),
);
const ParameterPage = lazy(
  () => import("./features/parameters/ParameterPage.jsx"),
);
const NotificationsPage = lazy(
  () => import("./features/notifications/NotificationsPage.jsx"),
);
const NotificationDetailPage = lazy(
  () => import("./features/notifications/NotificationDetailPage.jsx"),
);
const FilesPage = lazy(() => import("./features/files/FilesPage.jsx"));
const EventCatalogPage = lazy(
  () => import("./features/ticketmaster/EventCatalogPage.jsx"),
);
const EventSeatsPage = lazy(
  () => import("./features/ticketmaster/EventSeatsPage.jsx"),
);
const CheckoutPage = lazy(
  () => import("./features/ticketmaster/CheckoutPage.jsx"),
);
const MyBookingsPage = lazy(
  () => import("./features/ticketmaster/MyBookingsPage.jsx"),
);
const VenuesPage = lazy(
  () => import("./features/ticket-management/VenuesPage.jsx"),
);
const VenueDetailPage = lazy(
  () => import("./features/ticket-management/VenueDetailPage.jsx"),
);
const EventsPage = lazy(
  () => import("./features/ticket-management/EventsPage.jsx"),
);
const TicketsPage = lazy(
  () => import("./features/ticket-management/TicketsPage.jsx"),
);
const BookingsPage = lazy(
  () => import("./features/ticket-management/BookingsPage.jsx"),
);
const MediaListPage = lazy(
  () => import("./features/media-management/MediaListPage.jsx"),
);
const MediaDetailPage = lazy(
  () => import("./features/media-management/MediaDetailPage.jsx"),
);
const UserDataPage = lazy(
  () => import("./features/user-data/UserDataPage.jsx"),
);

function ConsoleEntry() {
  const session = useAuthStore((state) => state.session);
  const status = useSessionStatus((state) => state.status);
  const { pathname, search, hash } = useLocation();
  if (!session) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ returnTo: pathname + search + hash }}
      />
    );
  }
  if (status === "checking") {
    return (
      <main className="p-6 text-sm" role="status">
        Checking your session…
      </main>
    );
  }
  if (status === "error") {
    return (
      <main className="flex flex-col items-start gap-3 p-6">
        <p role="alert">Could not refresh your session. Please try again.</p>
        <Button onClick={checkSession}>
          <RotateCw data-icon="inline-start" aria-hidden="true" />
          Try again
        </Button>
      </main>
    );
  }
  return <ConsoleLayout />;
}

function RequireAdmin({ children }) {
  const isAdmin = useAuthStore(selectIsAdmin);
  return isAdmin ? children : <AccessDenied />;
}

export default function AppRoutes() {
  return (
    <Suspense
      fallback={
        <main className="p-6 text-sm" role="status">
          Loading page…
        </main>
      }
    >
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<ConsoleEntry />}>
          <Route index element={<OverviewPage />} />
          <Route path="/ticketmaster" element={<EventCatalogPage />} />
          <Route
            path="/ticketmaster/events/:eventId"
            element={<EventSeatsPage />}
          />
          <Route
            path="/ticketmaster/events/:eventId/checkout/:bookingId"
            element={<CheckoutPage />}
          />
          <Route path="/ticketmaster/bookings" element={<MyBookingsPage />} />
          <Route
            path="/ticketing/venues"
            element={
              <RequireAdmin>
                <VenuesPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/ticketing/venues/:venueId"
            element={
              <RequireAdmin>
                <VenueDetailPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/ticketing/events"
            element={
              <RequireAdmin>
                <EventsPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/ticketing/tickets"
            element={
              <RequireAdmin>
                <TicketsPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/ticketing/bookings"
            element={
              <RequireAdmin>
                <BookingsPage />
              </RequireAdmin>
            }
          />
          <Route path="/profile" element={<ProfilePage />} />
          <Route
            path="/users"
            element={
              <RequireAdmin>
                <UsersPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/users/:userId"
            element={
              <RequireAdmin>
                <UserDetailPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/roles"
            element={
              <RequireAdmin>
                <RolePage />
              </RequireAdmin>
            }
          />
          <Route
            path="/permissions"
            element={
              <RequireAdmin>
                <PermissionPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/parameters"
            element={
              <RequireAdmin>
                <ParameterPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/notifications"
            element={
              <RequireAdmin>
                <NotificationsPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/notifications/:notificationId"
            element={
              <RequireAdmin>
                <NotificationDetailPage />
              </RequireAdmin>
            }
          />
          <Route path="/files" element={<FilesPage />} />
          <Route
            path="/media-management"
            element={
              <RequireAdmin>
                <MediaListPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/media-management/:fileId"
            element={
              <RequireAdmin>
                <MediaDetailPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/user-data"
            element={
              <RequireAdmin>
                <UserDataPage />
              </RequireAdmin>
            }
          />
        </Route>
        <Route
          path="*"
          element={
            <main className="mx-auto flex min-h-svh max-w-lg flex-col justify-center gap-3 p-6">
              <h1 className="text-3xl font-semibold tracking-tight">
                404 · Page not found
              </h1>
              <p className="text-sm text-muted-foreground">
                This page does not exist in INuStore.
              </p>
              <Link
                className="w-fit rounded-sm text-sm font-medium underline underline-offset-4"
                to="/"
              >
                Back to overview
              </Link>
            </main>
          }
        />
      </Routes>
    </Suspense>
  );
}
