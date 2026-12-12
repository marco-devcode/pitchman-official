'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useParams } from 'next/navigation';
import { useTestsStore } from '@/store/useTestsStore';
import { formatValue, formatDate, isDescendingUnit } from '@/lib/test-utils';
import type { PhysicalTest } from '@/lib/types';
import { Activity, TrendingUp, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useThemeChartPalette } from '@/lib/design-tokens';

export interface PhysicalTestSessionPoint {
  date: string;
  value: number;
  rank: number | null;
  total: number;
}

export interface PhysicalTestGroup {
  testName: string;
  unit: string;
  sessions: PhysicalTestSessionPoint[];
}

export type PhysicalChartColors = ReturnType<typeof useThemeChartPalette>;

/** Formatta la data del tooltip in italiano leggibile (es. "02 ott 2026"). */
export function formatTooltipDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('it-IT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/** Raggruppa i test del giocatore e calcola la posizione in squadra a ogni sessione. */
export function buildPhysicalTestGroups(
  tests: PhysicalTest[],
  playerId: string,
): PhysicalTestGroup[] {
  const testsForPlayer = tests
    .filter((t) => t.results.some((r) => r.playerId === playerId))
    .sort((a, b) => a.date.localeCompare(b.date));

  const groups = new Map<string, PhysicalTestGroup>();

  for (const t of testsForPlayer) {
    const result = t.results.find((r) => r.playerId === playerId);
    if (!result) continue;

    const latestPerPlayer = new Map<string, { value: number; date: string }>();
    for (const candidate of tests) {
      if (candidate.name !== t.name || candidate.date > t.date) continue;
      for (const r of candidate.results) {
        const cur = latestPerPlayer.get(r.playerId);
        if (!cur || candidate.date >= cur.date) {
          latestPerPlayer.set(r.playerId, { value: r.value, date: candidate.date });
        }
      }
    }
    latestPerPlayer.set(playerId, { value: result.value, date: t.date });

    const descending = isDescendingUnit(t.unit);
    const sorted = Array.from(latestPerPlayer.entries())
      .map(([pid, entry]) => ({ playerId: pid, value: entry.value }))
      .sort((a, b) => (descending ? b.value - a.value : a.value - b.value));

    const myIdx = sorted.findIndex((x) => x.playerId === playerId);

    const existing = groups.get(t.name) ?? {
      testName: t.name,
      unit: t.unit,
      sessions: [],
    };
    existing.sessions.push({
      date: t.date,
      value: result.value,
      rank: myIdx >= 0 ? myIdx + 1 : null,
      total: sorted.length,
    });
    groups.set(t.name, existing);
  }

  for (const group of groups.values()) {
    group.sessions.sort((a, b) => a.date.localeCompare(b.date));
  }

  return Array.from(groups.values());
}

interface PhysicalTestTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: PhysicalTestSessionPoint }>;
  colors: PhysicalChartColors;
  unit: string;
}

export function PhysicalTestTooltip({
  active,
  payload,
  colors,
  unit,
}: PhysicalTestTooltipProps) {
  if (!active || !payload?.length) return null;

  const data = payload[0].payload;
  const subColor = colors.isDark ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.5)';
  const dividerColor = colors.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)';
  const rankColor = colors.isDark ? '#facc15' : '#ca8a04';

  return (
    <div
      style={{
        backgroundColor: colors.tooltipBg,
        border: `1px solid ${colors.tooltipBorder}`,
        borderRadius: 16,
        padding: '10px 14px',
        minWidth: 155,
        color: colors.tooltipColor,
        boxShadow: '0 10px 25px rgba(0,0,0,0.35)',
      }}
    >
      <p
        style={{
          fontSize: 10,
          fontWeight: 900,
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          color: subColor,
          borderBottom: `1px solid ${dividerColor}`,
          paddingBottom: 6,
          marginBottom: 8,
        }}
      >
        {formatTooltipDate(data.date)}
      </p>
      <div style={{ marginBottom: 8 }}>
        <p
          style={{
            fontSize: 9,
            fontWeight: 900,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: subColor,
            marginBottom: 2,
          }}
        >
          Risultato
        </p>
        <p
          style={{
            fontSize: 15,
            fontWeight: 900,
            color: colors.tooltipColor,
            fontVariantNumeric: 'tabular-nums',
            lineHeight: 1.1,
          }}
        >
          {formatValue(data.value, unit)}
        </p>
      </div>
      <div
        style={{
          borderTop: `1px solid ${dividerColor}`,
          paddingTop: 6,
        }}
      >
        <p
          style={{
            fontSize: 9,
            fontWeight: 900,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: subColor,
            marginBottom: 2,
          }}
        >
          Posizione squadra
        </p>
        <p
          style={{
            fontSize: 14,
            fontWeight: 900,
            fontStyle: 'italic',
            color: rankColor,
            lineHeight: 1.1,
          }}
        >
          {data.rank ? `${data.rank}° su ${data.total}` : '-'}
        </p>
      </div>
    </div>
  );
}

