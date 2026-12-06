"use client";

import { RuntimeProvider } from "@/components/runtime/runtime-provider";
import { Thread } from "@/components/assistant-ui/elements/thread.aui";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { ThreadListSidebar } from "@/components/assistant-ui/elements/threadlist-sidebar.aui";
import { Separator } from "@/components/ui/separator";
import {
  InlineToolGroup,
  WeatherChartUI,
  WeatherToolUI,
} from "@/components/weather/weather-tool-ui";
import { ThreadListItemPrimitive } from "@assistant-ui/react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";

// Weather tool calls and charts render inline in the thread.
const THREAD_COMPONENTS = {
  ToolFallback: WeatherToolUI,
  ToolGroup: InlineToolGroup,
};

export const Assistant = () => {
  return (
    <RuntimeProvider>
      <WeatherChartUI />
      <SidebarProvider>
        <div className="flex h-dvh w-full pr-0.5">
          <ThreadListSidebar />
          <SidebarInset>
            <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
              <SidebarTrigger />
              <Separator orientation="vertical" className="mr-2 h-4" />
              <Breadcrumb>
                <BreadcrumbList>
                  <BreadcrumbItem className="min-w-0">
                    <BreadcrumbPage className="truncate">
                      <ThreadListItemPrimitive.Title fallback="Nouvelle conversation" />
                    </BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
            </header>
            <div className="flex-1 overflow-hidden">
              <Thread components={THREAD_COMPONENTS} />
            </div>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </RuntimeProvider>
  );
};
