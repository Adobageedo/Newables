import { cn } from "@/lib/utils";
import {
  formatInteger,
  formatPercent,
  formatShortDay,
  formatTokens,
  formatUsd,
  type QuotaStatus,
  type UserRow,
} from "@/lib/admin/usage";

export const STATUS_LABEL: Record<QuotaStatus, string> = {
  ok: "Actif",
  near: "Proche du quota",
  over: "Quota dépassé",
  suspended: "Suspendu",
};

// Amber marks what must be noticed (DESIGN.md, The Sun Is Rare Rule);
// past the quota is an error, so it takes the destructive token.
const PILL: Record<QuotaStatus, string> = {
  ok: "bg-muted",
  near: "bg-signal/35 text-signal-foreground",
  over: "bg-destructive/10 text-destructive",
  suspended: "text-muted-foreground border border-dashed",
};

const BAR: Record<QuotaStatus, string> = {
  ok: "bg-foreground",
  near: "bg-signal",
  over: "bg-destructive",
  suspended: "bg-muted-foreground",
};

const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("");

export function UsersTable({ rows }: { rows: UserRow[] }) {
  return (
    <div className="bg-card overflow-x-auto rounded-lg border">
      <table className="w-full min-w-[820px] text-sm">
        <caption className="sr-only">Consommation par utilisateur</caption>
        <thead className="text-muted-foreground text-left text-xs">
          <tr className="border-b">
            <th className="px-4 py-2.5 font-medium">Utilisateur</th>
            <th className="w-64 px-4 py-2.5 font-medium">Quota du mois</th>
            <th className="px-4 py-2.5 text-right font-medium">Requêtes</th>
            <th className="px-4 py-2.5 text-right font-medium">Coût estimé</th>
            <th className="px-4 py-2.5 font-medium">Dernière activité</th>
            <th className="px-4 py-2.5 font-medium">Statut</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.user.id}
              className="hover:bg-muted/60 border-b last:border-b-0"
            >
              <td className="px-4 py-2.5">
                <div className="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="bg-surface grid size-7 shrink-0 place-items-center rounded-full text-[11px] font-medium"
                  >
                    {initials(row.user.name)}
                  </span>
                  <div className="flex min-w-0 flex-col">
                    <span className="font-medium">{row.user.name}</span>
                    <span className="text-muted-foreground text-data truncate">
                      {row.user.email}
                    </span>
                  </div>
                </div>
              </td>
              <td className="px-4 py-2.5">
                <div className="flex flex-col gap-1.5">
                  <div
                    aria-hidden="true"
                    className="bg-muted h-1.5 overflow-hidden rounded-full"
                  >
                    <div
                      className={cn("h-full rounded-full", BAR[row.status])}
                      style={{ width: `${Math.min(row.quotaRatio, 1) * 100}%` }}
                    />
                  </div>
                  <span className="text-muted-foreground text-data">
                    {formatTokens(row.monthTokens)} /{" "}
                    {formatTokens(row.user.monthlyQuota)} jetons ·{" "}
                    {formatPercent(row.quotaRatio)}
                  </span>
                </div>
              </td>
              <td className="text-data px-4 py-2.5 text-right">
                {formatInteger(row.period.requests)}
              </td>
              <td className="text-data px-4 py-2.5 text-right">
                {formatUsd(row.cost)}
              </td>
              <td className="text-muted-foreground text-data px-4 py-2.5">
                {row.lastActive
                  ? formatShortDay(row.lastActive)
                  : "Plus de 30 jours"}
              </td>
              <td className="px-4 py-2.5">
                <span
                  className={cn(
                    "inline-flex h-[22px] items-center rounded-full px-2 text-xs font-medium whitespace-nowrap",
                    PILL[row.status],
                  )}
                >
                  {STATUS_LABEL[row.status]}
                </span>
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td
                colSpan={6}
                className="text-muted-foreground px-4 py-8 text-center"
              >
                Aucun utilisateur ne correspond à ce filtre.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
