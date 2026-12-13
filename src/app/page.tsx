"use client";

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/useAuthStore';
import { usePlayersStore } from '@/store/usePlayersStore';
import { useMatchesStore } from '@/store/useMatchesStore';
import { useTrainingStore } from '@/store/useTrainingStore';
import { useStatsStore } from '@/store/useStatsStore';
import { useSeasonsStore } from '@/store/useSeasonsStore';
import { useMatchDetailStore } from '@/store/useMatchDetailStore';
import { lineupRepository } from '@/lib/repositories/lineup-repository';
import type { MatchCreateData } from '@/lib/repositories/match-repository';
import type { TeamStatsRecord } from '@/lib/repositories/aggregation-repository';
import type { Match, MatchLineup } from '@/lib/types';
import { getPrimaryRole } from '@/lib/types';
import { ErrorState } from '@/components/ui/error-state';
import { MatchTypeFilters } from '@/components/statistiche/match-type-filters';
import { PageHeader } from '@/components/layout/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { parseError } from '@/lib/error-utils';
import { getNextMatch } from '@/lib/match-events';
import {
  buildRoundLabelMap,
  formatNextMatchBadge,
  getRecentCompletedMatches,
} from '@/lib/calendario-helpers';
import {
  buildTeamInsights,
  computeFormStreakLabel,
  computeRecordSummary,
  computeSquadAvailability,
  computeWeeklyTrainingAttendance,
  formatCompactRecordLine,
  formatShortPlayerName,
  type TeamInsightKind,
} from '@/lib/dashboard-helpers';
import { cn } from '@/lib/utils';
import { format, isSameDay, isValid, parseISO, startOfDay } from 'date-fns';
import { it } from 'date-fns/locale';
import dynamic from 'next/dynamic';
import {
  ArrowRight,
  Award,
  BarChart3,
  ChevronRight,
  ClipboardList,
  Crosshair,
  HeartPulse,
  Home,
  Plane,
  Plus,
  Shield,
  ShieldCheck,
  Timer,
  TrendingUp,
  Users,
} from 'lucide-react';
import { GiSoccerBall, GiSoccerKick } from 'react-icons/gi';
import { PiTrafficCone } from 'react-icons/pi';

const MatchFormDialog = dynamic(
  () => import('@/components/partite/match-form-dialog').then((mod) => mod.MatchFormDialog),
  { ssr: false }
);
const FloatingAssistant = dynamic(
  () => import('@/components/ai/floating-assistant').then((mod) => mod.FloatingAssistant),
  { ssr: false }
);

type MatchFormInput = Omit<MatchCreateData, 'seasonId' | 'userId' | 'teamOwnerId' | 'teamId'>;

function computeFallbackRecord(list: Match[]): TeamStatsRecord {
  let wins = 0;
  let draws = 0;
  let losses = 0;
  let goalsFor = 0;
  let goalsAgainst = 0;

  for (const m of list) {
    const teamG = m.isHome ? Number(m.result?.home ?? 0) : Number(m.result?.away ?? 0);
    const oppG = m.isHome ? Number(m.result?.away ?? 0) : Number(m.result?.home ?? 0);
    goalsFor += teamG;
    goalsAgainst += oppG;
    if (m.resultType === 'W' || (!m.resultType && teamG > oppG)) wins += 1;
    else if (m.resultType === 'L' || (!m.resultType && teamG < oppG)) losses += 1;
    else draws += 1;
  }

  return {
    wins,
    draws,
    losses,
    goalsFor,
    goalsAgainst,
    matchesPlayed: list.length,
  };
}

function InsightIconBadge({ kind }: { kind: TeamInsightKind }) {
  if (kind === 'injury') {
    return (
      <div className="h-7 w-7 rounded-lg flex items-center justify-center shrink-0 bg-[hsl(var(--loss)/0.14)] dark:bg-[hsl(var(--loss)/0.18)]">
        <HeartPulse className="h-3.5 w-3.5 text-[hsl(var(--loss-deep))] dark:text-[hsl(var(--loss))]" />
      </div>
    );
  }
  if (kind === 'discipline') {
    return (
      <div className="h-7 w-7 rounded-lg flex items-center justify-center shrink-0 bg-amber-500/15 dark:bg-amber-500/20">
        <svg className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect
            x="6.5"
            y="3"
            width="11"
            height="17"
            rx="2"
            transform="rotate(-10 12 12)"
            fill="currentColor"
            fillOpacity="0.9"
            stroke="currentColor"
            strokeWidth="1.2"
          />
        </svg>
      </div>
    );
  }
  if (kind === 'training') {
    return (
      <div className="h-7 w-7 rounded-lg flex items-center justify-center shrink-0 bg-[hsl(var(--win-deep)/0.14)] dark:bg-[hsl(var(--win)/0.18)]">
        <TrendingUp className="h-3.5 w-3.5 text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))]" />
      </div>
    );
  }
  return (
    <div className="h-7 w-7 rounded-lg flex items-center justify-center shrink-0 bg-primary/10 dark:bg-brand-green/15">
      <Shield className="h-3.5 w-3.5 text-primary dark:text-brand-green" />
    </div>
  );
}

