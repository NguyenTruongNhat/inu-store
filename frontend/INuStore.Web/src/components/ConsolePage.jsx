import { Plus } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";

export function PageHeading({ title, description, action, children }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1.5">
        {children}
        <h1
          id="page-title"
          tabIndex={-1}
          className="wrap-anywhere text-3xl font-semibold tracking-tight"
        >
          {title}
        </h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </header>
  );
}

export function CreateButton({ children, ...props }) {
  return (
    <Button size="sm" className="text-[0.875rem]!" {...props}>
      <Plus data-icon="inline-start" aria-hidden="true" />
      {children}
    </Button>
  );
}

export function EmptyState({ children }) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{children}</EmptyTitle>
      </EmptyHeader>
    </Empty>
  );
}

export function AccessDenied() {
  return (
    <Alert variant="destructive">
      <AlertDescription>This page requires the Admin role.</AlertDescription>
    </Alert>
  );
}
