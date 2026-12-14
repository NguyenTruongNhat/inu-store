import { Fingerprint, Mail, Shield } from "lucide-react";
import { PageHeading } from "@/components/ConsolePage.jsx";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuthStore } from "./sessionStore.js";

function ProfileField({ icon: Icon, label, children }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="flex min-w-0 flex-col gap-1">
        <dt className="text-sm text-muted-foreground">{label}</dt>
        <dd className="wrap-anywhere font-medium">{children}</dd>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const account = useAuthStore((state) => state.session?.account);
  if (!account) return null;

  return (
    <div className="flex w-full max-w-3xl flex-col gap-6">
      <PageHeading
        title="My Profile"
        description="View your account details and assigned roles."
      />

      <Card>
        <CardHeader className="border-b">
          <div className="flex min-w-0 items-center gap-4">
            <span
              aria-hidden="true"
              className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-semibold text-primary-foreground"
            >
              {Array.from(account.name.trim().toUpperCase())
                .slice(0, 2)
                .join("")}
            </span>
            <CardTitle>
              <h2 className="wrap-anywhere">{account.name}</h2>
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-5 sm:grid-cols-2">
            <ProfileField label="Email" icon={Mail}>
              {account.email || "Unavailable"}
            </ProfileField>
            <ProfileField label="User ID" icon={Fingerprint}>
              {account.id}
            </ProfileField>
            <ProfileField label="Roles" icon={Shield}>
              {account.roles.length ? (
                <span className="flex flex-wrap gap-1.5">
                  {account.roles.map((role) => (
                    <Badge key={role} variant="secondary">
                      {role}
                    </Badge>
                  ))}
                </span>
              ) : (
                "No roles assigned"
              )}
            </ProfileField>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
