"use client";

import { useMemo } from "react";
import { useStatsStore } from "@/store/useStatsStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { filterContextByType } from "@/lib/aggregators/filter";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  ReferenceArea,
} from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { displayPlayerName } from "@/lib/utils";
import { Activity } from "lucide-react";
import { useChartColors } from "@/lib/design-tokens";

export type UsageTier = "core" | "high" | "mid" | "low";

export interface UsageThresholds {
  t30: number;
  t50: number;
  t70: number;
}

interface UsagePoint {
  playerId: string;
  name: string;
  shortName: string;
  x: number;
  y: number;
  pctMinutes: number;
  tier: UsageTier;
  labelPlacement: "top" | "bottom";
}

export function computeUsageThresholds(totalPlayableMinutes: number): UsageThresholds {
  const safe = Math.max(0, totalPlayableMinutes);
  return {
    t30: Math.round(safe * 0.3),
    t50: Math.round(safe * 0.5),
    t70: Math.round(safe * 0.7),
  };
}

export function getUsageTier(pctMinutes: number): UsageTier {
  if (pctMinutes >= 70) return "core";
  if (pctMinutes >= 50) return "high";
  if (pctMinutes >= 30) return "mid";
  return "low";
}

function PlayerDot(props: {
  cx?: number;
  cy?: number;
  payload?: UsagePoint;
  tierColors: Record<UsageTier, string>;
  isDark: boolean;
}) {
  const { cx = 0, cy = 0, payload, tierColors, isDark } = props;
  if (!payload) return null;

  const color = tierColors[payload.tier];
  const r = payload.tier === "core" ? 5.5 : 4.5;
  const labelY = payload.labelPlacement === "bottom" ? cy + r + 10 : cy - r - 5;

  return (
    <g>
      <circle cx={cx} cy={cy} r={r + 3.5} fill={color} opacity={0.14} />
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill={color}
        stroke={isDark ? "#0a0a0a" : "#ffffff"}
        strokeWidth={1.5}
      />
      <text
        x={cx}
        y={labelY}
        textAnchor="middle"
        fontSize={8.5}
        fontWeight={800}
        fill={isDark ? "rgba(255,255,255,0.82)" : "rgba(15,23,42,0.82)"}
        style={{ textTransform: "uppercase", letterSpacing: "0.03em" }}
      >
        {payload.shortName}
      </text>
    </g>
  );
}

function CustomTooltip({
  active,
  payload,
  tierColors,
}: {
  active?: boolean;
  payload?: Array<{ payload: UsagePoint }>;
  tierColors: Record<UsageTier, string>;
}) {
  if (!active || !payload || !payload.length) return null;
  const data = payload[0].payload;
  const color = tierColors[data.tier];
  const avgMin = data.x > 0 ? Math.round(data.y / data.x) : 0;

  return (
    <div className="bg-background dark:bg-black border border-border dark:border-white/15 rounded-xl p-2.5 shadow-xl text-xs min-w-[165px]">
      <p className="font-black uppercase tracking-wider text-foreground dark:text-white mb-1.5 pb-1 border-b border-border/70 dark:border-white/10">
        {data.name}
      </p>
      <div className="space-y-1 text-[11px]">
        <div className="flex items-center justify-between gap-4">
          <span className="text-muted-foreground font-semibold">Partite</span>
          <span className="font-black tabular-nums text-foreground dark:text-white">{data.x}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-muted-foreground font-semibold">Minuti tot.</span>
          <span className="font-black tabular-nums text-foreground dark:text-white">{data.y}&apos;</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-muted-foreground font-semibold">% Minuti</span>
          <span className="font-black tabular-nums" style={{ color }}>
            {data.pctMinutes}%
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-muted-foreground font-semibold">Media/gara</span>
          <span className="font-black tabular-nums text-foreground dark:text-white">{avgMin}&apos;</span>
        </div>
      </div>
    </div>
  );
}

