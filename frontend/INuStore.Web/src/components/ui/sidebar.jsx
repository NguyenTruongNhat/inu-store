import { PanelLeftIcon } from "lucide-react";
import { Slot } from "radix-ui";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { SidebarContext, useSidebar } from "@/hooks/use-sidebar";
import { cn } from "@/lib/utils";

function SidebarProvider({ children }) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(true);
  const [openMobile, setOpenMobile] = useState(false);
  const triggerRef = useRef(null);
  const sidebarId = useId();

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key !== "b" || (!event.metaKey && !event.ctrlKey)) return;
      event.preventDefault();
      if (isMobile) setOpenMobile((current) => !current);
      else setOpen((current) => !current);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobile]);

  return (
    <SidebarContext.Provider
      value={{
        isMobile,
        open,
        setOpen,
        openMobile,
        setOpenMobile,
        triggerRef,
        sidebarId,
      }}
    >
      <div data-slot="sidebar-wrapper" className="flex min-h-svh w-full">
        {children}
      </div>
    </SidebarContext.Provider>
  );
}

function Sidebar({ children }) {
  const { isMobile, open, openMobile, setOpenMobile, triggerRef, sidebarId } =
    useSidebar();
  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile}>
        <SheetContent
          id={sidebarId}
          side="left"
          aria-describedby={undefined}
          className="w-72 max-w-full gap-0 bg-sidebar p-0 text-sidebar-foreground"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            triggerRef.current?.focus();
          }}
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Console navigation</SheetTitle>
          </SheetHeader>
          {children}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <div
      data-slot="sidebar"
      className={cn("hidden shrink-0 md:block", open ? "w-64" : "w-0")}
    >
      <aside
        id={sidebarId}
        inert={!open}
        className={cn(
          "fixed inset-y-0 left-0 z-10 flex w-64 flex-col border-r bg-sidebar text-sidebar-foreground",
          "transition-transform motion-reduce:transition-none",
          !open && "-translate-x-full",
        )}
      >
        {children}
      </aside>
    </div>
  );
}

function SidebarTrigger() {
  const {
    isMobile,
    open,
    setOpen,
    openMobile,
    setOpenMobile,
    triggerRef,
    sidebarId,
  } = useSidebar();
  return (
    <Button
      ref={triggerRef}
      type="button"
      data-slot="sidebar-trigger"
      aria-label="Toggle sidebar"
      aria-expanded={isMobile ? openMobile : open}
      aria-controls={isMobile && !openMobile ? undefined : sidebarId}
      variant="ghost"
      size="icon-sm"
      className="max-md:size-11"
      onClick={() => (isMobile ? setOpenMobile(!openMobile) : setOpen(!open))}
    >
      <PanelLeftIcon aria-hidden="true" />
    </Button>
  );
}

function SidebarHeader({ className, ...props }) {
  return (
    <div
      data-slot="sidebar-header"
      data-sidebar="header"
      className={cn("flex flex-col gap-2 p-2", className)}
      {...props}
    />
  );
}

function SidebarContent({ className, ...props }) {
  return (
    <div
      data-slot="sidebar-content"
      data-sidebar="content"
      className={cn("flex min-h-0 flex-1 flex-col overflow-auto", className)}
      {...props}
    />
  );
}

function SidebarGroup({ className, ...props }) {
  return (
    <div
      data-slot="sidebar-group"
      data-sidebar="group"
      className={cn("relative flex w-full min-w-0 flex-col p-2", className)}
      {...props}
    />
  );
}

function SidebarGroupLabel({ className, asChild = false, ...props }) {
  const Comp = asChild ? Slot.Root : "div";

  return (
    <Comp
      data-slot="sidebar-group-label"
      data-sidebar="group-label"
      className={cn(
        "flex h-8 shrink-0 items-center rounded-md px-2 text-xs font-medium text-sidebar-foreground/70 ring-sidebar-ring outline-hidden focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

function SidebarMenu({ className, ...props }) {
  return (
    <ul
      data-slot="sidebar-menu"
      data-sidebar="menu"
      className={cn("flex w-full min-w-0 flex-col gap-0", className)}
      {...props}
    />
  );
}

function SidebarMenuItem({ className, ...props }) {
  return (
    <li
      data-slot="sidebar-menu-item"
      data-sidebar="menu-item"
      className={cn("group/menu-item relative", className)}
      {...props}
    />
  );
}

function SidebarMenuButton({ asChild = false, className, ...props }) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      data-slot="sidebar-menu-button"
      className={cn(
        "flex w-full items-center gap-2 overflow-hidden rounded-md p-2 text-sm",
        "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring",
        "[&_svg]:size-4 [&_svg]:shrink-0 [&>span:last-child]:truncate",
        className,
      )}
      {...props}
    />
  );
}

export {
  Sidebar,
  SidebarProvider,
  SidebarTrigger,
  SidebarHeader,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
};
