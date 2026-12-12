"use client";

import { useStatsStore } from "@/store/useStatsStore";
import { Pie, PieChart, ResponsiveContainer, Cell, Tooltip, Legend } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer } from "@/components/ui/chart";
import { COLORS, useThemeCharts } from "@/lib/design-tokens";

interface IntervalEntry {
    name: string;
    value: number;
    fill: string;
}

interface PieLabelProps {
    name?: string;
    percent?: number;
    value?: number;
}

interface IntervalDonutPanelProps {
    title: string;
    data: IntervalEntry[];
    colors: string[];
    emptyText: string;
    chartConfig: { value: { label: string } };
    tooltipBg: string;
    tooltipBorder: string;
    tooltipColor: string;
    legendColor: string;
}

function IntervalDonutPanel({
    title,
    data,
    colors,
    emptyText,
    chartConfig,
    tooltipBg,
    tooltipBorder,
    tooltipColor,
    legendColor,
}: IntervalDonutPanelProps) {
    const hasData = data.some((item) => item.value > 0);

    return (
        <div className="flex flex-col">
            <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground text-center mb-2">
                {title}
            </h4>
            {!hasData ? (
                <div className="min-h-[300px] flex items-center justify-center">
                    <p className="text-sm font-bold text-muted-foreground dark:text-muted-foreground/60 uppercase tracking-widest text-center opacity-50">
                        {emptyText}
                    </p>
                </div>
            ) : (
                <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie
                                data={data}
                                dataKey="value"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                innerRadius={55}
                                outerRadius={75}
                                paddingAngle={8}
                                stroke="none"
                                label={({ name, percent, value }: PieLabelProps) =>
                                    value && value > 0
                                        ? `${name ?? ""} (${((percent ?? 0) * 100).toFixed(0)}%)`
                                        : ""
                                }
                                labelLine={false}
                            >
                                {data.map((entry, index) => (
                                    <Cell
                                        key={`cell-${entry.name}-${index}`}
                                        fill={colors[index % colors.length]}
                                        className="hover:opacity-80 transition-opacity cursor-pointer"
                                    />
                                ))}
                            </Pie>
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: tooltipBg,
                                    borderRadius: 16,
                                    border: `1px solid ${tooltipBorder}`,
                                    color: tooltipColor,
                                    fontSize: 12,
                                    fontWeight: 900,
                                }}
                                itemStyle={{ color: tooltipColor }}
                            />
                            <Legend
                                iconType="circle"
                                wrapperStyle={{
                                    paddingTop: 20,
                                    fontSize: 10,
                                    fontWeight: 900,
                                    textTransform: "uppercase",
                                    letterSpacing: "0.1em",
                                    color: legendColor,
                                }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                </ChartContainer>
            )}
        </div>
    );
}

export function GoalsIntervalChart() {
    const goalsIntervals = useStatsStore((s) => s.goalsIntervals);
    const goalsConcededIntervals = useStatsStore((s) => s.goalsConcededIntervals);
    const charts = useThemeCharts();
    const isDark = charts.isDark;

    const TOOLTIP_BG = isDark ? "rgba(0,0,0,0.92)" : "rgba(255,255,255,0.97)";
    const TOOLTIP_BORDER = charts.grid;
    const TOOLTIP_COLOR = charts.text;
    const LEGEND_COLOR = isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.55)";

    const hasScoredData = goalsIntervals.some((item) => item.value > 0);
    const hasConcededData = goalsConcededIntervals.some((item) => item.value > 0);

    if (!hasScoredData && !hasConcededData) {
        return (
            <Card className="bg-card border border-primary/20 dark:border-brand-green/30 shadow-sm dark:shadow-themesoft rounded-3xl overflow-hidden backdrop-blur-sm">
                <CardHeader className="pb-2">
                    <CardTitle className="text-base font-black uppercase tracking-tight text-primary dark:text-white">
                        Gol per Intervallo
                    </CardTitle>
                    <CardDescription className="text-[10px] font-black uppercase text-muted-foreground dark:text-muted-foreground/60 tracking-wider">
                        Distribuzione dei gol fatti e subiti nei diversi momenti della gara.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-sm font-bold text-muted-foreground dark:text-muted-foreground/60 uppercase tracking-widest text-center py-10 opacity-50">
                        Nessun gol registrato finora.
                    </p>
                </CardContent>
            </Card>
        );
    }

    const chartConfig = { value: { label: "Gol" } };
    const SCORED_COLORS = [charts.primary, charts.secondary, charts.primaryGlow];
    const CONCEDED_COLORS = ["#e11d48", COLORS.functional.loss, "#fda4af"];

    return (
        <Card className="bg-card border border-primary/20 dark:border-brand-green/30 shadow-sm dark:shadow-themesoft rounded-3xl overflow-hidden backdrop-blur-sm">
            <CardHeader className="pb-2">
                <CardTitle className="text-base font-black uppercase tracking-tight text-primary dark:text-white">
                    Gol per Intervallo
                </CardTitle>
                <CardDescription className="text-[10px] font-black uppercase text-muted-foreground dark:text-muted-foreground/60 tracking-wider">
                    Distribuzione dei gol fatti e subiti nei diversi momenti della gara.
                </CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <IntervalDonutPanel
                        title="Gol Fatti"
                        data={goalsIntervals}
                        colors={SCORED_COLORS}
                        emptyText="Nessun gol segnato finora."
                        chartConfig={chartConfig}
                        tooltipBg={TOOLTIP_BG}
                        tooltipBorder={TOOLTIP_BORDER}
                        tooltipColor={TOOLTIP_COLOR}
                        legendColor={LEGEND_COLOR}
                    />
                    <IntervalDonutPanel
                        title="Gol Subiti"
                        data={goalsConcededIntervals}
                        colors={CONCEDED_COLORS}
                        emptyText="Nessun gol subito finora."
                        chartConfig={chartConfig}
                        tooltipBg={TOOLTIP_BG}
                        tooltipBorder={TOOLTIP_BORDER}
                        tooltipColor={TOOLTIP_COLOR}
                        legendColor={LEGEND_COLOR}
                    />
                </div>
            </CardContent>
        </Card>
    );
}