// ─── Helper colors ─────────────────────────────────────
function useChartColors() {
  return useThemeChartPalette();
}

const LineChart = dynamic<{
  data: PhysicalTestSessionPoint[];
  colors: PhysicalChartColors;
  unit: string;
}>(
  () =>
    import('recharts').then((mod) => {
      const { LineChart: LC, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } = mod;
      return function Chart({
        data,
        colors,
        unit,
      }: {
        data: PhysicalTestSessionPoint[];
        colors: PhysicalChartColors;
        unit: string;
      }) {
        return (
          <ResponsiveContainer width="100%" height={160}>
            <LC data={data} margin={{ top: 8, right: 12, bottom: 5, left: 10 }}>
              <CartesianGrid stroke={colors.grid} strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 9, fill: colors.tick, fontWeight: 900 }}
                tickFormatter={(v: string) => formatDate(v)}
              />
              <YAxis
                tick={{ fontSize: 9, fill: colors.tick, fontWeight: 900 }}
                width={40}
                tickFormatter={(v: number) => formatValue(v, unit)}
              />
              <Tooltip
                content={<PhysicalTestTooltip colors={colors} unit={unit} />}
                cursor={{ stroke: colors.isDark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.2)', strokeWidth: 1 }}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke={colors.primary}
                strokeWidth={2}
                dot={{ r: 3.5, fill: colors.primary }}
                activeDot={{
                  r: 6,
                  fill: colors.primary,
                  stroke: colors.tooltipColor,
                  strokeWidth: 2,
                }}
              />
            </LC>
          </ResponsiveContainer>
        );
      };
    }),
  { ssr: false, loading: () => <Skeleton className="h-40 w-full" /> },
);

export function PhysicalTab() {
  const { id: playerId } = useParams();
  const { tests } = useTestsStore();
  const chartColors = useChartColors();

  // Usa direttamente lo store `tests` mantenuto sincronizzato da usePrefetch via onSnapshot,
  // evitando una query Firestore ridondante su `physicalTests` ad ogni apertura scheda.
  const byTestName = useMemo(
    () => buildPhysicalTestGroups(tests, playerId as string),
    [tests, playerId],
  );

  if (byTestName.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <Activity className="h-10 text-muted-foreground dark:text-muted-foreground/30 mb-3" />
        <p className="text-xs font-black uppercase text-muted-foreground dark:text-muted-foreground/60">
          Nessun test registrato per questo giocatore
        </p>
        <Link
          href="/allenamento/test"
          className="mt-3 text-[10px] font-black uppercase text-primary dark:text-brand-green flex items-center gap-1 hover:underline"
        >
          Vai ai Test Fisici <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {byTestName.map((group) => (
        <Card
          key={group.testName}
          className="rounded-3xl bg-card dark:bg-black/40 border border-border dark:border-brand-green/20 overflow-hidden"
        >
          <CardHeader className="pb-0 px-4 pt-4">
            <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground dark:text-white/30 flex items-center gap-2">
              <TrendingUp className="h-3.5 w-3.5 text-primary dark:text-brand-green" />
              {group.testName} - {group.unit}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-2 px-2 pb-4">
            <LineChart data={group.sessions} colors={chartColors} unit={group.unit} />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
