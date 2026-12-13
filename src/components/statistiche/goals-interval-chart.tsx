"use client";

import { useMemo } from "react";
import { useStatsStore } from "@/store/useStatsStore";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer } from "@/components/ui/chart";
import { useThemeCharts } from "@/lib/design-tokens";

interface CombinedInterval {
    name: string;
    scored: number;
    conceded: number;
}

export function GoalsIntervalChart() {
    const goalsIntervals = useStatsStore((s) => s.goalsIntervals);
    const goalsConcededIntervals = useStatsStore((s) => s.goalsConcededIntervals);
    const charts = useThemeCharts();
    const isDark = charts.isDark;

    const SCORED_COLOR = isDark ? "#22c55e" : "#16a34a";
    const CONCEDED_COLOR = isDark ? "#f43f5e" : "#e11d48";
    const GRID_COLOR = charts.grid;
    const TICK_COLOR = isDark ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.5)";
    const TOOLTIP_BG = isDark ? "rgba(0,0,0,0.92)" : "rgba(255,255,255,0.97)";
    const TOOLTIP_BORDER = charts.grid;
    const TOOLTIP_COLOR = charts.text;

    const { chartData, totalScored, totalConceded } = useMemo(() => {
        const order: string[] = [];
        const byName = new Map<string, CombinedInterval>();

        const ensure = (name: string) => {
            let row = byName.get(name);
            if (!row) {
                row = { name, scored: 0, conceded: 0 };
                byName.set(name, row);
                order.push(name);
            }
            return row;
        };

        let scoredSum = 0;
        for (const item of goalsIntervals) {
            ensure(item.name).scored = item.value;
            scoredSum += item.value;
        }

        let concededSum = 0;
        for (const item of goalsConcededIntervals) {
            ensure(item.name).conceded = item.value;
            concededSum += item.value;
        }

        return {
            chartData: order.map((name) => byName.get(name) as CombinedInterval),
            totalScored: scoredSum,
            totalConceded: concededSum,
        };
    }, [goalsIntervals, goalsConcededIntervals]);

    const hasAnyData = totalScored > 0 || totalConceded > 0;

    if (!hasAnyData) {
        return (
            <Card className="bg-card dark:bg-black/60 border border-border dark:border-white/10 shadow-sm rounded-2xl overflow-hidden">
                <CardHeader className="p-3.5 pb-1 space-y-0.5">
                    <CardTitle className="text-xs font-black uppercase tracking-widest text-foreground dark:text-white">
                        Gol per Intervallo
                    </CardTitle>
                    <CardDescription className="text-[10px] font-semibold text-muted-foreground">
                        Gol fatti e subiti nei diversi momenti della gara.
                    </CardDescription>
                </CardHeader>
                <CardContent className="p-3.5 pt-2">
                    <p className="text-xs font-bold text-muted-foreground/70 uppercase tracking-widest text-center py-6">
                        Nessun gol registrato finora.
                    </p>
                </CardContent>
            </Card>
        );
    }

    const chartConfig = {
        scored: { label: "Gol Fatti", color: SCORED_COLOR },
        conceded: { label: "Gol Subiti", color: CONCEDED_COLOR },
    };

    return (
        <Card className="bg-card dark:bg-black/60 border border-border dark:border-white/10 shadow-sm rounded-2xl overflow-hidden">
            <CardHeader className="p-3.5 pb-1 space-y-0.5">
                <CardTitle className="text-xs font-black uppercase tracking-widest text-foreground dark:text-white">
                    Gol per Intervallo
                </CardTitle>
                <CardDescription className="text-[10px] font-semibold text-muted-foreground">
                    Confronto diretto tra gol fatti e subiti per fascia oraria.
                </CardDescription>
            </CardHeader>
            <CardContent className="p-3.5 pt-2">
                <ChartContainer config={chartConfig} className="min-h-[175px] w-full">
                    <ResponsiveContainer width="100%" height={175}>
                        <BarChart data={chartData} margin={{ top: 10, right: 8, left: -24, bottom: 0 }} barGap={4}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={GRID_COLOR} />
                            <XAxis
                                dataKey="name"
                                tickLine={false}
                                axisLine={false}
                                tickMargin={6}
                                tick={{ fontSize: 10, fontWeight: 700, fill: TICK_COLOR }}
                            />
                            <YAxis
                                allowDecimals={false}
                                tickLine={false}
                                axisLine={false}
                                tick={{ fontSize: 10, fontWeight: 700, fill: TICK_COLOR }}
                            />
                            <Tooltip
                                cursor={{ fill: isDark ? "rgba(255,255,255,0.04)" : "rgba(15,23,42,0.04)" }}
                                content={({ active, payload, label }) => {
                                    if (!active || !payload || !payload.length) return null;
                                    const row = payload[0].payload as CombinedInterval;
                                    return (
                                        <div
                                            style={{
                                                backgroundColor: TOOLTIP_BG,
                                                border: `1px solid ${TOOLTIP_BORDER}`,
                                                borderRadius: 12,
                                                padding: "8px 12px",
                                                fontSize: 11,
                                                color: TOOLTIP_COLOR,
                                                minWidth: 130,
                                            }}
                                        >
                                            <p className="text-[10px] font-black uppercase tracking-wider opacity-60 mb-1.5">
                                                {label}
                                            </p>
                                            <div className="flex items-center justify-between gap-4 font-bold">
                                                <span style={{ color: SCORED_COLOR }}>Gol Fatti</span>
                                                <span className="tabular-nums font-black">{row.scored}</span>
                                            </div>
                                            <div className="flex items-center justify-between gap-4 font-bold mt-0.5">
                                                <span style={{ color: CONCEDED_COLOR }}>Gol Subiti</span>
                                                <span className="tabular-nums font-black">{row.conceded}</span>
                                            </div>
                                        </div>
                                    );
                                }}
                            />
                            <Bar dataKey="scored" name="Gol Fatti" fill={SCORED_COLOR} radius={[5, 5, 0, 0]} maxBarSize={24} />
                            <Bar dataKey="conceded" name="Gol Subiti" fill={CONCEDED_COLOR} radius={[5, 5, 0, 0]} maxBarSize={24} />
                        </BarChart>
                    </ResponsiveContainer>
                </ChartContainer>
                <div className="flex justify-center gap-4 mt-2 pt-2 border-t border-border/70 dark:border-white/[0.06]">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: SCORED_COLOR }} />
                        <span>Gol Fatti ({totalScored})</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: CONCEDED_COLOR }} />
                        <span>Gol Subiti ({totalConceded})</span>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
