import Image from "next/image";
import Link from "next/link";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

// The admin rail: same ink island as the chat (DESIGN.md: shell).
export function AdminSidebar() {
  return (
    <Sidebar>
      <SidebarHeader className="gap-1 px-4 pt-5 pb-4">
        <Image
          src="/brand/newable-logo-white.png"
          alt="Newable"
          width={446}
          height={89}
          preload
          className="h-6 w-auto self-start"
        />
        <span className="text-sidebar-foreground/70 text-sm">
          Administration
        </span>
      </SidebarHeader>
      <SidebarContent className="px-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton isActive render={<Link href="/admin" />}>
              Consommation
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton render={<Link href="/" />}>
              Retour au chat
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="border-sidebar-border border-t px-4 py-3">
        <p className="text-sidebar-foreground/70 text-data">
          Données fictives, sans backend
        </p>
      </SidebarFooter>
    </Sidebar>
  );
}
