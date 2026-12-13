"use client";

import { useState } from "react";
import { useStatsStore } from "@/store/useStatsStore";
import { Card, CardContent } from "@/components/ui/card";
import {
    Zap,
    ShieldCheck,
    Target,
    Users,
    Trophy,
    ChevronRight,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

type RankingType = 'defense' | 'efficiency' | 'decisive' | 'amulet';

export function AdvancedStatsSection() {
    const { advancedLeaderboard, playerLeaderboard, loading } = useStatsStore();
    const [defenseType, setDefenseType] = useState<'4' | '3'>('4');
    const [selectedRanking, setSelectedRanking] = useState<RankingType | null>(null);

    if (loading && !advancedLeaderboard) {
        return <Skeleton className="h-48 w-full rounded-2xl" />;
    }

    if (!advancedLeaderboard) {
        return null;
    }

    const { bestCbPair, bestCbTrio = [], bestGaPerStarter, decisiveGoalsLeaders, lowestStarterLossRate } = advancedLeaderboard;

    const mainCbPair = bestCbPair[0];
    const mainCbTrio = bestCbTrio[0];
    const bestGaPlayer = bestGaPerStarter[0];
    const topDecisive = decisiveGoalsLeaders[0];
    const bestLossRatePlayer = lowestStarterLossRate[0];

    const getPlayerName = (id: string) => {
        return playerLeaderboard.find((p) => p.playerId === id)?.name || id;
    };

    const currentBestDefense = defenseType === '4' ? mainCbPair : mainCbTrio;

    const renderRankingList = () => {
        if (!selectedRanking) return null;

        switch (selectedRanking) {
            case 'defense': {
                const defenseData = defenseType === '4' ? bestCbPair : bestCbTrio;
                return (
                    <div className="space-y-2 mt-4">
                        {defenseData.map((item, idx) => (
                            <div
                                key={idx}
                                className="flex items-center justify-between p-3 bg-muted/40 dark:bg-white/5 rounded-xl border border-border/60 dark:border-white/5"
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <span className="text-[10px] font-black w-5 text-muted-foreground shrink-0">#{idx + 1}</span>
                                    <div className="space-y-0.5 min-w-0">
                                        <p className="text-[11px] font-black uppercase tracking-tight text-foreground dark:text-white truncate">
                                            {item.playerIds.map((id: string) => getPlayerName(id)).join(' + ')}
                                        </p>
                                        <p className="text-[10px] font-semibold text-muted-foreground">
                                            {item.matchesTogether} {item.matchesTogether === 1 ? 'gara insieme' : 'gare insieme'}
                                        </p>
                                    </div>
                                </div>
                                <div className="text-right shrink-0 ml-2">
                                    <p className="text-sm font-black tabular-nums text-foreground dark:text-white">
                                        {item.goalsConcededPerMatch.toFixed(2)}
                                    </p>
                                    <p className="text-[9px] font-bold text-muted-foreground uppercase">gol subiti/gara</p>
                                </div>
                            </div>
                        ))}
                    </div>
                );
            }
            case 'efficiency':
                return (
                    <div className="space-y-2 mt-4">
                        {bestGaPerStarter.map((item, idx) => (
                            <div
                                key={idx}
                                className="flex items-center justify-between p-3 bg-muted/40 dark:bg-white/5 rounded-xl border border-border/60 dark:border-white/5"
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <span className="text-[10px] font-black w-5 text-muted-foreground shrink-0">#{idx + 1}</span>
                                    <div className="space-y-0.5 min-w-0">
                                        <p className="text-[11px] font-black uppercase tracking-tight text-foreground dark:text-white truncate">
                                            {getPlayerName(item.playerId)}
                                        </p>
                                        <p className="text-[10px] font-semibold text-muted-foreground">
                                            {item.goals}G · {item.assists}A in {item.starterApps} da titolare
                                        </p>
                                    </div>
                                </div>
                                <div className="text-right shrink-0 ml-2">
                                    <p className="text-sm font-black tabular-nums text-foreground dark:text-white">
                                        {item.gaPerStarter.toFixed(2)}
                                    </p>
                                    <p className="text-[9px] font-bold text-muted-foreground uppercase">G+A / gara</p>
                                </div>
                            </div>
                        ))}
                    </div>
                );
            case 'decisive':
                return (
                    <div className="space-y-2 mt-4">
                        {decisiveGoalsLeaders.map((item, idx) => (
                            <div
                                key={idx}
                                className="flex items-center justify-between p-3 bg-muted/40 dark:bg-white/5 rounded-xl border border-border/60 dark:border-white/5"
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <span className="text-[10px] font-black w-5 text-muted-foreground shrink-0">#{idx + 1}</span>
                                    <p className="text-[11px] font-black uppercase tracking-tight text-foreground dark:text-white truncate">
                                        {getPlayerName(item.playerId)}
                                    </p>
                                </div>
                                <div className="text-right shrink-0 ml-2">
                                    <p className="text-sm font-black tabular-nums text-foreground dark:text-white">
                                        {item.decisiveGoals}
                                    </p>
                                    <p className="text-[9px] font-bold text-muted-foreground uppercase">gol decisivi</p>
                                </div>
                            </div>
                        ))}
                    </div>
                );
            case 'amulet':
                return (
                    <div className="space-y-2 mt-4">
                        {lowestStarterLossRate.map((item, idx) => (
                            <div
                                key={idx}
                                className="flex items-center justify-between p-3 bg-muted/40 dark:bg-white/5 rounded-xl border border-border/60 dark:border-white/5"
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <span className="text-[10px] font-black w-5 text-muted-foreground shrink-0">#{idx + 1}</span>
                                    <div className="space-y-0.5 min-w-0">
                                        <p className="text-[11px] font-black uppercase tracking-tight text-foreground dark:text-white truncate">
                                            {getPlayerName(item.playerId)}
                                        </p>
                                        <p className="text-[10px] font-semibold text-muted-foreground">
                                            {item.starterLosses} {item.starterLosses === 1 ? 'sconfitta' : 'sconfitte'} su {item.starterApps} da titolare
                                        </p>
                                    </div>
                                </div>
                                <div className="text-right shrink-0 ml-2">
                                    <p className="text-sm font-black tabular-nums text-foreground dark:text-white">
                                        {Math.round(item.lossRate * 100)}%
                                    </p>
                                    <p className="text-[9px] font-bold text-muted-foreground uppercase">gare perse</p>
                                </div>
                            </div>
                        ))}
                    </div>
                );
            default:
                return null;
        }
    };

    const getRankingTitle = () => {
        switch (selectedRanking) {
            case 'defense': return "Muro Difensivo";
            case 'efficiency': return "Impatto da Titolare";
            case 'decisive': return "Risolutori";
            case 'amulet': return "Amuleto Squadra";
            default: return "Classifica";
        }
    };

    const getRankingSubtitle = () => {
        switch (selectedRanking) {
            case 'defense': return "Media gol subiti giocando insieme";
            case 'efficiency': return "Gol + Assist medi quando parte titolare";
            case 'decisive': return "Gol che sbloccano o decidono la partita";
            case 'amulet': return "Minor % di sconfitte partendo titolare";
            default: return "Classifica stagionale";
        }
    };

    const getRankingIcon = () => {
        const iconClass = "h-4 w-4 text-foreground dark:text-white";
        switch (selectedRanking) {
            case 'defense': return <ShieldCheck className={iconClass} />;
            case 'efficiency': return <Zap className={iconClass} />;
            case 'decisive': return <Target className={iconClass} />;
            case 'amulet': return <Users className={iconClass} />;
            default: return <Trophy className={iconClass} />;
        }
    };

    return (
        <div className="space-y-2.5 pt-2">
            <div className="flex items-center justify-between gap-2 px-1">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                    Statistiche Avanzate
                </h3>
                <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/70">
                    Tocca per la classifica
                </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {/* 1. MURO DIFENSIVO */}
                <Card
                    onClick={() => setSelectedRanking('defense')}
                    className="cursor-pointer bg-card dark:bg-black/60 border border-border dark:border-white/10 rounded-2xl overflow-hidden transition-colors hover:border-primary/40 dark:hover:border-brand-green/40 group shadow-sm"
                >
                    <CardContent className="p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-foreground dark:text-white">
                                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary dark:text-brand-green" />
                                <span>Muro Difensivo</span>
                            </div>
                            <div className="relative z-10" onClick={(e) => e.stopPropagation()}>
                                <Tabs
                                    value={defenseType}
                                    onValueChange={(v) => setDefenseType(v as '3' | '4')}
                                    className="h-6"
                                >
                                    <TabsList className="bg-muted dark:bg-white/5 border border-border dark:border-white/10 h-6 p-0.5 rounded-lg">
                                        <TabsTrigger
                                            value="4"
                                            className="text-[8px] font-black h-5 px-1.5 rounded data-[state=active]:bg-primary data-[state=active]:text-primary-foreground dark:data-[state=active]:bg-brand-green dark:data-[state=active]:text-primary-foreground uppercase"
                                        >
                                            Dif a 4
                                        </TabsTrigger>
                                        <TabsTrigger
                                            value="3"
                                            className="text-[8px] font-black h-5 px-1.5 rounded data-[state=active]:bg-primary data-[state=active]:text-primary-foreground dark:data-[state=active]:bg-brand-green dark:data-[state=active]:text-primary-foreground uppercase"
                                        >
                                            Dif a 3
                                        </TabsTrigger>
                                    </TabsList>
                                </Tabs>
                            </div>
                        </div>

                        <p className="text-[10px] text-muted-foreground leading-snug">
                            Media gol subiti giocando insieme
                        </p>

                        {currentBestDefense ? (
                            <div className="flex items-end justify-between gap-2 pt-0.5">
                                <div className="min-w-0">
                                    <p className="text-xs font-black uppercase tracking-tight truncate text-foreground dark:text-white">
                                        {currentBestDefense.playerIds.map((id) => getPlayerName(id)).join(' + ')}
                                    </p>
                                    <p className="text-[10px] font-semibold text-muted-foreground">
                                        {currentBestDefense.matchesTogether} {currentBestDefense.matchesTogether === 1 ? 'gara insieme' : 'gare insieme'}
                                    </p>
                                </div>
                                <div className="text-right shrink-0">
                                    <span className="text-xl font-black tabular-nums leading-none text-foreground dark:text-white">
                                        {currentBestDefense.goalsConcededPerMatch.toFixed(2)}
                                    </span>
                                    <p className="text-[9px] font-bold uppercase text-muted-foreground">gol/gara</p>
                                </div>
                            </div>
                        ) : (
                            <p className="text-xs font-bold text-muted-foreground/70 pt-1">Dati insufficienti</p>
                        )}
                    </CardContent>
                </Card>

                {/* 2. IMPATTO DA TITOLARE */}
                <Card
                    onClick={() => setSelectedRanking('efficiency')}
                    className="cursor-pointer bg-card dark:bg-black/60 border border-border dark:border-white/10 rounded-2xl overflow-hidden transition-colors hover:border-primary/40 dark:hover:border-brand-green/40 group shadow-sm"
                >
                    <CardContent className="p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-foreground dark:text-white">
                                <Zap className="h-3.5 w-3.5 shrink-0 text-primary dark:text-brand-green" />
                                <span>Impatto da Titolare</span>
                            </div>
                            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/40 group-hover:translate-x-0.5 transition-transform" />
                        </div>

                        <p className="text-[10px] text-muted-foreground leading-snug">
                            Gol + Assist medi quando parte titolare
                        </p>

                        {bestGaPlayer ? (
                            <div className="flex items-end justify-between gap-2 pt-0.5">
                                <div className="min-w-0">
                                    <p className="text-xs font-black uppercase tracking-tight truncate text-foreground dark:text-white">
                                        {getPlayerName(bestGaPlayer.playerId)}
                                    </p>
                                    <p className="text-[10px] font-semibold text-muted-foreground">
                                        {bestGaPlayer.goals}G · {bestGaPlayer.assists}A in {bestGaPlayer.starterApps} da titolare
                                    </p>
                                </div>
                                <div className="text-right shrink-0">
                                    <span className="text-xl font-black tabular-nums leading-none text-foreground dark:text-white">
                                        {bestGaPlayer.gaPerStarter.toFixed(2)}
                                    </span>
                                    <p className="text-[9px] font-bold uppercase text-muted-foreground">G+A/gara</p>
                                </div>
                            </div>
                        ) : (
                            <p className="text-xs font-bold text-muted-foreground/70 pt-1">Dati insufficienti</p>
                        )}
                    </CardContent>
                </Card>

                {/* 3. RISOLUTORE */}
                <Card
                    onClick={() => setSelectedRanking('decisive')}
                    className="cursor-pointer bg-card dark:bg-black/60 border border-border dark:border-white/10 rounded-2xl overflow-hidden transition-colors hover:border-primary/40 dark:hover:border-brand-green/40 group shadow-sm"
                >
                    <CardContent className="p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-foreground dark:text-white">
                                <Target className="h-3.5 w-3.5 shrink-0 text-primary dark:text-brand-green" />
                                <span>Risolutore</span>
                            </div>
                            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/40 group-hover:translate-x-0.5 transition-transform" />
                        </div>

                        <p className="text-[10px] text-muted-foreground leading-snug">
                            Gol che sbloccano o decidono la partita
                        </p>

                        {topDecisive ? (
                            <div className="flex items-end justify-between gap-2 pt-0.5">
                                <p className="text-xs font-black uppercase tracking-tight truncate text-foreground dark:text-white">
                                    {getPlayerName(topDecisive.playerId)}
                                </p>
                                <div className="text-right shrink-0">
                                    <span className="text-xl font-black tabular-nums leading-none text-foreground dark:text-white">
                                        {topDecisive.decisiveGoals}
                                    </span>
                                    <p className="text-[9px] font-bold uppercase text-muted-foreground">gol decisivi</p>
                                </div>
                            </div>
                        ) : (
                            <p className="text-xs font-bold text-muted-foreground/70 pt-1">Nessun gol decisivo</p>
                        )}
                    </CardContent>
                </Card>

                {/* 4. AMULETO SQUADRA */}
                <Card
                    onClick={() => setSelectedRanking('amulet')}
                    className="cursor-pointer bg-card dark:bg-black/60 border border-border dark:border-white/10 rounded-2xl overflow-hidden transition-colors hover:border-primary/40 dark:hover:border-brand-green/40 group shadow-sm"
                >
                    <CardContent className="p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-foreground dark:text-white">
                                <Users className="h-3.5 w-3.5 shrink-0 text-primary dark:text-brand-green" />
                                <span>Amuleto Squadra</span>
                            </div>
                            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/40 group-hover:translate-x-0.5 transition-transform" />
                        </div>

                        <p className="text-[10px] text-muted-foreground leading-snug">
                            Minor % di sconfitte partendo titolare
                        </p>

                        {bestLossRatePlayer ? (
                            <div className="flex items-end justify-between gap-2 pt-0.5">
                                <div className="min-w-0">
                                    <p className="text-xs font-black uppercase tracking-tight truncate text-foreground dark:text-white">
                                        {getPlayerName(bestLossRatePlayer.playerId)}
                                    </p>
                                    <p className="text-[10px] font-semibold text-muted-foreground">
                                        {bestLossRatePlayer.starterLosses} {bestLossRatePlayer.starterLosses === 1 ? 'sconfitta' : 'sconfitte'} su {bestLossRatePlayer.starterApps} da titolare
                                    </p>
                                </div>
                                <div className="text-right shrink-0">
                                    <span className="text-xl font-black tabular-nums leading-none text-foreground dark:text-white">
                                        {Math.round(bestLossRatePlayer.lossRate * 100)}%
                                    </span>
                                    <p className="text-[9px] font-bold uppercase text-muted-foreground">gare perse</p>
                                </div>
                            </div>
                        ) : (
                            <p className="text-xs font-bold text-muted-foreground/70 pt-1">Dati insufficienti</p>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* RANKING DIALOG */}
            <Dialog open={!!selectedRanking} onOpenChange={(open) => !open && setSelectedRanking(null)}>
                <DialogContent className="max-w-[90vw] sm:max-w-md bg-card dark:bg-black border border-border dark:border-white/10 p-5 rounded-3xl shadow-2xl overflow-hidden">
                    <DialogHeader className="flex flex-row items-center justify-between space-y-0 pr-6">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="p-2 rounded-xl bg-primary/10 dark:bg-brand-green/10 shrink-0">
                                {getRankingIcon()}
                            </div>
                            <div className="space-y-0.5 min-w-0">
                                <DialogTitle className="text-base font-black uppercase tracking-tight leading-none truncate">
                                    {getRankingTitle()}
                                </DialogTitle>
                                <p className="text-[10px] font-semibold text-muted-foreground truncate">
                                    {getRankingSubtitle()}
                                </p>
                            </div>
                        </div>
                        {selectedRanking === 'defense' && (
                            <Tabs
                                value={defenseType}
                                onValueChange={(v) => setDefenseType(v as '3' | '4')}
                                className="h-7 shrink-0"
                            >
                                <TabsList className="bg-muted dark:bg-white/5 border border-border dark:border-white/10 h-7 p-0.5 rounded-lg">
                                    <TabsTrigger
                                        value="4"
                                        className="text-[9px] font-black h-6 px-2 rounded data-[state=active]:bg-primary data-[state=active]:text-primary-foreground dark:data-[state=active]:bg-brand-green dark:data-[state=active]:text-primary-foreground uppercase"
                                    >
                                        Dif a 4
                                    </TabsTrigger>
                                    <TabsTrigger
                                        value="3"
                                        className="text-[9px] font-black h-6 px-2 rounded data-[state=active]:bg-primary data-[state=active]:text-primary-foreground dark:data-[state=active]:bg-brand-green dark:data-[state=active]:text-primary-foreground uppercase"
                                    >
                                        Dif a 3
                                    </TabsTrigger>
                                </TabsList>
                            </Tabs>
                        )}
                    </DialogHeader>

                    <div className="mt-2 max-h-[60vh] overflow-y-auto pr-1 custom-scrollbar">
                        {renderRankingList()}
                    </div>

                    <div className="mt-4 flex justify-end">
                        <button
                            type="button"
                            onClick={() => setSelectedRanking(null)}
                            className="px-5 py-2 rounded-xl font-black uppercase text-[10px] tracking-widest bg-muted dark:bg-white/10 text-foreground dark:text-white hover:opacity-85 transition-opacity"
                        >
                            Chiudi
                        </button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
