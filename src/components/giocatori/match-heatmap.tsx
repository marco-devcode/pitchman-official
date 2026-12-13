"use client";

import { useState } from "react";
import { format, parseISO } from "date-fns";

import type { Match } from "@/lib/types";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export type MatchPresenceStatus =
  | "titolare"
  | "entrato"
  | "inutilizzato"
  | "non_convocato"
  | "da_giocare"
  | "infortunato";

export interface MatchRecord {
  match: Match;
  status: MatchPresenceStatus;
  minutesPlayed: number;
}

export interface PersonalResultsSummary {
  wins: number;
  draws: number;
  losses: number;
}

const statusColor: Record<MatchPresenceStatus, string> = {
  titolare: "bg-emerald-500",
  entrato: "bg-amber-400",
  inutilizzato: "bg-orange-500",
  non_convocato: "bg-red-500",
  da_giocare: "bg-muted",
  infortunato: "bg-fuchsia-500",
};

const legendLabel: Record<MatchPresenceStatus, string> = {
  titolare: "Titolare",
  entrato: "Subentrato",
  inutilizzato: "Panchina",
  non_convocato: "Non convoc.",
  da_giocare: "Da giocare",
  infortunato: "Infortunato",
};

const popoverStatusLabel: Record<MatchPresenceStatus, string> = {
  titolare: "Titolare",
  entrato: "Subentrato",
  inutilizzato: "Panchina",
  non_convocato: "Non convocato",
  da_giocare: "Da giocare",
  infortunato: "Infortunato",
};

const popoverStatusTextColor: Record<MatchPresenceStatus, string> = {
  titolare: "text-emerald-600 dark:text-emerald-400",
  entrato: "text-amber-600 dark:text-amber-400",
  inutilizzato: "text-orange-600 dark:text-orange-400",
  non_convocato: "text-red-600 dark:text-red-400",
  da_giocare: "text-muted-foreground",
  infortunato: "text-fuchsia-600 dark:text-fuchsia-400",
};

function formatMatchShortDate(dateStr: string): string {
  if (!dateStr) return "";
  try {
    const parsed = dateStr.includes("T") ? parseISO(dateStr) : new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return dateStr;
    return format(parsed, "dd/MM");
  } catch {
    return dateStr;
  }
}

function PersonalResultsBar({ results }: { results: PersonalResultsSummary }) {
  const wins = Math.max(0, results.wins);
  const draws = Math.max(0, results.draws);
  const losses = Math.max(0, results.losses);
  const total = wins + draws + losses;
  const winPct = total > 0 ? Math.round((wins / total) * 100) : 0;
  const drawPct = total > 0 ? Math.round((draws / total) * 100) : 0;
  const lossPct = total > 0 ? Math.round((losses / total) * 100) : 0;

  return (
    <div className="space-y-2">
      <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground dark:text-white/30">
        Risultati Personali
      </p>
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={`Risultati personali: V ${wins} (${winPct}%), N ${draws} (${drawPct}%), P ${losses} (${lossPct}%)`}
            className="group w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:focus-visible:ring-brand-green rounded-full cursor-pointer"
          >
            <div className="h-3 w-full rounded-full overflow-hidden flex bg-muted dark:bg-black/40 border border-border dark:border-white/10 transition-opacity group-hover:opacity-90">
              {total > 0 && wins > 0 ? (
                <div
                  className="h-full bg-emerald-500 dark:bg-brand-green transition-all duration-500"
                  style={{ flexGrow: wins }}
                />
              ) : null}
              {total > 0 && draws > 0 ? (
                <div
                  className="h-full bg-slate-400 dark:bg-slate-500 transition-all duration-500"
                  style={{ flexGrow: draws }}
                />
              ) : null}
              {total > 0 && losses > 0 ? (
                <div
                  className="h-full bg-rose-500 transition-all duration-500"
                  style={{ flexGrow: losses }}
                />
              ) : null}
            </div>
          </button>
        </PopoverTrigger>
        <PopoverContent
          side="top"
          align="end"
          sideOffset={8}
          className="w-auto min-w-[175px] rounded-2xl border border-black/10 dark:border-white/10 bg-white/95 dark:bg-black/95 backdrop-blur-sm px-3.5 py-2.5 text-[11px] shadow-xl"
        >
          <div className="flex items-center justify-between gap-4 border-b border-black/10 dark:border-white/10 pb-1.5 mb-2">
            <p className="text-[10px] font-black uppercase tracking-widest text-black/50 dark:text-white/50">
              Risultati personali
            </p>
            <span className="text-[9px] font-black uppercase text-black/40 dark:text-white/40 tabular-nums">
              {total} {total === 1 ? "partita" : "partite"}
            </span>
          </div>
          <div className="space-y-1.5 text-xs font-black tabular-nums">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[hsl(var(--win))] shrink-0" />
              <span className="text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))]">
                V: {wins} ({winPct}%)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-400 dark:bg-slate-500 shrink-0" />
              <span className="text-slate-600 dark:text-slate-300">
                N: {draws} ({drawPct}%)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500 shrink-0" />
              <span className="text-rose-500">
                P: {losses} ({lossPct}%)
              </span>
            </div>
          </div>
        </PopoverContent>
      </Popover>
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[9px] font-black uppercase tracking-wider tabular-nums">
        <span className="text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))]">V {winPct}%</span>
        <span className="text-slate-500 dark:text-slate-400">N {drawPct}%</span>
        <span className="text-rose-500">P {lossPct}%</span>
      </div>
    </div>
  );
}

