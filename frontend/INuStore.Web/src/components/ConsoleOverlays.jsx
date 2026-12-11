import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

function focusHandlers(returnFocus) {
  return {
    onOpenAutoFocus() {
      returnFocus.current ??= document.activeElement;
    },
    onCloseAutoFocus(event) {
      event.preventDefault();
      // A sheet can hand off to a confirmation or another sheet.
      if (
        document.querySelector(
          '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]',
        )
      )
        return;
      const trigger = returnFocus.current;
      returnFocus.current = null;
      const target =
        trigger?.isConnected && !trigger.disabled
          ? trigger
          : document.getElementById("page-title");
      target?.focus();
    },
  };
}

export function EditorSheet({ title, onClose, returnFocus, children }) {
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        className="w-full gap-0 overflow-y-auto sm:max-w-lg"
        aria-describedby={undefined}
        {...focusHandlers(returnFocus)}
      >
        <SheetHeader className="border-b">
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <div className="flex flex-col gap-5 p-4 sm:p-6">{children}</div>
      </SheetContent>
    </Sheet>
  );
}

export function ConfirmAction({
  title,
  onClose,
  onConfirm,
  returnFocus,
  confirmLabel,
  danger,
  error,
  pending = false,
  children,
}) {
  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <AlertDialogContent {...focusHandlers(returnFocus)}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="flex flex-col gap-3">{children}</div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <Button
            variant={danger ? "destructive" : "default"}
            onClick={onConfirm}
            disabled={pending}
          >
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
