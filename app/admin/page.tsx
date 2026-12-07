import type { Metadata } from "next";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { UsageDashboard } from "@/components/admin/usage-dashboard";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { MOCK_TODAY, MOCK_USERS } from "@/lib/admin/mock-usage";

export const metadata: Metadata = { title: "Consommation" };

// Signed-in only (proxy.ts). Mock data for now: no admin role, no backend.
export default function AdminPage() {
  return (
    <SidebarProvider>
      <div className="flex min-h-dvh w-full">
        <AdminSidebar />
        <SidebarInset>
          <UsageDashboard users={MOCK_USERS} today={MOCK_TODAY} />
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
