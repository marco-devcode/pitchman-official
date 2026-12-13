"use client";

import { useStatsStore } from "@/store/useStatsStore";
import { Pie, PieChart, ResponsiveContainer, Cell, Tooltip } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer } from "@/components/ui/chart";
import { GiSoccerBall } from "react-icons/gi";
import { useThemeCharts } from "@/lib/design-tokens";

interface PieEntry {
    name: string;
    value: number;
    fill: string;
}

export function GoalVenueCharts() {
    const { homeRecord, awayRecord } = useStatsStore();
    const charts = useThemeCharts();
    const isDark = charts.isDark;

    // Alto contrasto Casa/Trasferta:
    // Gol Fatti: verde chiaro (Casa) vs verde scuro (Trasferta)
    // Gol Subiti: rosso chiaro (Casa) vs rosso scuro (Trasferta)
    const SCORED_HOME = isDark ? "#4ade80" : "#22c55e";
    const SCORED_AWAY = isDark ? "#15803d" : "#14532d";
    const CONCEDED_HOME = isDark ? "#fb7185" : "#f43f5e";
    const CONCEDED_AWAY = isDark ? "#9f1239" : "#881337";

    const TOOLTIP_BG = isDark ? "rgba(0,0,0,0.92)" : "rgba(255,255,255,0.97)";
    const TOOLTIP_BORDER = charts.grid;
    const TOOLTIP_COLOR = charts.text;

    if (!homeRecord || !awayRecord) return null;
    if (homeRecord.matchesPlayed === 0 && awayRecord.matchesPlayed === 0) return null;

    const scoredData: PieEntry[] = [
        { name: "In Casa", value: homeRecord.goalsFor, fill: SCORED_HOME },
        { name: "Trasferta", value: awayRecord.goalsFor, fill: SCORED_AWAY },
    ].filter((d) => d.value > 0);

    const concededData: PieEntry[] = [
        { name: "In Casa", value: homeRecord.goalsAgainst, fill: CONCEDED_HOME },
        { name: "Trasferta", value: awayRecord.goalsAgainst, fill: CONCEDED_AWAY },
    ].filter((d) => d.value > 0);

    const chartConfig = { value: { label: "Gol" } };

    const GoalPieChart = ({
        title,
        data,
        total,
        homeColor,
        awayColor,
        homeValue,
        awayValue,
    }: {
        title: string;
        data: PieEntry[];
        total: number;
        homeColor: string;
        awayColor: string;
        homeValue: number;
        awayValue: number;
    }) => (
        <div className="flex flex-col items-center">
            <h4 className="text-[9px] font-black uppercase mb-1 tracking-widest text-muted-foreground">{title}</h4>
            <div className="h-28 w-28 relative">
                <ChartContainer config={chartConfig} className="h-full w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={data}
                                dataKey="value"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                innerRadius={26}
                                outerRadius={40}
                                paddingAngle={3}
                                stroke="none"
                            >
                                {data.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.fill} />
                                ))}
                            </Pie>
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: TOOLTIP_BG,
                                    borderRadius: 12,
                                    border: `1px solid ${TOOLTIP_BORDER}`,
                                    fontSize: 11,
                                    color: TOOLTIP_COLOR,
                                    fontWeight: 700,
                                }}
                                itemStyle={{ color: TOOLTIP_COLOR }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                </ChartContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-lg font-black leading-none tabular-nums text-foreground">{total}</span>
                    <span className="text-[8px] font-black text-muted-foreground uppercase tracking-widest">Tot</span>
                </div>
            </div>
            <div className="flex items-center justify-center gap-3 mt-1.5 text-[10px] font-bold tabular-nums text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: homeColor }} />
                    Casa {homeValue}
                </span>
                <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: awayColor }} />
                    Trasf. {awayValue}
                </span>
            </div>
        </div>
    );

    return (
        <Card className="bg-card dark:bg-black/60 border border-border dark:border-white/10 shadow-sm rounded-2xl overflow-hidden">
            <CardHeader className="p-3.5 pb-1 space-y-0.5">
                <CardTitle className="text-xs font-black uppercase tracking-widest text-foreground dark:text-white flex items-center gap-1.5">
                    <GiSoccerBall className="h-3.5 w-3.5 text-primary dark:text-brand-green" />
                    Differenza Reti
                </CardTitle>
                <CardDescription className="text-[10px] font-semibold text-muted-foreground">
                    Gol fatti e subiti tra casa e trasferta.
                </CardDescription>
            </CardHeader>
            <CardContent className="p-3.5 pt-2">
                <div className="grid grid-cols-2 gap-3">
                    <GoalPieChart
                        title="Gol Fatti"
                        data={scoredData}
                        total={homeRecord.goalsFor + awayRecord.goalsFor}
                        homeColor={SCORED_HOME}
                        awayColor={SCORED_AWAY}
                        homeValue={homeRecord.goalsFor}
                        awayValue={awayRecord.goalsFor}
                    />
                    <GoalPieChart
                        title="Gol Subiti"
                        data={concededData}
                        total={homeRecord.goalsAgainst + awayRecord.goalsAgainst}
                        homeColor={CONCEDED_HOME}
                        awayColor={CONCEDED_AWAY}
                        homeValue={homeRecord.goalsAgainst}
                        awayValue={awayRecord.goalsAgainst}
                    />
                </div>
            </CardContent>
        </Card>
    );
}
