"use client";

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/useAuthStore';
import { usePlayersStore } from '@/store/usePlayersStore';
import { useMatchesStore } from '@/store/useMatchesStore';
import { useTrainingStore } from '@/store/useTrainingStore';
import { useStatsStore } from '@/store/useStatsStore';
import { useSeasonsStore } from '@/store/useSeasonsStore';
import { useAppStore } from '@/store/useAppStore';
import { ErrorState } from '@/components/ui/error-state';
import { MatchTypeFilters } from '@/components/statistiche/match-type-filters';
import { parseError } from '@/lib/error-utils';
import { getPrimaryRole } from '@/lib/types';
import type { MatchCreateData } from '@/lib/repositories/match-repository';

import { SplashScreen } from '@/components/layout/splash-screen';
import { PageHeader } from '@/components/layout/page-header';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Users,
  Search, ArrowRight, Star, PlusCircle, Shield,
  Home, Plane
} from "lucide-react";
import { GiSoccerBall, GiSoccerKick } from "react-icons/gi";
import { PiTrafficCone } from "react-icons/pi";
import { format, parseISO, startOfDay } from "date-fns";
import { it } from "date-fns/locale";
import dynamic from "next/dynamic";
import { getNextMatch } from "@/lib/match-events";
import { buildRoundLabelMap, formatNextMatchBadge } from "@/lib/calendario-helpers";
import { cn } from "@/lib/utils";

const MatchFormDialog = dynamic(() => import("@/components/partite/match-form-dialog").then(mod => mod.MatchFormDialog), {
  ssr: false
});
const FloatingAssistant = dynamic(() => import("@/components/ai/floating-assistant").then(mod => mod.FloatingAssistant), {
  ssr: false
});

type MatchFormInput = Omit<MatchCreateData, 'seasonId' | 'userId' | 'teamOwnerId' | 'teamId'>;