export default function HomePage() {
  const user = useAuthStore((s) => s.user);
  const router = useRouter();

  const [mounted, setMounted] = useState(false);
  const [isMatchFormOpen, setIsMatchFormOpen] = useState(false);
  const [fetchedLineup, setFetchedLineup] = useState<{ matchId: string; lineup: MatchLineup | null } | null>(null);
  const [selectedFormIdx, setSelectedFormIdx] = useState(0);

  const activeSeason = useSeasonsStore((s) => s.activeSeason);
  const seasonsError = useSeasonsStore((s) => s.error);
  const players = usePlayersStore((s) => s.players);
  const matches = useMatchesStore((s) => s.matches);
  const addMatch = useMatchesStore((s) => s.add);
  const sessions = useTrainingStore((s) => s.sessions);

  const matchDetailId = useMatchDetailStore((s) => s.matchId);
  const matchDetailLineup = useMatchDetailStore((s) => s.lineup);

  const teamRecord = useStatsStore((s) => s.teamRecord);
  const homeRecord = useStatsStore((s) => s.homeRecord);
  const awayRecord = useStatsStore((s) => s.awayRecord);
  const playerLeaderboard = useStatsStore((s) => s.playerLeaderboard);
  const advancedLeaderboard = useStatsStore((s) => s.advancedLeaderboard);
  const matchFilter = useStatsStore((s) => s.matchFilter);
  const setMatchFilter = useStatsStore((s) => s.setMatchFilter);
  const detailedContext = useStatsStore((s) => s.detailedContext);
  const refreshIfDirty = useStatsStore((s) => s.refreshIfDirty);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Ricarica gli aggregati SOLO se sporchi o di un'altra stagione.
  useEffect(() => {
    if (!activeSeason?.id) return;
    refreshIfDirty(activeSeason.id);
  }, [activeSeason?.id, refreshIfDirty]);

  // -- Data Computations --
  const sortedMatches = useMemo(() => {
    return [...matches].sort((a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime());
  }, [matches]);

  const roundLabelMap = useMemo(() => buildRoundLabelMap(sortedMatches), [sortedMatches]);
  const nextMatch = useMemo(() => getNextMatch(sortedMatches), [sortedMatches]);

  // Formazione della prossima gara: usa prima la cache in memoria, altrimenti carica una volta da Firestore.
  const cachedNextMatchLineup = useMemo(() => {
    if (!nextMatch) return undefined;
    const fromCtx = detailedContext?.matchesDetails?.[nextMatch.id]?.lineup;
    if (fromCtx) return fromCtx;
    if (matchDetailId === nextMatch.id && matchDetailLineup) return matchDetailLineup;
    return undefined;
  }, [nextMatch, detailedContext, matchDetailId, matchDetailLineup]);

  useEffect(() => {
    if (!nextMatch || cachedNextMatchLineup || !user?.id) return;
    const ownerId = activeSeason?.ownerId || user.id;
    let cancelled = false;
    lineupRepository
      .getForMatch(nextMatch.id, nextMatch.seasonId, ownerId)
      .then((res) => {
        if (!cancelled) {
          setFetchedLineup({ matchId: nextMatch.id, lineup: res ?? null });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFetchedLineup({ matchId: nextMatch.id, lineup: null });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [nextMatch, cachedNextMatchLineup, activeSeason?.ownerId, user?.id]);

  const nextMatchLineup = useMemo(() => {
    if (cachedNextMatchLineup) return cachedNextMatchLineup;
    if (nextMatch && fetchedLineup?.matchId === nextMatch.id) return fetchedLineup.lineup;
    return null;
  }, [cachedNextMatchLineup, nextMatch, fetchedLineup]);

  const isMatchday = useMemo(() => {
    if (!nextMatch) return false;
    const parsed = parseISO(nextMatch.date);
    return isValid(parsed) && isSameDay(parsed, new Date());
  }, [nextMatch]);

  const filteredMatches = useMemo(() => {
    if (matchFilter === 'all') return sortedMatches;
    return sortedMatches.filter((m) => m.type === matchFilter);
  }, [sortedMatches, matchFilter]);

  const completedFiltered = useMemo(
    () => filteredMatches.filter((m) => m.status === 'completed' || !!m.result),
    [filteredMatches]
  );

  const recordSnapshot = useMemo<TeamStatsRecord>(() => {
    if (teamRecord) return teamRecord;
    return computeFallbackRecord(completedFiltered);
  }, [teamRecord, completedFiltered]);

  const homeRecordSnapshot = useMemo<TeamStatsRecord>(() => {
    if (homeRecord) return homeRecord;
    return computeFallbackRecord(completedFiltered.filter((m) => m.isHome));
  }, [homeRecord, completedFiltered]);

  const awayRecordSnapshot = useMemo<TeamStatsRecord>(() => {
    if (awayRecord) return awayRecord;
    return computeFallbackRecord(completedFiltered.filter((m) => !m.isHome));
  }, [awayRecord, completedFiltered]);

  const recordSummary = useMemo(() => computeRecordSummary(recordSnapshot), [recordSnapshot]);
  const recentMatches = useMemo(() => getRecentCompletedMatches(filteredMatches, 5), [filteredMatches]);
  const streakLabel = useMemo(() => computeFormStreakLabel(recentMatches), [recentMatches]);

  useEffect(() => {
    setSelectedFormIdx(recentMatches.length > 0 ? recentMatches.length - 1 : 0);
  }, [matchFilter, recentMatches.length]);

  const activeFormMatch = useMemo(() => {
    if (recentMatches.length === 0) return null;
    const safeIdx = Math.min(Math.max(0, selectedFormIdx), recentMatches.length - 1);
    return recentMatches[safeIdx];
  }, [recentMatches, selectedFormIdx]);

  const nextTraining = useMemo(() => {
    const today = startOfDay(new Date());
    const upcoming = sessions
      .filter((s) => {
        const tDate = parseISO(s.date);
        return isValid(tDate) && tDate >= today;
      })
      .sort((a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime());
    return upcoming.length > 0 ? upcoming[0] : null;
  }, [sessions]);

  const weeklyAttendance = useMemo(
    () => computeWeeklyTrainingAttendance(sessions, players),
    [sessions, players]
  );

  const availability = useMemo(
    () => computeSquadAvailability(players),
    [players]
  );

  const teamInsights = useMemo(
    () =>
      buildTeamInsights({
        availability,
        weeklyAttendance,
        playerLeaderboard,
        advancedLeaderboard,
        players,
      }),
    [availability, weeklyAttendance, playerLeaderboard, advancedLeaderboard, players]
  );

  const topPlayers = useMemo(() => {
    const playerMap = new Map(players.map((p) => [p.id, p]));
    const matchesPlayed = Math.max(1, recordSnapshot.matchesPlayed);

    const buildEntry = (
      entry: (typeof playerLeaderboard)[number] | undefined,
      value: number,
      meta: string
    ) => {
      if (!entry || value <= 0) return null;
      const p = playerMap.get(entry.playerId);
      const role = p ? getPrimaryRole(p) : '';
      return {
        playerId: entry.playerId,
        shortName: formatShortPlayerName({
          name: entry.name,
          firstName: entry.firstName ?? p?.firstName,
          lastName: entry.lastName ?? p?.lastName,
        }),
        role,
        meta,
        value,
      };
    };

    const byGoals = [...playerLeaderboard].sort((a, b) => b.stats.goals - a.stats.goals)[0];
    const byAssists = [...playerLeaderboard].sort((a, b) => b.stats.assists - a.stats.assists)[0];
    const byApps = [...playerLeaderboard].sort((a, b) => b.stats.appearances - a.stats.appearances)[0];

    return {
      bomber: buildEntry(
        byGoals,
        byGoals?.stats.goals ?? 0,
        `${((byGoals?.stats.goals ?? 0) / matchesPlayed).toFixed(2)} gol/g`
      ),
      assistman: buildEntry(
        byAssists,
        byAssists?.stats.assists ?? 0,
        `${((byAssists?.stats.assists ?? 0) / matchesPlayed).toFixed(2)} ass/g`
      ),
      fedele: buildEntry(
        byApps,
        byApps?.stats.appearances ?? 0,
        `${Math.round(((byApps?.stats.appearances ?? 0) / matchesPlayed) * 100)}% gare`
      ),
    };
  }, [playerLeaderboard, players, recordSnapshot.matchesPlayed]);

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

  const nextMatchRound = nextMatch ? roundLabelMap.get(nextMatch.id) : undefined;
  const nextMatchDateLabel = nextMatch
    ? (() => {
        const parsed = parseISO(nextMatch.date);
        return isValid(parsed) ? format(parsed, 'EEE dd MMM', { locale: it }) : nextMatch.date;
      })()
    : '';
  const nextMatchStartersCount = nextMatchLineup?.starters?.length ?? 0;

  const nextTrainingExerciseCount =
    (nextTraining?.exercises?.length ?? 0) || (nextTraining?.exerciseIds?.length ?? 0);
  const nextTrainingPresentCount = nextTraining?.attendances
    ? nextTraining.attendances.filter((a) => a.status === 'presente' || a.status === 'ritardo').length
    : 0;

  const shortcuts = [
    { label: 'Statistiche', href: '/statistiche', icon: BarChart3 },
    { label: 'Esercizi', href: '/allenamento/libreria', icon: ClipboardList },
    { label: 'Test Fisici', href: '/allenamento/test', icon: Timer },
    { label: 'Scout', href: '/scout?new=true', icon: Crosshair },
  ];

  const availabilityPct =
    availability.total > 0 ? (availability.available / availability.total) * 100 : 100;
  const injuredPct = Math.max(0, 100 - availabilityPct);

  const leaderRows = [
    { key: 'bomber', label: 'Bomber', icon: GiSoccerBall, entry: topPlayers.bomber },
    { key: 'assistman', label: 'Assistman', icon: GiSoccerKick, entry: topPlayers.assistman },
    { key: 'fedele', label: 'Fedelissimo', icon: Award, entry: topPlayers.fedele },
  ];

  return (
    <div className="space-y-3.5 pb-24">
      {/* 1. Compact Season Bar */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <h1 className="text-sm sm:text-base font-black uppercase tracking-wider text-foreground dark:text-white truncate">
          {activeSeason?.name || 'Dashboard'}
        </h1>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border border-border dark:border-white/10 bg-card dark:bg-black/60 text-muted-foreground tabular-nums shrink-0">
          {nextMatchRound ? `Prossima · ${nextMatchRound}` : `${recordSnapshot.matchesPlayed} Gare`}
        </span>
      </div>

      {/* 2. Main Responsive Tactical Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-3.5 lg:gap-4 items-start">
        {/* LEFT COLUMN (Mobile top) */}
        <div className="space-y-3.5">
          {/* Adaptive Hero: Prossima Gara */}
          {nextMatch ? (
            <Card className="rounded-2xl border border-primary/40 dark:border-brand-green/50 bg-gradient-to-br from-primary/10 via-card to-card dark:from-brand-green/15 dark:via-black/90 dark:to-black shadow-md dark:shadow-theme overflow-hidden">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="h-2 w-2 rounded-full bg-primary dark:bg-brand-green animate-pulse shrink-0" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-foreground dark:text-white truncate">
                      Prossima{nextMatchRound ? ` · ${nextMatchRound}` : ''}
                    </span>
                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-md bg-muted dark:bg-white/10 text-muted-foreground shrink-0">
                      {nextMatch.type}
                    </span>
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wide tabular-nums px-2 py-0.5 rounded-full bg-primary/15 dark:bg-brand-green/15 border border-primary/40 dark:border-brand-green/50 text-foreground dark:text-white shrink-0">
                    {isMatchday ? 'OGGI' : formatNextMatchBadge(nextMatch.date)}
                  </span>
                </div>

                <div>
                  <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight leading-none text-foreground dark:text-white truncate">
                    VS {nextMatch.opponent}
                  </h2>
                  <div className="flex items-center gap-1.5 mt-1.5 text-xs font-semibold text-muted-foreground">
                    {nextMatch.isHome ? (
                      <Home className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <Plane className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span className="capitalize">{nextMatchDateLabel}</span>
                    <span className="opacity-40">·</span>
                    <span>{nextMatch.isHome ? 'Casa' : 'Trasferta'}</span>
                  </div>
                </div>

                {/* Readiness Strip (NO availability duplicate) */}
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold">
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border tabular-nums',
                      nextMatchStartersCount > 0
                        ? 'bg-[hsl(var(--win-deep)/0.12)] dark:bg-[hsl(var(--win)/0.14)] border-[hsl(var(--win-deep)/0.3)] dark:border-[hsl(var(--win)/0.3)] text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))]'
                        : 'bg-muted/60 dark:bg-white/5 border-border dark:border-white/10 text-muted-foreground'
                    )}
                  >
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {nextMatchStartersCount > 0
                        ? `${nextMatchLineup?.formation ? `${nextMatchLineup.formation} · ` : ''}${nextMatchStartersCount}/11`
                        : 'Formazione da impostare'}
                    </span>
                  </span>

                  <span
                    title="Presenti a tutti gli allenamenti questa settimana"
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-border dark:border-white/10 bg-muted/60 dark:bg-white/5 text-foreground dark:text-white tabular-nums"
                  >
                    <PiTrafficCone className="h-3.5 w-3.5 text-primary dark:text-brand-green shrink-0" />
                    <span>
                      Presenti:{' '}
                      {weeklyAttendance.hasData
                        ? `${weeklyAttendance.fullAttendanceCount}/${weeklyAttendance.totalPlayers}`
                        : '-'}
                    </span>
                  </span>
                </div>

                {/* Adaptive CTAs */}
                <div className="grid grid-cols-[1.35fr_1fr] gap-2 pt-0.5">
                  <Button
                    type="button"
                    onClick={() =>
                      router.push(
                        isMatchday
                          ? `/calendario/${nextMatch.id}?s=${nextMatch.seasonId}&tab=eventi`
                          : `/calendario/${nextMatch.id}?s=${nextMatch.seasonId}&tab=formazione`
                      )
                    }
                    className="h-10 rounded-xl bg-primary dark:bg-brand-green text-primary-foreground font-black uppercase text-[11px] tracking-wide hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5"
                  >
                    {isMatchday && (
                      <span className="h-2 w-2 rounded-full bg-current animate-pulse shrink-0" />
                    )}
                    <span className="truncate">
                      {isMatchday ? 'Avvia Live' : 'Prepara Formazione'}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      router.push(
                        isMatchday
                          ? `/calendario/${nextMatch.id}?s=${nextMatch.seasonId}&tab=formazione`
                          : `/calendario/${nextMatch.id}?s=${nextMatch.seasonId}`
                      )
                    }
                    className="h-10 rounded-xl bg-card dark:bg-black/60 border border-primary/40 dark:border-brand-green/40 hover:border-primary dark:hover:border-brand-green text-foreground dark:text-white font-black uppercase text-[11px] tracking-wide active:scale-[0.98] transition-all"
                  >
                    {isMatchday ? 'Formazione' : 'Dettaglio Gara'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="rounded-2xl border border-primary/40 dark:border-brand-green/40 bg-card dark:bg-black/60 shadow-sm">
              <CardContent className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-sm font-black uppercase tracking-wide text-foreground dark:text-white">
                    Nessuna gara in programma
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Aggiungi il prossimo incontro per attivare il centro partita.
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={() => setIsMatchFormOpen(true)}
                  className="h-9 px-3 rounded-xl bg-primary dark:bg-brand-green text-primary-foreground font-black uppercase text-[10px] tracking-wide shrink-0 flex items-center gap-1"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Partita</span>
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Bento 2-Col: Prox Allenamento + Stato Rosa */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() =>
                router.push(nextTraining ? `/allenamento/${nextTraining.id}` : '/allenamento')
              }
              className="rounded-2xl border border-primary/40 dark:border-brand-green/40 hover:border-primary dark:hover:border-brand-green bg-card dark:bg-black/60 p-3.5 flex flex-col justify-between gap-2.5 text-left transition-all hover:-translate-y-0.5 active:scale-[0.985] shadow-sm"
            >
              <div className="flex items-center justify-between gap-1 w-full">
                <div className="flex items-center gap-1.5 min-w-0">
                  <PiTrafficCone className="h-4 w-4 text-primary dark:text-brand-green shrink-0" />
                  <span className="text-[9px] font-black uppercase tracking-wider text-muted-foreground truncate">
                    Prox Allenamento
                  </span>
                </div>
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
              </div>

              {nextTraining ? (
                <>
                  <div className="min-w-0 w-full">
                    <div className="text-sm font-black tabular-nums leading-tight text-foreground dark:text-white capitalize truncate">
                      {(() => {
                        const parsed = parseISO(nextTraining.date);
                        return isValid(parsed)
                          ? `${format(parsed, 'EEE dd MMM', { locale: it })} · #${nextTraining.index}`
                          : `Seduta #${nextTraining.index}`;
                      })()}
                    </div>
                    <div className="text-[11px] font-semibold text-muted-foreground mt-0.5 truncate">
                      {nextTraining.focus || 'Focus da definire'}
                    </div>
                  </div>
                  <div className="w-full text-[10px] font-bold tabular-nums pt-2 border-t border-border/70 dark:border-white/10 flex items-center justify-between text-muted-foreground">
                    <span>{nextTrainingExerciseCount} esercizi</span>
                    <span>
                      Pres. {nextTrainingPresentCount}/{players.length}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="min-w-0 w-full">
                    <div className="text-sm font-black text-foreground dark:text-white">
                      Nessuna seduta
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      Pianifica la settimana
                    </div>
                  </div>
                  <div className="w-full text-[10px] font-bold pt-2 border-t border-border/70 dark:border-white/10 text-muted-foreground">
                    Apri Allenamenti
                  </div>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => router.push('/membri')}
              className="rounded-2xl border border-primary/40 dark:border-brand-green/40 hover:border-primary dark:hover:border-brand-green bg-card dark:bg-black/60 p-3.5 flex flex-col justify-between gap-2.5 text-left transition-all hover:-translate-y-0.5 active:scale-[0.985] shadow-sm"
            >
              <div className="flex items-center justify-between gap-1 w-full">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Users className="h-4 w-4 text-primary dark:text-brand-green shrink-0" />
                  <span className="text-[9px] font-black uppercase tracking-wider text-muted-foreground truncate">
                    Stato Rosa
                  </span>
                </div>
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
              </div>

              <div className="w-full">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-lg font-black tabular-nums leading-none text-foreground dark:text-white">
                    {availability.available} / {availability.total}
                  </span>
                  <span className="text-[10px] font-bold uppercase text-muted-foreground">
                    Disp.
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full overflow-hidden flex mt-2 bg-muted dark:bg-white/10">
                  {availability.total > 0 && (
                    <>
                      {availability.available > 0 && (
                        <div
                          className="h-full bg-[hsl(var(--win-deep))] dark:bg-[hsl(var(--win))] transition-all duration-500"
                          style={{ width: `${availabilityPct}%` }}
                        />
                      )}
                      {availability.injured.length > 0 && (
                        <div
                          className="h-full bg-[hsl(var(--loss))] transition-all duration-500"
                          style={{ width: `${injuredPct}%` }}
                        />
                      )}
                    </>
                  )}
                </div>
              </div>

              <div
                className={cn(
                  'w-full text-[10px] font-bold pt-2 border-t border-border/70 dark:border-white/10 flex items-center gap-1.5 truncate',
                  availability.injured.length > 0
                    ? 'text-[hsl(var(--loss-deep))] dark:text-[hsl(var(--loss))]'
                    : 'text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))]'
                )}
              >
                <span
                  className={cn(
                    'h-1.5 w-1.5 rounded-full shrink-0',
                    availability.injured.length > 0
                      ? 'bg-[hsl(var(--loss))]'
                      : 'bg-[hsl(var(--win-deep))] dark:bg-[hsl(var(--win))]'
                  )}
                />
                <span className="truncate">
                  {availability.injured.length > 0
                    ? `${availability.injured.length} inf: ${availability.injuredNamesSummary}`
                    : 'Tutti disponibili'}
                </span>
              </div>
            </button>
          </div>

          {/* 4 Shortcut Rapidi */}
          <div className="grid grid-cols-4 gap-2">
            {shortcuts.map(({ label, href, icon: Icon }) => (
              <button
                key={href}
                type="button"
                onClick={() => router.push(href)}
                className="min-h-[64px] rounded-2xl border border-primary/40 dark:border-brand-green/40 hover:border-primary dark:hover:border-brand-green bg-card dark:bg-black/60 hover:bg-muted dark:hover:bg-white/[0.06] p-2 flex flex-col items-center justify-center gap-1.5 text-center transition-all hover:-translate-y-0.5 active:scale-[0.985] shadow-sm"
              >
                <Icon className="h-4 w-4 text-primary dark:text-brand-green shrink-0" />
                <span className="text-[9px] font-black uppercase tracking-wide leading-tight text-foreground dark:text-white">
                  {label}
                </span>
              </button>
            ))}
          </div>

          {/* Team Insight */}
          {teamInsights.length > 0 && (
            <section className="rounded-2xl border border-primary/40 dark:border-brand-green/40 bg-card dark:bg-black/60 overflow-hidden shadow-sm">
              <div className="px-4 py-2.5 flex items-center justify-between border-b border-border/70 dark:border-white/10">
                <h3 className="text-xs font-black uppercase tracking-widest text-foreground dark:text-white">
                  Team Insight
                </h3>
              </div>
              <div className="divide-y divide-border/60 dark:divide-white/10">
                {teamInsights.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => router.push(item.href)}
                    className="w-full px-4 py-2 flex items-center gap-3 text-left hover:bg-muted/60 dark:hover:bg-white/[0.04] transition-colors"
                  >
                    <InsightIconBadge kind={item.kind} />
                    <div className="flex-1 min-w-0">
                      <div className="text-[10px] font-black uppercase tracking-wider leading-tight text-foreground dark:text-white">
                        {item.title}
                      </div>
                      <div className="text-[11px] font-medium text-muted-foreground truncate">
                        {item.description}
                      </div>
                    </div>
                    <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* RIGHT COLUMN (Mobile bottom) */}
        <div className="space-y-3.5">
          {/* Unified Rendimento Card */}
          <section className="rounded-2xl border border-primary/40 dark:border-brand-green/40 bg-card dark:bg-black/60 p-4 space-y-3.5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-black uppercase tracking-widest text-foreground dark:text-white">
                Rendimento
              </h3>
              <button
                type="button"
                onClick={() => router.push('/statistiche')}
                className="inline-flex items-center gap-0.5 text-[10px] font-black uppercase text-muted-foreground hover:text-foreground dark:hover:text-white transition-colors"
              >
                <span>Statistiche</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <MatchTypeFilters
              context={detailedContext || undefined}
              loadingContext={!detailedContext}
              filter={matchFilter}
              onFilterChange={setMatchFilter}
            />

            {/* 3-Column KPI Grid */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl p-2.5 border border-border/70 dark:border-white/10 bg-muted/40 dark:bg-white/[0.03]">
                <div className="text-[9px] font-bold uppercase text-muted-foreground">
                  Punti / Gara
                </div>
                <div className="text-lg font-black tabular-nums leading-tight mt-0.5 text-foreground dark:text-white">
                  {recordSummary.ppg}
                </div>
                <div className="text-[9px] font-bold tabular-nums text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))]">
                  {recordSummary.winRatePct}% V
                </div>
              </div>

              <div className="rounded-xl p-2.5 border border-border/70 dark:border-white/10 bg-muted/40 dark:bg-white/[0.03]">
                <div className="text-[9px] font-bold uppercase text-muted-foreground tabular-nums">
                  Bilancio ({recordSnapshot.matchesPlayed})
                </div>
                <div className="flex items-center gap-1 text-xs sm:text-sm font-black tabular-nums mt-1">
                  <span className="text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))]">
                    {recordSnapshot.wins}V
                  </span>
                  <span className="text-muted-foreground/40">·</span>
                  <span className="text-muted-foreground dark:text-slate-300">
                    {recordSnapshot.draws}N
                  </span>
                  <span className="text-muted-foreground/40">·</span>
                  <span className="text-[hsl(var(--loss-deep))] dark:text-[hsl(var(--loss))]">
                    {recordSnapshot.losses}P
                  </span>
                </div>
                <div className="text-[9px] font-bold mt-0.5 text-muted-foreground truncate">
                  {streakLabel}
                </div>
              </div>

              <div className="rounded-xl p-2.5 border border-border/70 dark:border-white/10 bg-muted/40 dark:bg-white/[0.03]">
                <div className="text-[9px] font-bold uppercase text-muted-foreground">
                  Gol F / S
                </div>
                <div className="text-base font-black tabular-nums leading-tight mt-0.5 text-foreground dark:text-white">
                  {recordSnapshot.goalsFor} : {recordSnapshot.goalsAgainst}
                </div>
                <span
                  className={cn(
                    'inline-block mt-0.5 px-1.5 rounded text-[9px] font-black tabular-nums',
                    recordSummary.goalDiff > 0
                      ? 'bg-[hsl(var(--win-deep)/0.14)] dark:bg-[hsl(var(--win)/0.16)] text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))]'
                      : recordSummary.goalDiff < 0
                        ? 'bg-[hsl(var(--loss)/0.14)] dark:bg-[hsl(var(--loss)/0.16)] text-[hsl(var(--loss-deep))] dark:text-[hsl(var(--loss))]'
                        : 'bg-[hsl(var(--draw)/0.2)] text-muted-foreground dark:text-slate-300'
                  )}
                >
                  {recordSummary.goalDiff > 0
                    ? `+${recordSummary.goalDiff}`
                    : recordSummary.goalDiff}
                </span>
              </div>
            </div>

            {/* Slim Proportional V/N/P Bar */}
            <div className="h-1.5 w-full rounded-full overflow-hidden flex bg-muted dark:bg-white/10">
              {recordSnapshot.matchesPlayed > 0 && (
                <>
                  {recordSnapshot.wins > 0 && (
                    <div
                      className="h-full bg-[hsl(var(--win-deep))] dark:bg-[hsl(var(--win))] transition-all duration-500"
                      style={{ width: `${recordSummary.winPct}%` }}
                    />
                  )}
                  {recordSnapshot.draws > 0 && (
                    <div
                      className="h-full bg-[hsl(var(--draw))] transition-all duration-500"
                      style={{ width: `${recordSummary.drawPct}%` }}
                    />
                  )}
                  {recordSnapshot.losses > 0 && (
                    <div
                      className="h-full bg-[hsl(var(--loss))] transition-all duration-500"
                      style={{ width: `${recordSummary.lossPct}%` }}
                    />
                  )}
                </>
              )}
            </div>

            {/* Interactive Ultime 5 Form Strip */}
            {recentMatches.length > 0 && activeFormMatch && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                    Forma Recente
                  </span>
                  <div className="flex items-center gap-1.5">
                    {recentMatches.map((item, idx) => {
                      const isSelected = idx === Math.min(selectedFormIdx, recentMatches.length - 1);
                      return (
                        <button
                          key={item.match.id}
                          type="button"
                          onClick={() => setSelectedFormIdx(idx)}
                          className={cn(
                            'h-7 w-7 rounded-full text-[10px] font-black border flex items-center justify-center tabular-nums transition-all',
                            item.outcome === 'V'
                              ? 'bg-[hsl(var(--win-deep)/0.16)] dark:bg-[hsl(var(--win)/0.18)] text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))]'
                              : item.outcome === 'P'
                                ? 'bg-[hsl(var(--loss)/0.16)] dark:bg-[hsl(var(--loss)/0.18)] text-[hsl(var(--loss-deep))] dark:text-[hsl(var(--loss))]'
                                : 'bg-[hsl(var(--draw)/0.22)] text-muted-foreground dark:text-slate-200',
                            isSelected
                              ? 'border-foreground dark:border-white scale-105'
                              : 'border-transparent opacity-80 hover:opacity-100'
                          )}
                          aria-label={`${item.match.opponent} (${item.outcome})`}
                        >
                          {item.outcome}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      `/calendario/${activeFormMatch.match.id}?s=${activeFormMatch.match.seasonId}`
                    )
                  }
                  className="w-full rounded-lg px-2.5 py-1.5 text-[11px] font-semibold flex items-center justify-between border border-border/70 dark:border-white/10 bg-muted/40 dark:bg-white/[0.03] hover:border-primary/60 dark:hover:border-brand-green/60 text-foreground dark:text-white transition-colors tabular-nums"
                >
                  <span className="truncate">
                    {(() => {
                      const parsed = parseISO(activeFormMatch.match.date);
                      return isValid(parsed) ? format(parsed, 'dd/MM') : '';
                    })()}{' '}
                    · vs <strong className="font-black">{activeFormMatch.match.opponent}</strong> (
                    {activeFormMatch.match.isHome ? 'Casa' : 'Trasferta'})
                  </span>
                  <span className="font-black ml-2 shrink-0">
                    {activeFormMatch.match.result
                      ? `${activeFormMatch.match.result.home} - ${activeFormMatch.match.result.away}`
                      : '-'}
                  </span>
                </button>
              </div>
            )}

            {/* Casa vs Trasferta */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/70 dark:border-white/10 text-[10px] tabular-nums">
              <div className="flex flex-col gap-0.5">
                <span className="font-bold uppercase text-muted-foreground">Casa</span>
                <span className="font-black text-foreground dark:text-white truncate">
                  {formatCompactRecordLine(homeRecordSnapshot)}
                </span>
              </div>
              <div className="flex flex-col gap-0.5 text-right">
                <span className="font-bold uppercase text-muted-foreground">Trasferta</span>
                <span className="font-black text-foreground dark:text-white truncate">
                  {formatCompactRecordLine(awayRecordSnapshot)}
                </span>
              </div>
            </div>
          </section>

          {/* Compact Leader della Rosa */}
          <section className="rounded-2xl border border-primary/40 dark:border-brand-green/40 bg-card dark:bg-black/60 overflow-hidden shadow-sm">
            <div className="px-3.5 py-2 flex items-center justify-between border-b border-border/70 dark:border-white/10">
              <h3 className="text-xs font-black uppercase tracking-widest text-foreground dark:text-white">
                Leader della Rosa
              </h3>
              <button
                type="button"
                onClick={() => router.push('/statistiche')}
                className="inline-flex items-center gap-0.5 text-[10px] font-black uppercase text-muted-foreground hover:text-foreground dark:hover:text-white transition-colors"
              >
                <span>Classifica</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="divide-y divide-border/60 dark:divide-white/10">
              {leaderRows.map(({ key, label, icon: Icon, entry }) =>
                entry ? (
                  <button
                    key={key}
                    type="button"
                    onClick={() => router.push(`/membri/${entry.playerId}`)}
                    className="w-full px-3.5 py-1.5 flex items-center gap-2.5 text-left hover:bg-muted/60 dark:hover:bg-white/[0.04] transition-colors"
                  >
                    <div className="h-7 w-7 rounded-lg flex items-center justify-center shrink-0 border border-border/70 dark:border-white/10 bg-muted/50 dark:bg-white/[0.04]">
                      <Icon className="h-3.5 w-3.5 text-primary dark:text-brand-green" />
                    </div>
                    <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
                      <div className="min-w-0 truncate">
                        <span className="text-xs font-black text-foreground dark:text-white">
                          {entry.shortName}
                        </span>
                        <span className="text-[9px] font-bold uppercase text-muted-foreground ml-1.5">
                          {label}
                        </span>
                      </div>
                      <span className="text-[9px] font-semibold tabular-nums text-muted-foreground shrink-0">
                        {entry.role ? `${entry.role} · ` : ''}
                        {entry.meta}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0 pl-1">
                      <span className="text-base font-black tabular-nums text-foreground dark:text-white">
                        {entry.value}
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60" />
                    </div>
                  </button>
                ) : (
                  <div
                    key={key}
                    className="w-full px-3.5 py-1.5 flex items-center gap-2.5 text-left opacity-70"
                  >
                    <div className="h-7 w-7 rounded-lg flex items-center justify-center shrink-0 border border-border/70 dark:border-white/10 bg-muted/50 dark:bg-white/[0.04]">
                      <Icon className="h-3.5 w-3.5 text-primary dark:text-brand-green" />
                    </div>
                    <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-muted-foreground">Nessuno</span>
                      <span className="text-[9px] font-bold uppercase text-muted-foreground">
                        {label}
                      </span>
                    </div>
                  </div>
                )
              )}
            </div>
          </section>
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
