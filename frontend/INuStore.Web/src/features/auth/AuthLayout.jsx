import { Package } from "lucide-react";
import { Link } from "react-router";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import RequestPanel from "@/components/RequestPanel.jsx";

export default function AuthLayout({
  title,
  description,
  children,
  alternate,
  onSubmit,
  pending,
  busyLabel,
  error,
  preview,
  demo = false,
  noValidate = false,
}) {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-[29rem] flex-col justify-center gap-6 px-4 py-10 sm:px-6">
      <Link
        to="/"
        className="flex w-fit items-center gap-3 rounded-md font-semibold"
      >
        <span className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground">
          <Package aria-hidden="true" className="size-5" />
        </span>
        INuStore
      </Link>
      <Card>
        <CardHeader>
          {demo && <Badge variant="secondary">Demo account</Badge>}
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <form noValidate={noValidate} aria-busy={pending} onSubmit={onSubmit}>
            <FieldGroup className="gap-4">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              {children}
              <Button type="submit" disabled={pending}>
                {pending && <Spinner data-icon="inline-start" />}
                {pending ? busyLabel : title}
              </Button>
            </FieldGroup>
          </form>
        </CardContent>
        <CardFooter className="text-sm text-muted-foreground">
          {alternate}
        </CardFooter>
      </Card>
      <RequestPanel preview={preview} />
    </main>
  );
}