export default function HomePage() {
  const user = useAuthStore((s) => s.user);
  const router = useRouter();

  const [mounted, setMounted] = useState(false);
  const hasInitialized = useAppStore((s) => s.hasInitialized);
  const [isMatchFormOpen, setIsMatchFormOpen] = useState(false);

  const activeSeason = useSeasonsStore((s) => s.activeSeason);
  const seasonsError = useSeasonsStore((s) => s.error);
  const players = usePlayersStore((s) => s.players);
  const matches = useMatchesStore((s) => s.matches);
  const addMatch = useMatchesStore((s) => s.add);
  const sessions = useTrainingStore((s) => s.sessions);
  const teamRecord = useStatsStore((s) => s.teamRecord);
  const playerLeaderboard = useStatsStore((s) => s.playerLeaderboard);
  const matchFilter = useStatsStore((s) => s.matchFilter);
  const setMatchFilter = useStatsStore((s) => s.setMatchFilter);
  const detailedContext = useStatsStore((s) => s.detailedContext);
  const refreshIfDirty = useStatsStore((s) => s.refreshIfDirty);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Ricarica gli aggregati SOLO se sono sporchi: chi ha appena registrato un
  // gol e torna sulla dashboard deve vedere il numero nuovo, ma il ricarico
  // completo costa 3 query per partita completata e va pagato solo se serve.
  // Prima stava solo su /statistiche, quindi qui i numeri restavano indietro
  // finche' non ci passavi.
  useEffect(() => {
    if (!activeSeason?.id) return;
    refreshIfDirty(activeSeason.id);
    // Solo all'ingresso in pagina e al cambio stagione: non su ogni render.
  }, [activeSeason?.id, refreshIfDirty]);

  const userName = user?.username || user?.email?.split('@')[0] || "Mister";

  // -- Data Computations --

  // 1. Rosa
  const { totPOR, totDIF, totCEN, totATT } = useMemo(() => {
    return {
      totPOR: players.filter(p => getPrimaryRole(p) === 'POR').length,
      totDIF: players.filter(p => ['DC','TD','TS','ADA','ASA'].includes(getPrimaryRole(p))).length,
      totCEN: players.filter(p => ['CDC','TRQ','CD','CS'].includes(getPrimaryRole(p))).length,
      totATT: players.filter(p => ['AD','AS','ATT'].includes(getPrimaryRole(p))).length,
    };
  }, [players]);

  // 2. Prossima Partita
  const sortedMatches = useMemo(() => {
    return [...matches].sort((a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime());
  }, [matches]);
  const roundLabelMap = useMemo(() => buildRoundLabelMap(sortedMatches), [sortedMatches]);
  const nextMatch = useMemo(() => getNextMatch(sortedMatches), [sortedMatches]);

  // 2b. Snapshot V / N / P (segue il filtro competizione attivo)
  const recordSnapshot = useMemo(() => {
    if (teamRecord) return teamRecord;
    let wins = 0;
    let draws = 0;
    let losses = 0;
    let goalsFor = 0;
    let goalsAgainst = 0;
    const relevant = matches.filter((m) => {
      const done = m.status === 'completed' || !!m.result;
      if (!done) return false;
      if (matchFilter !== 'all' && m.type !== matchFilter) return false;
      return true;
    });
    for (const m of relevant) {
      const teamG = m.isHome ? Number(m.result?.home ?? 0) : Number(m.result?.away ?? 0);
      const oppG = m.isHome ? Number(m.result?.away ?? 0) : Number(m.result?.home ?? 0);
      goalsFor += teamG;
      goalsAgainst += oppG;
      if (m.resultType === 'W' || (!m.resultType && teamG > oppG)) wins++;
      else if (m.resultType === 'L' || (!m.resultType && teamG < oppG)) losses++;
      else draws++;
    }
    return {
      wins,
      draws,
      losses,
      goalsFor,
      goalsAgainst,
      matchesPlayed: relevant.length,
    };
  }, [teamRecord, matches, matchFilter]);

  // 3. Prossimo Allenamento
  const nextTraining = useMemo(() => {
    const today = startOfDay(new Date());
    const upcoming = sessions.filter(s => {
      const tDate = parseISO(s.date);
      return tDate >= today;
    }).sort((a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime());
    return upcoming.length > 0 ? upcoming[0] : null;
  }, [sessions]);

  // 4. Wall of Fame (Top Players)
  const topPlayers = useMemo(() => {
    const sortedByGoals = [...playerLeaderboard].sort((a, b) => b.stats.goals - a.stats.goals);
    const sortedByAssists = [...playerLeaderboard].sort((a, b) => b.stats.assists - a.stats.assists);
    const sortedByApps = [...playerLeaderboard].sort((a, b) => b.stats.appearances - a.stats.appearances);

    return {
      bomber: sortedByGoals.length > 0 && sortedByGoals[0].stats.goals > 0 ? sortedByGoals[0] : null,
      assistman: sortedByAssists.length > 0 && sortedByAssists[0].stats.assists > 0 ? sortedByAssists[0] : null,
      fedele: sortedByApps.length > 0 && sortedByApps[0].stats.appearances > 0 ? sortedByApps[0] : null,
    };
  }, [playerLeaderboard]);

  const handleCreateMatch = async (data: MatchFormInput) => {
    await addMatch(data);
  };

  if (!mounted) return null;

  if (seasonsError) {
    return (
      <div className="min-h-screen flex flex-col">
        <PageHeader title="Dashboard" />
        <ErrorState
          error={parseError(seasonsError)}
          onRetry={() => window.location.reload()}
          fullScreen
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-24">
      {/* 1. Header */}
      <div className="-mt-2">
        <PageHeader
          title={
            <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3">
              <span>Benvenuto, Mister {userName}</span>
              <span className="hidden sm:inline text-muted-foreground dark:text-muted-foreground/30 font-light">|</span>
              <span className="text-sm sm:text-lg font-bold text-foreground dark:text-white uppercase tracking-widest">{activeSeason?.name}</span>
            </div>
          }
          className="mb-2 md:mb-4"
        />
      </div>

      {/* 2. Prossimo Impegno (allineato al nuovo hero di Calendario) */}
      {nextMatch && (
        <Card
          onClick={() => router.push(`/calendario/${nextMatch.id}?s=${nextMatch.seasonId}`)}
          className="rounded-2xl border border-primary/40 dark:border-brand-green/50 bg-gradient-to-br from-primary/10 via-card to-card dark:from-brand-green/15 dark:via-black/90 dark:to-black cursor-pointer group hover:border-primary dark:hover:border-brand-green transition-all shadow-md dark:shadow-theme"
        >
          <CardContent className="p-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="h-1.5 w-1.5 rounded-full bg-primary dark:bg-brand-green animate-pulse shrink-0" />
                <span className="text-[10px] font-black uppercase tracking-widest text-foreground dark:text-white whitespace-nowrap">
                  Prossimo · {roundLabelMap.get(nextMatch.id) ?? ''}
                </span>
                <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-md bg-muted dark:bg-white/10 text-muted-foreground truncate">
                  {nextMatch.type}
                </span>
              </div>
              <span className="text-[10px] font-black uppercase tracking-wide tabular-nums px-2 py-0.5 rounded-full bg-primary/15 dark:bg-brand-green/15 border border-primary/40 dark:border-brand-green/50 text-foreground dark:text-white shrink-0">
                {formatNextMatchBadge(nextMatch.date)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight leading-tight text-foreground dark:text-white truncate">
                  VS {nextMatch.opponent}
                </h2>
                <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold text-muted-foreground">
                  {nextMatch.isHome ? (
                    <Home className="h-3 w-3 shrink-0" />
                  ) : (
                    <Plane className="h-3 w-3 shrink-0" />
                  )}
                  <span>{nextMatch.isHome ? "Casa" : "Trasferta"}</span>
                  <span className="opacity-40">·</span>
                  <span>Stato: In attesa</span>
                </div>
              </div>
              <div className="h-9 w-9 rounded-xl bg-primary dark:bg-brand-green text-primary-foreground flex items-center justify-center shrink-0 shadow-sm group-hover:translate-x-0.5 transition-transform">
                <ArrowRight className="h-4 w-4" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Azioni Rapide */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-4">
        <Button
          onClick={() => nextMatch ? router.push(`/calendario/${nextMatch.id}?s=${nextMatch.seasonId}&tab=formazione`) : router.push('/calendario')}
          className="h-auto flex-col items-center justify-center p-3 bg-card dark:bg-black/60 border border-primary/40 dark:border-brand-green/40 hover:border-primary dark:hover:border-brand-green hover:bg-muted dark:hover:bg-white/[0.06] text-foreground dark:text-white rounded-2xl transition-all shadow-sm gap-2"
        >
          <Shield className="h-5 w-5 text-primary dark:text-brand-green" />
          <span className="text-[11px] font-black uppercase text-center leading-tight">Prossima<br />Formazione</span>
        </Button>

        <Button
          onClick={() => nextTraining ? router.push(`/allenamento/${nextTraining.id}`) : router.push('/allenamento')}
          className="h-auto flex-col items-center justify-center p-3 bg-card dark:bg-black/60 border border-primary/40 dark:border-brand-green/40 hover:border-primary dark:hover:border-brand-green hover:bg-muted dark:hover:bg-white/[0.06] text-foreground dark:text-white rounded-2xl transition-all shadow-sm gap-2"
        >
          <PiTrafficCone className="h-5 w-5 text-primary dark:text-brand-green" />
          <span className="text-[11px] font-black uppercase text-center leading-tight">
            {nextTraining ? format(parseISO(nextTraining.date), "dd/MM") : "Prox"}<br />Allenamento
          </span>
        </Button>

        <Button
          onClick={() => router.push('/allenamento/libreria')}
          className="h-auto flex-col items-center justify-center p-3 bg-card dark:bg-black/60 border border-primary/40 dark:border-brand-green/40 hover:border-primary dark:hover:border-brand-green hover:bg-muted dark:hover:bg-white/[0.06] text-foreground dark:text-white rounded-2xl transition-all shadow-sm gap-2"
        >
          <Search className="h-5 w-5 text-primary dark:text-brand-green" />
          <span className="text-[11px] font-black uppercase text-center leading-tight">Libreria<br />Esercizi</span>
        </Button>

        <Button
          onClick={() => router.push('/scout?new=true')}
          className="h-auto flex-col items-center justify-center p-3 bg-card dark:bg-black/60 border border-primary/40 dark:border-brand-green/40 hover:border-primary dark:hover:border-brand-green hover:bg-muted dark:hover:bg-white/[0.06] text-foreground dark:text-white rounded-2xl transition-all shadow-sm gap-2"
        >
          <PlusCircle className="h-5 w-5 text-primary dark:text-brand-green" />
          <span className="text-[11px] font-black uppercase text-center leading-tight">Nuovo<br />Osservato</span>
        </Button>
      </div>

      {/* 4. Roster Status */}
      <div
        onClick={() => router.push('/membri')}
        className="flex flex-wrap items-center justify-between p-3 px-4 bg-card dark:bg-black/60 border border-primary/40 dark:border-brand-green/40 rounded-2xl cursor-pointer hover:border-primary dark:hover:border-brand-green hover:bg-muted dark:hover:bg-white/[0.06] transition-all shadow-sm group mt-4"
      >
        <div className="flex items-center gap-2 mb-2 sm:mb-0">
          <Users className="h-5 w-5 text-primary dark:text-brand-green group-hover:scale-110 transition-transform" />
          <span className="text-sm font-black uppercase tracking-tight text-foreground">Rosa: {players.length} Atleti</span>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
          <div className="flex gap-2 sm:gap-3">
            <span className="text-[10px] sm:text-xs font-bold uppercase text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">POR: <span className="text-foreground dark:text-white font-black">{totPOR}</span></span>
            <span className="text-[10px] sm:text-xs font-bold uppercase text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">DIF: <span className="text-foreground dark:text-white font-black">{totDIF}</span></span>
            <span className="text-[10px] sm:text-xs font-bold uppercase text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">CEN: <span className="text-foreground dark:text-white font-black">{totCEN}</span></span>
            <span className="text-[10px] sm:text-xs font-bold uppercase text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">ATT: <span className="text-foreground dark:text-white font-black">{totATT}</span></span>
          </div>
          <ArrowRight className="h-4 w-4 text-muted-foreground opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
        </div>
      </div>

      {/* 5. Statistiche Principali (The Wall of Fame) */}
      <div className="flex items-center justify-between mt-4 mb-2">
        <h3 className="text-sm font-black uppercase tracking-widest text-foreground dark:text-white">Statistiche Principali</h3>
        <Button variant="ghost" size="sm" onClick={() => router.push('/statistiche')} className="text-[10px] font-black uppercase text-foreground dark:text-white hover:bg-muted dark:hover:bg-white/10">
          Vedi Statistiche <ArrowRight className="ml-1 h-3 w-3 text-primary dark:text-brand-green" />
        </Button>
      </div>

      {/* Tab filtro tipo partita: pilotano gli aggregati dello store (non solo l'etichetta) */}
      <MatchTypeFilters
        context={detailedContext || undefined}
        loadingContext={!detailedContext}
        filter={matchFilter}
        onFilterChange={setMatchFilter}
      />

      {/* Snapshot V / N / P */}
      {(() => {
        const total = recordSnapshot.matchesPlayed;
        const diff = recordSnapshot.goalsFor - recordSnapshot.goalsAgainst;
        const winPct = total > 0 ? (recordSnapshot.wins / total) * 100 : 0;
        const drawPct = total > 0 ? (recordSnapshot.draws / total) * 100 : 0;
        const lossPct = total > 0 ? (recordSnapshot.losses / total) * 100 : 0;
        return (
          <div
            onClick={() => router.push('/statistiche')}
            className="bg-card dark:bg-black/60 border border-primary/40 dark:border-brand-green/40 rounded-2xl p-3 space-y-2 shadow-sm cursor-pointer hover:border-primary dark:hover:border-brand-green transition-colors"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground tabular-nums mr-1">
                  {total} Gare
                </span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tabular-nums bg-[hsl(var(--win-deep)/0.14)] dark:bg-[hsl(var(--win)/0.16)] text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))]">
                  V {recordSnapshot.wins}
                </span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tabular-nums bg-[hsl(var(--draw)/0.2)] text-muted-foreground dark:text-slate-300">
                  N {recordSnapshot.draws}
                </span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tabular-nums bg-[hsl(var(--loss)/0.14)] dark:bg-[hsl(var(--loss)/0.16)] text-[hsl(var(--loss-deep))] dark:text-[hsl(var(--loss))]">
                  P {recordSnapshot.losses}
                </span>
              </div>

              <div className="flex items-center gap-2 text-[10px] font-black uppercase tabular-nums text-muted-foreground">
                <span>GF <strong className="text-foreground dark:text-white">{recordSnapshot.goalsFor}</strong></span>
                <span>GS <strong className="text-foreground dark:text-white">{recordSnapshot.goalsAgainst}</strong></span>
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded-md",
                    diff > 0
                      ? "bg-[hsl(var(--win-deep)/0.14)] dark:bg-[hsl(var(--win)/0.16)] text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))]"
                      : diff < 0
                        ? "bg-[hsl(var(--loss)/0.14)] dark:bg-[hsl(var(--loss)/0.16)] text-[hsl(var(--loss-deep))] dark:text-[hsl(var(--loss))]"
                        : "bg-[hsl(var(--draw)/0.2)] text-muted-foreground dark:text-slate-300"
                  )}
                >
                  {diff > 0 ? `+${diff}` : diff}
                </span>
              </div>
            </div>

            <div className="h-1.5 w-full rounded-full overflow-hidden flex bg-muted dark:bg-white/5">
              {total > 0 && (
                <>
                  {recordSnapshot.wins > 0 && (
                    <div
                      className="h-full bg-[hsl(var(--win-deep))] dark:bg-[hsl(var(--win))] transition-all duration-500"
                      style={{ width: `${winPct}%` }}
                    />
                  )}
                  {recordSnapshot.draws > 0 && (
                    <div
                      className="h-full bg-[hsl(var(--draw))] transition-all duration-500"
                      style={{ width: `${drawPct}%` }}
                    />
                  )}
                  {recordSnapshot.losses > 0 && (
                    <div
                      className="h-full bg-[hsl(var(--loss))] transition-all duration-500"
                      style={{ width: `${lossPct}%` }}
                    />
                  )}
                </>
              )}
            </div>
          </div>
        );
      })()}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {/* Capocannoniere */}
        <div className="bg-card dark:bg-black/60 border border-primary/40 dark:border-brand-green/40 rounded-2xl p-3 flex gap-3 items-center shadow-sm relative overflow-hidden">
          <div className="bg-yellow-500/10 dark:bg-yellow-500/20 p-2.5 rounded-xl text-yellow-600 dark:text-yellow-400 shrink-0">
            <GiSoccerBall className="h-4 w-4" />
          </div>
          <div className="flex-1 truncate">
            <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground dark:text-white/40">Bomber</p>
            <p className="text-sm font-black uppercase truncate text-foreground dark:text-white">{topPlayers.bomber ? topPlayers.bomber.name : "Nessuno"}</p>
          </div>
          {topPlayers.bomber && (
            <div className="text-right shrink-0">
              <span className="text-lg font-black text-foreground dark:text-yellow-400">{topPlayers.bomber.stats.goals}</span>
            </div>
          )}
        </div>

        {/* Assistman */}
        <div className="bg-card dark:bg-black/60 border border-primary/40 dark:border-brand-green/40 rounded-2xl p-3 flex gap-3 items-center shadow-sm relative overflow-hidden">
          <div className="bg-blue-500/10 dark:bg-blue-500/20 p-2.5 rounded-xl text-blue-600 dark:text-blue-400 shrink-0">
            <GiSoccerKick className="h-4 w-4" />
          </div>
          <div className="flex-1 truncate">
            <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground dark:text-white/40">Assistman</p>
            <p className="text-sm font-black uppercase truncate text-foreground dark:text-white">{topPlayers.assistman ? topPlayers.assistman.name : "Nessuno"}</p>
          </div>
          {topPlayers.assistman && (
            <div className="text-right shrink-0">
              <span className="text-lg font-black text-foreground dark:text-blue-400">{topPlayers.assistman.stats.assists}</span>
            </div>
          )}
        </div>

        {/* Fedelissimo */}
        <div className="bg-card dark:bg-black/60 border border-primary/40 dark:border-brand-green/40 rounded-2xl p-3 flex gap-3 items-center shadow-sm relative overflow-hidden">
          <div className="bg-green-500/10 dark:bg-green-500/20 p-2.5 rounded-xl text-green-600 dark:text-green-400 shrink-0">
            <Star className="h-4 w-4" />
          </div>
          <div className="flex-1 truncate">
            <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground dark:text-white/40">Fedelissimo</p>
            <p className="text-sm font-black uppercase truncate text-foreground dark:text-white">{topPlayers.fedele ? topPlayers.fedele.name : "Nessuno"}</p>
          </div>
          {topPlayers.fedele && (
            <div className="text-right shrink-0">
              <span className="text-lg font-black text-foreground dark:text-green-400">{topPlayers.fedele.stats.appearances}</span>
            </div>
          )}
        </div>
      </div>

      <MatchFormDialog
        open={isMatchFormOpen}
        onOpenChange={setIsMatchFormOpen}
        onSave={handleCreateMatch}
      />
      <FloatingAssistant />
    </div>
  );
}
