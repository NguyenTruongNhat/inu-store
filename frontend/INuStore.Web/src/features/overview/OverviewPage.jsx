import {
  ArrowUpRight,
  FolderOpen,
  KeyRound,
  Shield,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { Link } from "react-router";
import { PageHeading } from "@/components/ConsolePage.jsx";
import { selectIsAdmin, useAuthStore } from "@/features/auth/sessionStore.js";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const features = [
  {
    to: "/users",
    title: "Users",
    text: "Browse accounts and manage user roles.",
    icon: Users,
    adminOnly: true,
  },
  {
    to: "/roles",
    title: "Roles",
    text: "Manage roles and their permissions.",
    icon: Shield,
    adminOnly: true,
  },
  {
    to: "/permissions",
    title: "Permissions",
    text: "Find and edit application permissions.",
    icon: KeyRound,
  },
  {
    to: "/parameters",
    title: "Parameters",
    text: "Look up settings and update their values.",
    icon: SlidersHorizontal,
  },
  {
    to: "/files",
    title: "Files",
    text: "Try direct, presigned URL, and multipart uploads.",
    icon: FolderOpen,
  },
];

export default function OverviewPage() {
  const isAdmin = useAuthStore(selectIsAdmin);
  return (
    <>
      <PageHeading
        title="Overview"
        description="Explore the INuStore console with demo data."
      />
      <nav
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        aria-label="Features"
      >
        {features
          .filter(({ adminOnly }) => !adminOnly || isAdmin)
          .map(({ to, title, text, icon: Icon }) => (
            <Link className="group rounded-xl" key={to} to={to}>
              <Card className="h-full transition-colors group-hover:bg-accent">
                <CardHeader className="gap-2">
                  <div className="mb-1 flex items-start justify-between">
                    <Icon className="size-5" aria-hidden="true" />
                    <ArrowUpRight
                      className="size-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </div>
                  <CardTitle>{title}</CardTitle>
                  <CardDescription>{text}</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          ))}
      </nav>
    </>
  );
}
