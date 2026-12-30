import {
  Bell,
  CalendarDays,
  FileSpreadsheet,
  FolderOpen,
  KeyRound,
  LayoutDashboard,
  MapPin,
  Package,
  ReceiptText,
  Shield,
  SlidersHorizontal,
  Ticket,
  Tickets,
  Users,
} from "lucide-react";
import { useSidebar } from "@/hooks/use-sidebar";
import { selectIsAdmin, useAuthStore } from "@/features/auth/sessionStore.js";
import { NavLink } from "react-router";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

const groups = [
  {
    items: [
      { path: "/", title: "Overview", icon: LayoutDashboard },
      { path: "/ticketmaster", title: "TicketMaster", icon: Ticket },
    ],
  },
  {
    title: "Ticketing",
    adminOnly: true,
    items: [
      { path: "/ticketing/venues", title: "Venues", icon: MapPin },
      { path: "/ticketing/events", title: "Events", icon: CalendarDays },
      { path: "/ticketing/tickets", title: "Tickets", icon: Tickets },
      { path: "/ticketing/bookings", title: "Bookings", icon: ReceiptText },
    ],
  },
  {
    title: "Administration",
    items: [
      { path: "/users", title: "Users", icon: Users, adminOnly: true },
      { path: "/roles", title: "Roles", icon: Shield, adminOnly: true },
      { path: "/permissions", title: "Permissions", icon: KeyRound },
      { path: "/parameters", title: "Parameters", icon: SlidersHorizontal },
      {
        path: "/notifications",
        title: "Notifications",
        icon: Bell,
        adminOnly: true,
      },
      {
        path: "/media-management",
        title: "Media Management",
        icon: FolderOpen,
        adminOnly: true,
      },
    ],
  },
  {
    title: "Tools",
    items: [
      { path: "/files", title: "Files", icon: FolderOpen },
      {
        path: "/user-data",
        title: "Import & Export",
        icon: FileSpreadsheet,
        adminOnly: true,
      },
    ],
  },
];

export default function ConsoleSidebar() {
  const { setOpenMobile } = useSidebar();
  const isAdmin = useAuthStore(selectIsAdmin);
  const visibleGroups = groups.filter(({ adminOnly }) => !adminOnly || isAdmin);
  return (
    <Sidebar>
      <SidebarHeader className="px-4 py-4">
        <NavLink
          to="/"
          onClick={() => setOpenMobile(false)}
          className="flex w-fit items-center gap-3 rounded-md"
        >
          <span className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Package className="size-5" aria-hidden="true" />
          </span>
          <strong className="block text-sm">INuStore</strong>
        </NavLink>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="Console navigation">
          {visibleGroups.map(({ title, items }) => (
            <SidebarGroup key={title ?? "overview"}>
              {title && <SidebarGroupLabel>{title}</SidebarGroupLabel>}
              <SidebarMenu>
                {items
                  .filter(({ adminOnly }) => !adminOnly || isAdmin)
                  .map(({ path, title, icon: Icon }) => (
                    <SidebarMenuItem key={path}>
                      <SidebarMenuButton
                        asChild
                        className="min-h-9 aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-semibold max-md:min-h-11"
                      >
                        <NavLink
                          to={path}
                          end={path === "/"}
                          onClick={() => setOpenMobile(false)}
                        >
                          <Icon aria-hidden="true" />
                          <span>{title}</span>
                        </NavLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
              </SidebarMenu>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>
    </Sidebar>
  );
}
