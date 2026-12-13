"use client";

import { useStatsStore } from "@/store/useStatsStore";
import { Line, LineChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis, Tooltip, ReferenceLine } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer } from "@/components/ui/chart";
import { useThemeCharts } from "@/lib/design-tokens";

interface TrendPoint {
    date: string;
    opponent: string;
    value: number;
}

interface CustomDotProps {
    cx?: number;
    cy?: number;
    payload?: TrendPoint;
}

export function TeamPerformanceChart() {
    const { teamTrend } = useStatsStore();
    const charts = useThemeCharts();
    const isDark = charts.isDark;

    // Colori semantici fissi per gli esiti: indipendenti dal tema.
    const WIN_COLOR = isDark ? "#22c55e" : "#16a34a";
    const DRAW_COLOR = isDark ? "#94a3b8" : "#64748b";
    const LOSS_COLOR = isDark ? "#f43f5e" : "#e11d48";
    const LINE_COLOR = isDark ? "rgba(255,255,255,0.28)" : "rgba(15,23,42,0.22)";

    const GRID_COLOR = charts.grid;
    const TICK_COLOR = isDark ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.5)";
    const TOOLTIP_BG = isDark ? "rgba(0,0,0,0.92)" : "rgba(255,255,255,0.97)";
    const TOOLTIP_BORDER = charts.grid;
    const TOOLTIP_TEXT = charts.text;
    const TOOLTIP_SUB = isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)";

    const getOutcomeColor = (val: number) =>
        val === 1 ? WIN_COLOR : val === -1 ? LOSS_COLOR : DRAW_COLOR;

    if (!teamTrend || teamTrend.length === 0) {
        return (
            <Card className="bg-card dark:bg-black/60 border border-border dark:border-white/10 rounded-2xl">
                <CardHeader className="p-3.5 pb-1">
                    <CardTitle className="text-xs font-black uppercase tracking-widest dark:text-white">
                        Andamento Risultati
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-3.5 pt-2">
                    <p className="text-xs text-muted-foreground">Registra una partita per vedere l&apos;andamento.</p>
                </CardContent>
            </Card>
        );
    }

    const chartConfig = {
        value: { label: "Esito", color: WIN_COLOR },
    };

    const renderDot = (props: CustomDotProps) => {
        const { cx, cy, payload } = props;
        if (cx == null || cy == null || !payload) return <g key="empty" />;
        const color = getOutcomeColor(payload.value);
        return (
            <circle
                key={`${payload.date}-${payload.opponent}-${cx}`}
                cx={cx}
                cy={cy}
                r={4.5}
                fill={color}
                stroke={isDark ? "#0a0a0a" : "#ffffff"}
                strokeWidth={1.5}
            />
        );
    };

    return (
        <Card className="bg-card dark:bg-black/60 border border-border dark:border-white/10 shadow-sm rounded-2xl overflow-hidden">
            <CardHeader className="p-3.5 pb-1 space-y-0.5">
                <CardTitle className="text-xs font-black uppercase tracking-widest text-foreground dark:text-white">
                    Andamento Risultati
                </CardTitle>
                <CardDescription className="text-[10px] font-semibold text-muted-foreground">
                    Sequenza cronologica di Vittorie (V), Pareggi (N) e Sconfitte (P).
                </CardDescription>
            </CardHeader>
            <CardContent className="p-3.5 pt-2">
                <ChartContainer config={chartConfig} className="min-h-[165px] w-full">
                    <ResponsiveContainer width="100%" height={165}>
                        <LineChart data={teamTrend} margin={{ top: 12, right: 12, left: -24, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={GRID_COLOR} />
                            <XAxis
                                dataKey="date"
                                tickLine={false}
                                axisLine={false}
                                tickMargin={8}
                                tick={{ fontSize: 9, fontWeight: 700, fill: TICK_COLOR }}
                            />
                            <YAxis
                                domain={[-1.25, 1.25]}
                                ticks={[-1, 0, 1]}
                                tickFormatter={(val: number) => {
                                    if (val === 1) return "V";
                                    if (val === -1) return "P";
                                    return "N";
                                }}
                                tickLine={false}
                                axisLine={false}
                                tick={{ fontSize: 10, fontWeight: 900, fill: TICK_COLOR }}
                            />
                            <Tooltip
                                content={({ active, payload }) => {
                                    if (active && payload && payload.length) {
                                        const data = payload[0].payload as TrendPoint;
                                        const resultLabel =
                                            data.value === 1 ? "Vittoria" : data.value === -1 ? "Sconfitta" : "Pareggio";
                                        const resultColor = getOutcomeColor(data.value);

                                        return (
                                            <div
                                                style={{
                                                    backgroundColor: TOOLTIP_BG,
                                                    border: `1px solid ${TOOLTIP_BORDER}`,
                                                    borderRadius: 12,
                                                    padding: "8px 12px",
                                                    fontSize: 10,
                                                    minWidth: 130,
                                                    color: TOOLTIP_TEXT,
                                                }}
                                            >
                                                <p style={{ color: TOOLTIP_SUB, fontWeight: 800, textTransform: "uppercase", marginBottom: 4 }}>
                                                    {data.date}
                                                </p>
                                                <p style={{ color: TOOLTIP_TEXT, fontWeight: 900, fontSize: 12, textTransform: "uppercase", marginBottom: 4 }}>
                                                    {data.opponent}
                                                </p>
                                                <p style={{ color: resultColor, fontWeight: 900, fontSize: 12, textTransform: "uppercase" }}>
                                                    {resultLabel}
                                                </p>
                                            </div>
                                        );
                                    }
                                    return null;
                                }}
                            />
                            <ReferenceLine y={0} stroke={GRID_COLOR} />
                            <Line
                                type="monotone"
                                dataKey="value"
                                stroke={LINE_COLOR}
                                strokeWidth={2.5}
                                dot={renderDot}
                                activeDot={{ r: 6, strokeWidth: 2, stroke: isDark ? "#0a0a0a" : "#ffffff" }}
                                animationDuration={700}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </ChartContainer>
                <div className="flex justify-center gap-4 mt-2 pt-2 border-t border-border/70 dark:border-white/[0.06]">
                    <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: WIN_COLOR }} />
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Vittoria</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: DRAW_COLOR }} />
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Pareggio</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: LOSS_COLOR }} />
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Sconfitta</span>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
