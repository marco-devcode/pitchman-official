"use client";

import { useStatsStore } from "@/store/useStatsStore";
import { Card, CardContent } from "@/components/ui/card";
import { Home, Plane } from "lucide-react";
import { cn } from "@/lib/utils";
import { AdvancedStatsSection } from "./advanced-stats-section";

export function TeamRecord() {
    const { teamRecord, homeRecord, awayRecord } = useStatsStore();

    if (!teamRecord) {
        return <p className="text-center py-10 text-muted-foreground">Nessun dato disponibile.</p>;
    }

    const goalDifference = teamRecord.goalsFor - teamRecord.goalsAgainst;
    const total = teamRecord.matchesPlayed;

    const winPct = total > 0 ? Math.round((teamRecord.wins / total) * 100) : 0;
    const drawPct = total > 0 ? Math.round((teamRecord.draws / total) * 100) : 0;
    const lossPct = total > 0 ? Math.round((teamRecord.losses / total) * 100) : 0;

    const avgScored = total > 0 ? (teamRecord.goalsFor / total).toFixed(2) : "0.00";
    const avgConceded = total > 0 ? (teamRecord.goalsAgainst / total).toFixed(2) : "0.00";

    return (
        <div className="space-y-3">
            {/* Card riepilogo unica stile SofaScore */}
            <Card className="bg-card dark:bg-black/60 border border-border dark:border-white/10 shadow-sm rounded-2xl overflow-hidden">
                <CardContent className="p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                            Riepilogo Stagione
                        </span>
                        <span className="text-xs font-black tabular-nums text-foreground dark:text-white">
                            {total} {total === 1 ? "Gara" : "Gare"}
                        </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-xl px-2 py-2 bg-[hsl(var(--win-deep)/0.14)] dark:bg-[hsl(var(--win)/0.16)] text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))]">
                            <p className="text-[9px] font-black uppercase tracking-wider">Vittorie</p>
                            <p className="text-lg font-black tabular-nums leading-tight mt-0.5">
                                {teamRecord.wins}{" "}
                                <span className="text-[10px] font-bold opacity-80">({winPct}%)</span>
                            </p>
                        </div>

                        <div className="rounded-xl px-2 py-2 bg-[hsl(var(--draw)/0.2)] text-muted-foreground dark:text-slate-300">
                            <p className="text-[9px] font-black uppercase tracking-wider">Pareggi</p>
                            <p className="text-lg font-black tabular-nums leading-tight mt-0.5">
                                {teamRecord.draws}{" "}
                                <span className="text-[10px] font-bold opacity-80">({drawPct}%)</span>
                            </p>
                        </div>

                        <div className="rounded-xl px-2 py-2 bg-[hsl(var(--loss)/0.14)] dark:bg-[hsl(var(--loss)/0.16)] text-[hsl(var(--loss-deep))] dark:text-[hsl(var(--loss))]">
                            <p className="text-[9px] font-black uppercase tracking-wider">Sconfitte</p>
                            <p className="text-lg font-black tabular-nums leading-tight mt-0.5">
                                {teamRecord.losses}{" "}
                                <span className="text-[10px] font-bold opacity-80">({lossPct}%)</span>
                            </p>
                        </div>
                    </div>

                    <div className="h-2 w-full rounded-full overflow-hidden flex bg-muted dark:bg-white/5">
                        {total > 0 && (
                            <>
                                {teamRecord.wins > 0 && (
                                    <div
                                        className="h-full bg-[hsl(var(--win-deep))] dark:bg-[hsl(var(--win))] transition-all duration-500"
                                        style={{ width: `${(teamRecord.wins / total) * 100}%` }}
                                    />
                                )}
                                {teamRecord.draws > 0 && (
                                    <div
                                        className="h-full bg-[hsl(var(--draw))] transition-all duration-500"
                                        style={{ width: `${(teamRecord.draws / total) * 100}%` }}
                                    />
                                )}
                                {teamRecord.losses > 0 && (
                                    <div
                                        className="h-full bg-[hsl(var(--loss))] transition-all duration-500"
                                        style={{ width: `${(teamRecord.losses / total) * 100}%` }}
                                    />
                                )}
                            </>
                        )}
                    </div>

                    <div className="divide-y divide-border/70 dark:divide-white/[0.06] text-xs pt-0.5">
                        <div className="flex items-center justify-between py-2">
                            <span className="text-muted-foreground font-semibold">Gol fatti / subiti</span>
                            <span className="flex items-center gap-2 font-black tabular-nums text-foreground dark:text-white">
                                <span>{teamRecord.goalsFor} - {teamRecord.goalsAgainst}</span>
                                <span
                                    className={cn(
                                        "px-1.5 py-0.5 rounded-md text-[10px] font-black",
                                        goalDifference > 0
                                            ? "bg-[hsl(var(--win-deep)/0.14)] dark:bg-[hsl(var(--win)/0.16)] text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))]"
                                            : goalDifference < 0
                                                ? "bg-[hsl(var(--loss)/0.14)] dark:bg-[hsl(var(--loss)/0.16)] text-[hsl(var(--loss-deep))] dark:text-[hsl(var(--loss))]"
                                                : "bg-[hsl(var(--draw)/0.2)] text-muted-foreground dark:text-slate-300"
                                    )}
                                >
                                    {goalDifference > 0 ? `+${goalDifference}` : goalDifference}
                                </span>
                            </span>
                        </div>
                        <div className="flex items-center justify-between py-2">
                            <span className="text-muted-foreground font-semibold">Media gol fatti / gara</span>
                            <span className="font-black tabular-nums text-foreground dark:text-white">{avgScored}</span>
                        </div>
                        <div className="flex items-center justify-between py-2 pb-0">
                            <span className="text-muted-foreground font-semibold">Media gol subiti / gara</span>
                            <span className="font-black tabular-nums text-foreground dark:text-white">{avgConceded}</span>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Confronto compatto In Casa / Trasferta */}
            {(homeRecord || awayRecord) && (
                <div className="grid grid-cols-2 gap-2">
                    {homeRecord && (
                        <div className="bg-card dark:bg-black/60 border border-border dark:border-white/10 rounded-2xl p-3 space-y-1 shadow-sm">
                            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                                <Home className="h-3.5 w-3.5 text-primary dark:text-brand-green" />
                                <span>In Casa</span>
                            </div>
                            <p className="text-xs font-black tabular-nums text-foreground dark:text-white">
                                <span className="text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))]">{homeRecord.wins}V</span>
                                <span className="text-muted-foreground/40 mx-1">·</span>
                                <span className="text-muted-foreground dark:text-slate-300">{homeRecord.draws}N</span>
                                <span className="text-muted-foreground/40 mx-1">·</span>
                                <span className="text-[hsl(var(--loss-deep))] dark:text-[hsl(var(--loss))]">{homeRecord.losses}P</span>
                            </p>
                            <p className="text-[10px] font-semibold text-muted-foreground tabular-nums">
                                GF {homeRecord.goalsFor} / GS {homeRecord.goalsAgainst}
                            </p>
                        </div>
                    )}
                    {awayRecord && (
                        <div className="bg-card dark:bg-black/60 border border-border dark:border-white/10 rounded-2xl p-3 space-y-1 shadow-sm">
                            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                                <Plane className="h-3.5 w-3.5 text-primary dark:text-brand-green" />
                                <span>Trasferta</span>
                            </div>
                            <p className="text-xs font-black tabular-nums text-foreground dark:text-white">
                                <span className="text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))]">{awayRecord.wins}V</span>
                                <span className="text-muted-foreground/40 mx-1">·</span>
                                <span className="text-muted-foreground dark:text-slate-300">{awayRecord.draws}N</span>
                                <span className="text-muted-foreground/40 mx-1">·</span>
                                <span className="text-[hsl(var(--loss-deep))] dark:text-[hsl(var(--loss))]">{awayRecord.losses}P</span>
                            </p>
                            <p className="text-[10px] font-semibold text-muted-foreground tabular-nums">
                                GF {awayRecord.goalsFor} / GS {awayRecord.goalsAgainst}
                            </p>
                        </div>
                    )}
                </div>
            )}

            <AdvancedStatsSection />
        </div>
    );
}
