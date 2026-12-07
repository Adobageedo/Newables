"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { DownloadIcon, SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  ALERT_RATIO,
  PERIODS,
  dailyTotals,
  formatPercent,
  formatTokens,
  formatUsd,
  matchesQuery,
  sumUsage,
  totalTokens,
  userRow,
  usersCsv,
  type Period,
  type QuotaStatus,
  type UserUsage,
} from "@/lib/admin/usage";
import { UsersTable } from "./users-table";

// Recharts only loads once the dashboard is shown.
const UsageChart = dynamic(() => import("./usage-chart"), {
  ssr: false,
  loading: () => <Skeleton className="size-full" />,
});

const FILTERS: { label: string; status: QuotaStatus | null }[] = [
  { label: "Tous", status: null },
  { label: "Proche du quota", status: "near" },
  { label: "Dépassé", status: "over" },
  { label: "Suspendus", status: "suspended" },
];

/** Admin dashboard of token consumption, over mock data (no backend). */
export function UsageDashboard({
  users,
  today,
}: {
  users: UserUsage[];
  today: string;
}) {
  const [period, setPeriod] = useState<Period>("30d");
  const [filter, setFilter] = useState<QuotaStatus | null>(null);
  const [query, setQuery] = useState("");

  const rows = useMemo(
    () => users.map((u) => userRow(u, period, today)),
    [users, period, today],
  );
  const days = useMemo(
    () => dailyTotals(users, period, today),
    [users, period, today],
  );
  const totals = sumUsage(days);
  const count = (status: QuotaStatus | null) =>
    rows.filter((r) => status === null || r.status === status).length;
  const visible = rows
    .filter((r) => filter === null || r.status === filter)
    .filter((r) => matchesQuery(r.user, query))
    .toSorted((a, b) => b.quotaRatio - a.quotaRatio);

  const kpis = [
    {
      label: "Jetons consommés",
      value: formatTokens(totalTokens(totals)),
      detail: `entrée ${formatTokens(totals.inputTokens)} · sortie ${formatTokens(totals.outputTokens)}`,
    },
    {
      label: "Coût estimé",
      value: formatUsd(rows.reduce((sum, r) => sum + r.cost, 0)),
      detail: "tarif indicatif",
    },
    {
      label: "Utilisateurs actifs",
      value: `${rows.filter((r) => r.period.requests > 0).length} / ${rows.length}`,
      detail: `${count("suspended")} suspendu(s)`,
    },
    {
      label: "Proches ou au-delà du quota",
      value: String(count("near") + count("over")),
      detail: `seuil d'alerte ${formatPercent(ALERT_RATIO)}`,
    },
  ];

  function exportCsv() {
    const blob = new Blob([usersCsv(visible)], { type: "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `consommation-${today}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <>
      <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
        <SidebarTrigger />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem className="hidden sm:block">
              Administration
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden sm:block" />
            <BreadcrumbItem>
              <BreadcrumbPage>Consommation</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <Button variant="outline" className="ml-auto" onClick={exportCsv}>
          <DownloadIcon data-icon="inline-start" />
          Exporter CSV
        </Button>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold">
              Consommation des utilisateurs
            </h1>
            <p className="text-muted-foreground mt-1.5">
              Jetons consommés par l&apos;assistant météo, par utilisateur et
              par jour.
            </p>
          </div>
          <div
            role="group"
            aria-label="Période"
            className="bg-muted flex gap-0.5 rounded-lg p-0.5"
          >
            {(Object.keys(PERIODS) as Period[]).map((p) => (
              <Button
                key={p}
                size="sm"
                variant="ghost"
                aria-pressed={period === p}
                onClick={() => setPeriod(p)}
                className="aria-pressed:bg-card aria-pressed:shadow-soft"
              >
                {PERIODS[p]}
              </Button>
            ))}
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {kpis.map((kpi) => (
            <div
              key={kpi.label}
              className="bg-card flex flex-col gap-1.5 rounded-lg border p-4"
            >
              <dt className="text-muted-foreground text-sm">{kpi.label}</dt>
              <dd className="font-mono text-2xl font-medium tabular-nums">
                {kpi.value}
              </dd>
              <dd className="text-muted-foreground text-data">{kpi.detail}</dd>
            </div>
          ))}
        </dl>

        <section className="chart-card my-0 p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-base font-semibold">
              Jetons par jour, tous utilisateurs
            </h2>
            <ul className="text-muted-foreground flex gap-4 text-xs">
              <li className="flex items-center gap-1.5">
                <span className="bg-chart-1 size-2.5 rounded-sm" />
                Entrée
              </li>
              <li className="flex items-center gap-1.5">
                <span className="bg-chart-2 size-2.5 rounded-sm" />
                Sortie
              </li>
            </ul>
          </div>
          <div className="mt-4 h-[200px]">
            <UsageChart days={days} />
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filtrer par statut"
              className="flex flex-wrap gap-1.5"
            >
              {FILTERS.map((f) => (
                <Button
                  key={f.label}
                  size="sm"
                  variant={filter === f.status ? "default" : "outline"}
                  aria-pressed={filter === f.status}
                  onClick={() => setFilter(f.status)}
                >
                  {f.label}
                  <span className="font-mono tabular-nums opacity-70">
                    {count(f.status)}
                  </span>
                </Button>
              ))}
            </div>
            <label className="relative w-full sm:w-64">
              <SearchIcon
                aria-hidden="true"
                className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
              />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher un utilisateur"
                aria-label="Rechercher un utilisateur"
                className="bg-card pl-8"
              />
            </label>
          </div>
          <UsersTable rows={visible} />
          <p className="text-muted-foreground text-data">
            Source : usage_events · quota mensuel, compté depuis le 1er du mois
            · données fictives
          </p>
        </section>
      </div>
    </>
  );
}
