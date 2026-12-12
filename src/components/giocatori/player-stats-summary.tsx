"use client";

import { Card, CardContent } from "@/components/ui/card";

export interface PlayerDetailStats {
  appearances: number;
  goals: number;
  assists: number;
  avgMinutes: number;
  yellowCards: number;
  redCards: number;
  totalMinutes: number;
  wins: number;
  losses: number;
  draws: number;
  cleanSheets: number;
  goalsConcededOnPitch: number;
  goalsScoredOnPitch: number;
  starts: number;
  subs: number;
  /** In panchina senza mai entrare: NON e' una presenza */
  bench: number;
  /** Completate con lineup in cui non era convocato (stessa regola del tab Giocatori) */
  notConvoked: number;
  goalsPer90: number;
  /** Media minuti per PRESENZA: totale minuti / numero di presenze */
  minutesPerAppearance: number;
  /** Durata media reale delle partite: il denominatore delle metriche per 90' */
  matchDuration: number;
  assistsPer90: number;
  gaPer90: number;
  trainingAttendanceRate: number | null;
}

export interface PlayerStatsBenchmarks {
  completedMatches: number;
  teamGoalsFor: number;
  teamGoalsAgainst: number;
  maxGoals: number;
  maxAssists: number;
  maxYellowCards: number;
  maxRedCards: number;
  maxGoalsPer90: number;
  maxAssistsPer90: number;
  maxGaPer90: number;
}

function clampPercent(value: number, max: number): number {
  if (value <= 0 || max <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((value / max) * 100)));
}

type BarTone = "positive" | "warning" | "orange" | "danger";

interface StatBarRowProps {
  label: string;
  hint?: string;
  value: string | number;
  percent: number;
  tone?: BarTone;
  showZeroStub?: boolean;
}

