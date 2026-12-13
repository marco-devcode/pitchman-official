"use client";

import { useStatsStore } from "@/store/useStatsStore";
import { Pie, PieChart, ResponsiveContainer, Cell, Tooltip } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer } from "@/components/ui/chart";
import { useThemeCharts } from "@/lib/design-tokens";

interface PieEntry {
    name: string;
    value: number;
    fill: string;
}

interface RecordLike {
    wins?: number;
    draws?: number;
    losses?: number;
    matchesPlayed?: number;
}

export function VenueStatsCharts() {
    const { teamRecord, homeRecord, awayRecord } = useStatsStore();
    const charts = useThemeCharts();
    const isDark = charts.isDark;

    // Colori semantici fissi per gli esiti: indipendenti dal tema scelto.
    const WIN_COLOR = isDark ? "#22c55e" : "#16a34a";
    const DRAW_COLOR = isDark ? "#94a3b8" : "#64748b";
    const LOSS_COLOR = isDark ? "#f43f5e" : "#e11d48";

    const TOOLTIP_BG = isDark ? "rgba(0,0,0,0.92)" : "rgba(255,255,255,0.97)";
    const TOOLTIP_BORDER = charts.grid;
    const TOOLTIP_COLOR = charts.text;

    if (!teamRecord || teamRecord.matchesPlayed === 0) return null;

    const prepareData = (record: RecordLike): PieEntry[] => [
        { name: "Vittorie", value: record.wins ?? 0, fill: WIN_COLOR },
        { name: "Pareggi", value: record.draws ?? 0, fill: DRAW_COLOR },
        { name: "Sconfitte", value: record.losses ?? 0, fill: LOSS_COLOR },
    ].filter((d) => d.value > 0);

    const chartConfig = { value: { label: "Partite" } };

    const SmallPieChart = ({ title, data, total }: { title: string; data: PieEntry[]; total: number }) => (
        <div className="flex flex-col items-center">
            <h4 className="text-[9px] font-black uppercase mb-1 tracking-widest text-muted-foreground">{title}</h4>
            <div className="h-24 w-24 relative">
                <ChartContainer config={chartConfig} className="h-full w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={data}
                                dataKey="value"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                innerRadius={22}
                                outerRadius={34}
                                paddingAngle={2}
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
                    <span className="text-base font-black leading-none tabular-nums text-foreground">{total}</span>
                    <span className="text-[8px] font-black text-muted-foreground uppercase tracking-widest">Gare</span>
                </div>
            </div>
        </div>
    );

    return (
        <Card className="bg-card dark:bg-black/60 border border-border dark:border-white/10 shadow-sm rounded-2xl overflow-hidden">
            <CardHeader className="p-3.5 pb-1 space-y-0.5">
                <CardTitle className="text-xs font-black uppercase tracking-widest text-foreground dark:text-white">
                    Statistiche Risultati
                </CardTitle>
                <CardDescription className="text-[10px] font-semibold text-muted-foreground">
                    Distribuzione esiti Totale, In Casa e Trasferta.
                </CardDescription>
            </CardHeader>
            <CardContent className="p-3.5 pt-2">
                <div className="grid grid-cols-3 gap-1">
                    <SmallPieChart title="Totale" data={prepareData(teamRecord)} total={teamRecord.matchesPlayed} />
                    <SmallPieChart title="In Casa" data={prepareData(homeRecord ?? {})} total={homeRecord?.matchesPlayed ?? 0} />
                    <SmallPieChart title="Trasferta" data={prepareData(awayRecord ?? {})} total={awayRecord?.matchesPlayed ?? 0} />
                </div>
                <div className="flex justify-center gap-4 mt-2.5 pt-2.5 border-t border-border/70 dark:border-white/[0.06]">
                    <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: WIN_COLOR }} />
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Vittoria</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: DRAW_COLOR }} />
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Pareggio</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: LOSS_COLOR }} />
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Sconfitta</span>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
