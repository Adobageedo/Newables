"use client";

import type { DeepPartial } from "ai";
import {
  makeAssistantDataUI,
  type ToolCallMessagePartComponent,
} from "@assistant-ui/react";
import { AlertCircleIcon } from "lucide-react";
import { useMemo, type FC, type PropsWithChildren } from "react";
import { ToolFallback } from "@/components/assistant-ui/elements/tool-fallback.aui";
import { Skeleton } from "@/components/ui/skeleton";
import { WEATHER_TOOL, type ChartRequest } from "@/lib/chart/request";
import { chartSpecSchema } from "@/lib/chart/schema";
import { parseWeatherError, type WeatherErrorCode } from "@/lib/weather/errors";
import { WeatherChart } from "./weather-chart";

const ERROR_TITLES: Record<WeatherErrorCode, string> = {
  LOCATION_NOT_FOUND: "Lieu introuvable",
  TOO_OLD: "Date trop ancienne",
  OUT_OF_RANGE: "Au-delà des prévisions",
  INVALID_RANGE: "Période invalide",
  NO_DATA: "Pas de données",
  UPSTREAM_ERROR: "Service météo indisponible",
};

/**
 * Tool call of show_weather_chart: a loading state while the server fetches,
 * a short error box if it fails, nothing once done (the chart itself is the
 * "data-chart" part). Other tools keep the default fallback.
 */
export const WeatherToolUI: ToolCallMessagePartComponent = (props) => {
  if (props.toolName !== WEATHER_TOOL) return <ToolFallback {...props} />;

  if (props.isError) {
    const result = props.result as { error?: string } | undefined;
    const { code, message } = parseWeatherError(result?.error ?? "");
    return (
      <div
        role="status"
        className="my-3 flex gap-2 rounded-lg border px-3 py-2 text-sm"
      >
        <AlertCircleIcon className="text-destructive mt-0.5 size-4 shrink-0" />
        <div>
          <p className="font-medium">
            {code ? ERROR_TITLES[code] : "Graphique impossible"}
          </p>
          {code && (
            <p className="text-muted-foreground first-letter:uppercase">
              {message}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (props.status.type !== "running") return null;
  // Still streaming: any field can be missing.
  const args = props.args as DeepPartial<ChartRequest>;
  const places = (args.locations ?? [])
    .map((l) => l?.name)
    .filter(Boolean)
    .join(", ");
  const period = args.periods?.[0];
  return (
    <div className="bg-card shadow-soft my-3 rounded-lg border p-4" aria-busy>
      <p className="text-muted-foreground font-mono text-xs">
        Récupération de la météo
        {places && ` · ${places}`}
        {period?.startDate &&
          ` · ${period.startDate} → ${period.endDate ?? "…"}`}
      </p>
      <Skeleton className="mt-3 h-[220px] w-full" />
    </div>
  );
};

/** Tool calls render inline, not inside a collapsed "1 outil" group. */
export const InlineToolGroup: FC<PropsWithChildren> = ({ children }) => (
  <>{children}</>
);

/** The "data-chart" part, validated before rendering (stored content). */
function ChartPart({ data }: { data: unknown }) {
  const spec = useMemo(() => chartSpecSchema.safeParse(data), [data]);
  return spec.success ? <WeatherChart spec={spec.data} /> : null;
}

/** Mounted once under the runtime: registers the renderer of "chart" parts. */
export const WeatherChartUI = makeAssistantDataUI({
  name: "chart",
  render: ChartPart,
});