function StatBarRow({
  label,
  hint,
  value,
  percent,
  tone = "positive",
  showZeroStub = true,
}: StatBarRowProps) {
  let fillClass = "bg-emerald-500 dark:bg-brand-green";
  let fillWidth: string | undefined = `${percent}%`;

  if (tone === "positive") {
    if (percent <= 0 && showZeroStub) {
      fillClass = "bg-rose-500";
      fillWidth = undefined;
    } else if (percent <= 0) {
      fillClass = "bg-transparent";
      fillWidth = "0%";
    } else if (percent < 35) {
      fillClass = "bg-amber-400";
    }
  } else if (tone === "warning") {
    fillClass = percent > 0 ? "bg-amber-400" : "bg-transparent";
    fillWidth = percent > 0 ? `${Math.max(percent, 12)}%` : "0%";
  } else if (tone === "orange") {
    fillClass = percent > 0 ? "bg-orange-500" : "bg-transparent";
    fillWidth = percent > 0 ? `${Math.max(percent, 12)}%` : "0%";
  } else if (tone === "danger") {
    fillClass = percent > 0 ? "bg-rose-500" : "bg-transparent";
    fillWidth = percent > 0 ? `${Math.max(percent, 12)}%` : "0%";
  }

  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <div className="min-w-0 flex items-baseline gap-1.5 flex-wrap">
        <span className="text-xs sm:text-[13px] font-medium text-foreground/90 dark:text-white/90">
          {label}
        </span>
        {hint ? (
          <span className="text-[10px] font-medium text-muted-foreground dark:text-white/40">
            {hint}
          </span>
        ) : null}
      </div>
      <div className="w-[120px] sm:w-[136px] shrink-0 rounded-xl border border-border/80 dark:border-white/10 bg-muted/30 dark:bg-white/[0.03] px-3 py-1.5">
        <div className="text-right text-xs sm:text-[13px] font-black tabular-nums leading-none text-foreground dark:text-white">
          {value}
        </div>
        <div className="mt-1.5 h-1.5 w-full rounded-full bg-muted dark:bg-white/10 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${fillClass}${
              percent <= 0 && showZeroStub && tone === "positive" ? " w-1.5" : ""
            }`}
            style={fillWidth !== undefined ? { width: fillWidth } : undefined}
          />
        </div>
      </div>
    </div>
  );
}

export function PlayerStatsSummary({
  stats,
  benchmarks,
}: {
  stats: PlayerDetailStats;
  benchmarks: PlayerStatsBenchmarks;
}) {
  const minutesPerGoal =
    stats.goals > 0 ? Math.round(stats.totalMinutes / stats.goals) : null;
  const minutesPerGoalPercent =
    minutesPerGoal !== null
      ? Math.min(
          100,
          Math.max(10, Math.round((stats.matchDuration / Math.max(1, minutesPerGoal)) * 100)),
        )
      : 0;

  const cardClassName =
    "rounded-3xl bg-card dark:bg-black/40 backdrop-blur-sm border border-border dark:border-brand-green/20 shadow-sm dark:shadow-themesoft overflow-hidden";

  return (
    <div className="space-y-3">
      {/* Sezione 1: Riepilogo */}
      <Card className={cardClassName}>
        <CardContent className="p-5 sm:p-6">
          <h3 className="text-sm font-black tracking-tight text-foreground dark:text-white mb-3">
            Riepilogo
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
            <StatBarRow
              label="Partite giocate"
              value={stats.appearances}
              percent={clampPercent(stats.appearances, benchmarks.completedMatches)}
            />
            <StatBarRow
              label="Titolare"
              value={stats.starts}
              percent={clampPercent(stats.starts, benchmarks.completedMatches)}
            />
            <StatBarRow
              label="Da subentrato"
              value={stats.subs}
              percent={clampPercent(
                stats.subs,
                Math.max(stats.appearances, benchmarks.completedMatches),
              )}
            />
            <StatBarRow
              label="In panchina"
              hint="non entrato"
              value={stats.bench}
              percent={clampPercent(stats.bench, benchmarks.completedMatches)}
              tone="orange"
            />
            <StatBarRow
              label="Non convocato"
              hint="partite"
              value={stats.notConvoked}
              percent={clampPercent(stats.notConvoked, benchmarks.completedMatches)}
              tone="danger"
            />
            <StatBarRow
              label="Minuti giocati"
              value={`${stats.totalMinutes}'`}
              percent={clampPercent(
                stats.totalMinutes,
                Math.max(benchmarks.completedMatches * stats.matchDuration, stats.totalMinutes),
              )}
            />
            <StatBarRow
              label="Minuti / Presenza"
              hint="media"
              value={`${stats.minutesPerAppearance}'`}
              percent={clampPercent(stats.minutesPerAppearance, stats.matchDuration)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Sezione 2: Attacco */}
      <Card className={cardClassName}>
        <CardContent className="p-5 sm:p-6">
          <h3 className="text-sm font-black tracking-tight text-foreground dark:text-white mb-3">
            Attacco
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
            <StatBarRow
              label="Gol"
              value={stats.goals}
              percent={clampPercent(stats.goals, Math.max(benchmarks.maxGoals, stats.goals))}
            />
            <StatBarRow
              label="Assist"
              value={stats.assists}
              percent={clampPercent(stats.assists, Math.max(benchmarks.maxAssists, stats.assists))}
            />
            <StatBarRow
              label="Un gol ogni..."
              hint="minuti"
              value={minutesPerGoal !== null ? minutesPerGoal : "---"}
              percent={minutesPerGoalPercent}
              showZeroStub={false}
            />
            <StatBarRow
              label={`Gol / ${stats.matchDuration}'`}
              hint="media"
              value={stats.goalsPer90}
              percent={clampPercent(
                stats.goalsPer90,
                Math.max(benchmarks.maxGoalsPer90, stats.goalsPer90),
              )}
            />
            <StatBarRow
              label={`Assist / ${stats.matchDuration}'`}
              hint="media"
              value={stats.assistsPer90}
              percent={clampPercent(
                stats.assistsPer90,
                Math.max(benchmarks.maxAssistsPer90, stats.assistsPer90),
              )}
            />
            <StatBarRow
              label={`G+A / ${stats.matchDuration}'`}
              hint="media"
              value={stats.gaPer90}
              percent={clampPercent(
                stats.gaPer90,
                Math.max(benchmarks.maxGaPer90, stats.gaPer90),
              )}
            />
          </div>
        </CardContent>
      </Card>

      {/* Sezione 3: Gol fatti/subiti dalla squadra mentre in campo */}
      <Card className={cardClassName}>
        <CardContent className="p-5 sm:p-6">
          <h3 className="text-sm font-black tracking-tight text-foreground dark:text-white mb-3">
            Gol fatti/subiti dalla squadra mentre in campo
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
            <StatBarRow
              label="Gol fatti"
              value={stats.goalsScoredOnPitch}
              percent={clampPercent(
                stats.goalsScoredOnPitch,
                Math.max(benchmarks.teamGoalsFor, stats.goalsScoredOnPitch),
              )}
            />
            <StatBarRow
              label="Gol subiti"
              value={stats.goalsConcededOnPitch}
              percent={clampPercent(
                stats.goalsConcededOnPitch,
                Math.max(benchmarks.teamGoalsAgainst, stats.goalsConcededOnPitch),
              )}
              tone="danger"
            />
          </div>
        </CardContent>
      </Card>

      {/* Sezione 4: Disciplina e Allenamento */}
      <Card className={cardClassName}>
        <CardContent className="p-5 sm:p-6">
          <h3 className="text-sm font-black tracking-tight text-foreground dark:text-white mb-3">
            Disciplina e Allenamento
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
            <StatBarRow
              label="Ammonizioni"
              value={stats.yellowCards}
              percent={clampPercent(stats.yellowCards, Math.max(benchmarks.maxYellowCards, 5))}
              tone="warning"
            />
            <StatBarRow
              label="Espulsioni"
              value={stats.redCards}
              percent={clampPercent(stats.redCards, Math.max(benchmarks.maxRedCards, 2))}
              tone="danger"
            />
            <StatBarRow
              label="Presenze allenamento"
              hint="su sessioni valutate"
              value={
                stats.trainingAttendanceRate != null
                  ? `${stats.trainingAttendanceRate}%`
                  : "---"
              }
              percent={stats.trainingAttendanceRate ?? 0}
              showZeroStub={stats.trainingAttendanceRate !== null}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
