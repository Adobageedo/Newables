import "server-only";
import { tool, type UIMessageStreamWriter } from "ai";
import { buildChartSpec } from "@/lib/chart/build";
import {
  chartRequestSchema,
  fieldsFor,
  resolveGranularity,
  type ChartRequest,
  WEATHER_TOOL,
} from "@/lib/chart/request";
import { checkPeriods, localDate, localHour } from "@/lib/weather/date-range";
import { WeatherError } from "@/lib/weather/errors";
import { geocode } from "@/lib/weather/geocode";
import { getWeather } from "@/lib/weather/open-meteo";

/**
 * Fetches the weather, builds the chart and writes it straight to the client
 * stream as a "data-chart" part. Only a small summary goes back to the model:
 * the weather data never passes through its tokens.
 */
export async function showWeatherChart(
  request: ChartRequest,
  options: {
    writer: UIMessageStreamWriter;
    toolCallId: string;
    now?: Date;
    abortSignal?: AbortSignal;
  },
) {
  const { writer, toolCallId, abortSignal, now = new Date() } = options;
  try {
    const places = await Promise.all(
      request.locations.map((location) => geocode(location, abortSignal)),
    );
    // The window is checked against the place where it is the earliest date:
    // its forecast stops first, so every place can be fetched.
    const today = places.map((place) => localDate(now, place.timezone)).sort();
    checkPeriods(request.periods, today[0]);

    const granularity = resolveGranularity(request);
    const fields = fieldsFor(request, granularity);
    const data = await Promise.all(
      places.map((place) =>
        Promise.all(
          request.periods.map((period) =>
            getWeather(
              {
                latitude: place.latitude,
                longitude: place.longitude,
                fields,
                granularity,
                ...period,
                today: localDate(now, place.timezone),
              },
              abortSignal,
            ),
          ),
        ),
      ),
    );

    const { spec, summary } = buildChartSpec({
      request,
      granularity,
      places,
      data,
      now: places.map((place) => ({
        date: localDate(now, place.timezone),
        hour: localHour(now, place.timezone),
      })),
    });
    writer.write({ type: "data-chart", id: toolCallId, data: spec });
    return summary;
  } catch (error) {
    if (error instanceof WeatherError) throw error;
    // Anything else (bug, abort, network) becomes a safe message: the text of
    // a tool error is shown to the model and stored in the history.
    console.error("[show_weather_chart]", error);
    throw new WeatherError(
      "UPSTREAM_ERROR",
      "le service météo n'a pas répondu. Proposer de réessayer.",
    );
  }
}

export function buildTools(writer: UIMessageStreamWriter) {
  return {
    [WEATHER_TOOL]: tool({
      description:
        "Show a weather chart in the conversation for one or more places. The server fetches Open-Meteo data, draws the chart for the user and returns only a short summary (min / max / mean per series). Call it for any question about observed or forecast weather.",
      inputSchema: chartRequestSchema,
      execute: (request, { toolCallId, abortSignal }) =>
        showWeatherChart(request, { writer, toolCallId, abortSignal }),
    }),
  };
}