export function MatchHeatmap({
  records,
  personalResults,
}: {
  records: MatchRecord[];
  personalResults?: PersonalResultsSummary;
}) {
  const [openMatchId, setOpenMatchId] = useState<string | null>(null);

  if (records.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground text-xs border-2 border-dashed rounded-xl">
        Nessuna partita in calendario.
      </div>
    );
  }

  const presenze = records.filter(
    (r) => r.status === "titolare" || r.status === "entrato",
  ).length;
  const matchDisputati = records.filter((r) => r.status !== "da_giocare").length;
  const pct = matchDisputati > 0 ? Math.round((presenze / matchDisputati) * 100) : 0;

  const heatmapContent = (
    <div className="space-y-3 min-w-0">
      {/* Progress bar */}
      <div className="flex items-center gap-3">
        <div className="flex-1 bg-muted dark:bg-black/40 rounded-full h-2.5 overflow-hidden border border-border dark:border-white/5">
          <div
            className="h-full bg-primary dark:bg-brand-green rounded-full transition-all duration-700 shadow-sm dark:shadow-theme-bright"
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="text-xs font-black text-foreground dark:text-white min-w-[3rem] text-right">
          {pct}%
        </span>
      </div>
      <p className="text-[9px] text-muted-foreground dark:text-white/30 font-black uppercase tracking-widest mt-1">
        Presenza in campo nel {pct}% dei match disputati
      </p>

      {/* Griglia dot */}
      <div className="flex flex-wrap gap-1.5 pt-1">
        {records.slice(0, 60).map((r, idx) => {
          const isOpen = openMatchId === r.match.id;
          const shortDate = formatMatchShortDate(r.match.date);
          const minutesText =
            r.status === "da_giocare"
              ? "-"
              : `${Math.max(0, Math.round(r.minutesPlayed || 0))}'`;

          return (
            <Popover
              key={r.match.id}
              open={isOpen}
              onOpenChange={(open) =>
                setOpenMatchId((prev) =>
                  open ? r.match.id : prev === r.match.id ? null : prev,
                )
              }
            >
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label={`Giornata ${idx + 1} - ${r.match.opponent} - ${popoverStatusLabel[r.status]}`}
                  className={`h-3.5 w-3.5 rounded-sm ${statusColor[r.status]} cursor-pointer transition-transform hover:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:focus-visible:ring-brand-green focus-visible:ring-offset-1 focus-visible:ring-offset-background${
                    isOpen
                      ? " scale-125 ring-2 ring-foreground/60 dark:ring-white/80"
                      : ""
                  }`}
                />
              </PopoverTrigger>
              <PopoverContent
                side="top"
                align="center"
                sideOffset={8}
                className="w-auto min-w-[165px] max-w-[240px] rounded-2xl border border-black/10 dark:border-white/10 bg-white/95 dark:bg-black/95 backdrop-blur-sm px-3.5 py-2.5 text-[10px] shadow-xl"
              >
                {shortDate ? (
                  <p className="text-[10px] font-black uppercase tracking-widest text-black/40 dark:text-white/40 border-b border-black/10 dark:border-white/10 pb-1.5 mb-2">
                    {shortDate}
                  </p>
                ) : null}
                <div>
                  <p className="text-[9px] font-black uppercase tracking-wider text-black/40 dark:text-white/40 mb-0.5">
                    Avversario
                  </p>
                  <p className="text-[13px] font-black uppercase text-black dark:text-white leading-tight break-words mb-2">
                    {r.match.opponent || "-"}
                  </p>
                </div>
                <div className="border-t border-black/10 dark:border-white/10 pt-1.5 mb-2">
                  <p className="text-[9px] font-black uppercase tracking-wider text-black/40 dark:text-white/40 mb-0.5">
                    Stato
                  </p>
                  <p
                    className={`text-[14px] font-black italic uppercase leading-tight ${popoverStatusTextColor[r.status]}`}
                  >
                    {popoverStatusLabel[r.status]}
                  </p>
                </div>
                <div className="border-t border-black/10 dark:border-white/10 pt-1.5">
                  <p className="text-[9px] font-black uppercase tracking-wider text-black/40 dark:text-white/40 mb-0.5">
                    Minuti giocati
                  </p>
                  <p className="text-[13px] font-black text-black dark:text-white leading-tight">
                    {minutesText}
                  </p>
                </div>
              </PopoverContent>
            </Popover>
          );
        })}
        {records.length > 60 && (
          <span className="text-[9px] text-muted-foreground self-center">
            +{records.length - 60}
          </span>
        )}
      </div>

      {/* Legenda */}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        {(Object.keys(statusColor) as MatchPresenceStatus[]).map((key) => {
          if (key === "da_giocare") return null;
          return (
            <div key={key} className="flex items-center gap-1">
              <div className={`h-2.5 w-2.5 rounded-sm ${statusColor[key]}`} />
              <span className="text-[9px] text-muted-foreground font-medium capitalize">
                {legendLabel[key]}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );

  if (!personalResults) return heatmapContent;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-[1fr_minmax(150px,0.75fr)] gap-4 items-start">
      {heatmapContent}
      <div className="sm:border-l sm:border-border/60 sm:dark:border-white/10 sm:pl-4 space-y-2">
        <PersonalResultsBar results={personalResults} />
      </div>
    </div>
  );
}