export function SquadUsageChart() {
  const playerLeaderboard = useStatsStore((s) => s.playerLeaderboard);
  const teamRecord = useStatsStore((s) => s.teamRecord);
  const detailedContext = useStatsStore((s) => s.detailedContext);
  const matchFilter = useStatsStore((s) => s.matchFilter);
  const defaultDuration = useSettingsStore((s) => s.defaultDuration);
  const { dotColor, isDark } = useChartColors();

  const tierColors: Record<UsageTier, string> = useMemo(
    () => ({
      core: isDark ? "#22c55e" : "#16a34a",
      high: dotColor,
      mid: isDark ? "#f59e0b" : "#d97706",
      low: isDark ? "#94a3b8" : "#64748b",
    }),
    [dotColor, isDark]
  );

  const { chartData, totalPlayableMinutes, thresholds, maxX, yMax, coreCount } = useMemo(() => {
    const rawPoints = playerLeaderboard
      .filter((p) => p.stats.appearances > 0)
      .map((p) => {
        const nameParts = (p.lastName || p.name || "").split(" ");
        const shortName = p.lastName || nameParts[nameParts.length - 1] || p.name;
        return {
          playerId: p.playerId,
          name: displayPlayerName(p as Parameters<typeof displayPlayerName>[0]),
          shortName: shortName.toUpperCase().slice(0, 9),
          x: p.stats.appearances,
          y: Math.round(p.stats.appearances * p.stats.avgMinutes),
        };
      });

    if (rawPoints.length === 0) {
      return {
        chartData: [] as UsagePoint[],
        totalPlayableMinutes: 0,
        thresholds: computeUsageThresholds(0),
        maxX: 1,
        yMax: 90,
        coreCount: 0,
      };
    }

    const fallbackDuration = typeof defaultDuration === "number" && defaultDuration > 0 ? defaultDuration : 90;
    const localMaxX = Math.max(...rawPoints.map((d) => d.x));
    const localMaxY = Math.max(...rawPoints.map((d) => d.y));

    let computedMinutes = 0;
    if (detailedContext) {
      const filteredCtx = filterContextByType(detailedContext, matchFilter);
      const completedMatches = filteredCtx.matches.filter(
        (m) => m.status === "completed" || !!m.result
      );
      computedMinutes = completedMatches.reduce(
        (sum, m) => sum + (m.duration > 0 ? m.duration : fallbackDuration),
        0
      );
    }

    const fallbackMinutes = (teamRecord?.matchesPlayed ?? localMaxX) * fallbackDuration;
    const totalMinutes = Math.max(computedMinutes, fallbackMinutes, localMaxY);
    const nextThresholds = computeUsageThresholds(totalMinutes);
    const nextYMax = Math.max(Math.ceil(Math.max(localMaxY, nextThresholds.t70) * 1.12), 90);

    // Ordina e alterna sopra/sotto le etichette troppo vicine per ridurre sovrapposizioni.
    const sorted = [...rawPoints].sort((a, b) => a.x - b.x || b.y - a.y);
    const placed: Array<{ x: number; y: number; placement: "top" | "bottom" }> = [];
    const points: UsagePoint[] = sorted.map((p) => {
      const pctMinutes = totalMinutes > 0 ? Math.round((p.y / totalMinutes) * 100) : 0;
      const nearby = placed.filter(
        (prev) => Math.abs(prev.x - p.x) <= 0.45 && Math.abs(prev.y - p.y) <= totalMinutes * 0.08
      );
      const labelPlacement: "top" | "bottom" =
        nearby.length > 0 && nearby[nearby.length - 1].placement === "top" ? "bottom" : "top";
      placed.push({ x: p.x, y: p.y, placement: labelPlacement });
      return {
        ...p,
        pctMinutes,
        tier: getUsageTier(pctMinutes),
        labelPlacement,
      };
    });

    const core = points.filter((p) => p.tier === "core").length;
    return {
      chartData: points,
      totalPlayableMinutes: totalMinutes,
      thresholds: nextThresholds,
      maxX: Math.max(localMaxX, teamRecord?.matchesPlayed ?? localMaxX),
      yMax: nextYMax,
      coreCount: core,
    };
  }, [playerLeaderboard, teamRecord, detailedContext, matchFilter, defaultDuration]);

  if (!chartData.length) {
    return (
      <Card className="bg-card dark:bg-black/60 border border-border dark:border-white/10 rounded-2xl">
        <CardContent className="flex items-center justify-center py-16">
          <p className="text-xs font-semibold text-muted-foreground text-center">
            Nessun dato disponibile. Registra qualche partita con statistiche giocatore.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-card dark:bg-black/60 border border-border dark:border-white/10 shadow-sm rounded-2xl overflow-hidden">
      <div className="px-3.5 pt-3 pb-2.5 border-b border-border/70 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5 text-primary dark:text-brand-green shrink-0" />
            <h3 className="text-xs font-black uppercase tracking-widest text-foreground dark:text-white truncate">
              Matrice Utilizzo Rosa
            </h3>
          </div>
          <p className="text-[10px] font-semibold text-muted-foreground tabular-nums">
            {chartData.length} giocatori · {totalPlayableMinutes}&apos; disponibili
          </p>
        </div>

        <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tabular-nums bg-[hsl(var(--win-deep)/0.14)] dark:bg-[hsl(var(--win)/0.16)] text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))] shrink-0">
          &ge;70%: {coreCount}
        </span>
      </div>

      <CardContent className="px-1.5 pt-2 pb-2">
        <ResponsiveContainer width="100%" height={360}>
          <ScatterChart margin={{ top: 18, right: 16, left: -8, bottom: 20 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke={isDark ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.08)"}
            />

            {/* Fascia titolari (>= 70% dei minuti disponibili) */}
            <ReferenceArea
              y1={thresholds.t70}
              y2={yMax}
              fill={tierColors.core}
              fillOpacity={isDark ? 0.05 : 0.04}
              ifOverflow="extendDomain"
            />

            <XAxis
              type="number"
              dataKey="x"
              name="Partite"
              domain={[0, maxX + 0.6]}
              tickCount={Math.min(maxX + 2, 10)}
              allowDecimals={false}
              tick={{
                fontSize: 10,
                fontWeight: 700,
                fill: isDark ? "rgba(255,255,255,0.5)" : "rgba(15,23,42,0.55)",
              }}
              axisLine={{ stroke: isDark ? "rgba(255,255,255,0.12)" : "rgba(15,23,42,0.14)" }}
              tickLine={false}
              label={{
                value: "PARTITE GIOCATE",
                position: "insideBottom",
                offset: -12,
                style: {
                  fontSize: 9,
                  fontWeight: 800,
                  letterSpacing: "0.12em",
                  fill: isDark ? "rgba(255,255,255,0.4)" : "rgba(15,23,42,0.45)",
                },
              }}
            />

            <YAxis
              type="number"
              dataKey="y"
              name="Minuti"
              width={42}
              domain={[0, yMax]}
              tickCount={6}
              allowDecimals={false}
              tick={{
                fontSize: 10,
                fontWeight: 700,
                fill: isDark ? "rgba(255,255,255,0.5)" : "rgba(15,23,42,0.55)",
              }}
              axisLine={{ stroke: isDark ? "rgba(255,255,255,0.12)" : "rgba(15,23,42,0.14)" }}
              tickLine={false}
              tickFormatter={(v) => `${v}'`}
            />

            {/* Soglie tratteggiate trasparenti al 30%, 50% e 70% dei minuti disponibili */}
            <ReferenceLine
              y={thresholds.t30}
              stroke={tierColors.mid}
              strokeDasharray="4 4"
              strokeOpacity={0.5}
              label={{
                value: `30% (${thresholds.t30}')`,
                position: "insideTopRight",
                fill: tierColors.mid,
                fillOpacity: 0.8,
                fontSize: 9,
                fontWeight: 800,
              }}
            />
            <ReferenceLine
              y={thresholds.t50}
              stroke={tierColors.high}
              strokeDasharray="4 4"
              strokeOpacity={0.5}
              label={{
                value: `50% (${thresholds.t50}')`,
                position: "insideTopRight",
                fill: tierColors.high,
                fillOpacity: 0.8,
                fontSize: 9,
                fontWeight: 800,
              }}
            />
            <ReferenceLine
              y={thresholds.t70}
              stroke={tierColors.core}
              strokeDasharray="4 4"
              strokeOpacity={0.55}
              label={{
                value: `70% (${thresholds.t70}')`,
                position: "insideTopRight",
                fill: tierColors.core,
                fillOpacity: 0.85,
                fontSize: 9,
                fontWeight: 800,
              }}
            />

            <Tooltip
              content={<CustomTooltip tierColors={tierColors} />}
              cursor={{ strokeDasharray: "3 3", stroke: dotColor, strokeOpacity: 0.3 }}
            />

            <Scatter
              data={chartData}
              shape={(shapeProps: object) => (
                <PlayerDot
                  {...(shapeProps as { cx?: number; cy?: number; payload?: UsagePoint })}
                  tierColors={tierColors}
                  isDark={isDark}
                />
              )}
            />
          </ScatterChart>
        </ResponsiveContainer>
      </CardContent>

      <div className="px-3 py-2.5 border-t border-border/70 dark:border-white/[0.06] flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: tierColors.core }} />
          &ge;70% Titolari
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: tierColors.high }} />
          50-69% Rotazione
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: tierColors.mid }} />
          30-49% Alternative
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: tierColors.low }} />
          &lt;30% Poco usati
        </span>
      </div>
    </Card>
  );
}
