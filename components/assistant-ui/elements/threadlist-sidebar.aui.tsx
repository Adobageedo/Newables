import type * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar";
import { ThreadList } from "@/components/assistant-ui/elements/thread-list.aui";
import { signOut } from "@/app/login/actions";

// Ink rail with Newable's white logo (DESIGN.md: shell). The footer names the
// data source: traceability is part of the brand.
export function ThreadListSidebar({
  ...props
}: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar {...props}>
      <SidebarHeader className="aui-sidebar-header gap-1 px-4 pt-5 pb-4">
        <Image
          src="/brand/newable-logo-white.png"
          alt="Newable"
          width={446}
          height={89}
          preload
          className="h-6 w-auto self-start"
        />
        <span className="text-sidebar-foreground/70 text-sm">
          Assistant météo
        </span>
      </SidebarHeader>
      <SidebarContent className="aui-sidebar-content px-2">
        <ThreadList />
      </SidebarContent>
      {props.collapsible !== "none" && <SidebarRail />}
      <SidebarFooter className="aui-sidebar-footer border-sidebar-border border-t px-4 py-3">
        <Link
          href="/admin"
          className="text-sidebar-foreground/70 hover:text-sidebar-foreground text-sm"
        >
          Consommation
        </Link>
        <form action={signOut}>
          <button
            type="submit"
            className="text-sidebar-foreground/70 hover:text-sidebar-foreground text-sm"
          >
            Se déconnecter
          </button>
        </form>
        <p className="text-sidebar-foreground/70 text-data">
          Données{" "}
          <a
            href="https://open-meteo.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sidebar-foreground decoration-signal underline underline-offset-4 hover:decoration-2"
          >
            Open-Meteo
          </a>
        </p>
      </SidebarFooter>
    </Sidebar>
  );
}
