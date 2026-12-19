"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ArrowLeft, FileDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { parseError, missingSeasonError } from "@/lib/error-utils";
import { useStatsStore } from "@/store/useStatsStore";
import { useSeasonsStore } from "@/store/useSeasonsStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useToast } from "@/hooks/use-toast";
import { exportTeamStatsPdf } from "@/lib/pdf-export";
import { displayPlayerName } from "@/lib/utils";
import { MatchTypeFilters } from "@/components/statistiche/match-type-filters";

// Dynamic imports for chart components
const VenueStatsCharts = dynamic(
  () => import("@/components/statistiche/venue-stats-charts").then(mod => mod.VenueStatsCharts),
  { loading: () => <Skeleton className="h-80 w-full" />, ssr: false }
);
const GoalVenueCharts = dynamic(
  () => import("@/components/statistiche/goal-venue-charts").then(mod => mod.GoalVenueCharts),
  { loading: () => <Skeleton className="h-80 w-full" />, ssr: false }
);
const TeamPerformanceChart = dynamic(
  () => import("@/components/statistiche/team-performance-chart").then(mod => mod.TeamPerformanceChart),
  { loading: () => <Skeleton className="h-80 w-full" />, ssr: false }
);
const GoalsIntervalChart = dynamic(
  () => import("@/components/statistiche/goals-interval-chart").then(mod => mod.GoalsIntervalChart),
  { loading: () => <Skeleton className="h-80 w-full" />, ssr: false }
);
const SquadUsageChart = dynamic(
  () => import("@/components/statistiche/squad-usage-chart").then(mod => mod.SquadUsageChart),
  { loading: () => <Skeleton className="h-[420px] w-full" />, ssr: false }
);
const SquadFormationView = dynamic(
  () => import("@/components/statistiche/squad-formation-view").then(mod => mod.SquadFormationView),
  { loading: () => <Skeleton className="h-[600px] w-full" />, ssr: false }
);
const TeamRecord = dynamic(
  () => import("@/components/statistiche/team-record").then(mod => mod.TeamRecord),
  { loading: () => <Skeleton className="h-28 w-full" />, ssr: false }
);
const PlayerLeaderboard = dynamic(
  () => import("@/components/statistiche/player-leaderboard").then(mod => mod.PlayerLeaderboard),
  { loading: () => <Skeleton className="h-96 w-full" />, ssr: false }
);

export default function StatistichePage() {
  const router = useRouter();
  const { activeSeason, error: seasonsError, fetchAll: fetchSeasons } = useSeasonsStore();
  const teamName = useSettingsStore((s) => s.teamName);
  const teamLogo = useSettingsStore((s) => s.teamLogo);
  const { toast } = useToast();
  const {
    teamRecord,
    homeRecord,
    awayRecord,
    playerLeaderboard,
    goalsIntervals,
    goalsConcededIntervals,
    advancedLeaderboard,
    loading,
    error: statsError,
    loadDetailedStats,
    matchFilter,
    setMatchFilter,
    detailedContext,
  } = useStatsStore();
  const [activeMainTab, setActiveMainTab] = useState('record');
  const [exportingPdf, setExportingPdf] = useState(false);

  const handleExportPdf = async () => {
    if (!teamRecord || exportingPdf) return;
    setExportingPdf(true);
    try {
      const playerNamesById: Record<string, string> = {};
      if (detailedContext?.players) {
        for (const p of detailedContext.players) {
          playerNamesById[p.id] = displayPlayerName(p);
        }
      }
      for (const row of playerLeaderboard) {
        if (!playerNamesById[row.playerId]) {
          playerNamesById[row.playerId] = row.name;
        }
      }
      const outcome = await exportTeamStatsPdf({
        teamName,
        teamLogo,
        seasonName: activeSeason?.name,
        matchFilter,
        teamRecord,
        homeRecord,
        awayRecord,
        goalsIntervals,
        goalsConcededIntervals,
        playerLeaderboard,
        advancedLeaderboard,
        playerNamesById,
      });
      if (outcome === 'downloaded') {
        toast({
          title: 'Report PDF pronto',
          description: 'Statistiche scaricate in formato PDF.',
        });
      }
    } catch (e) {
      console.error(e);
      toast({
        variant: 'destructive',
        title: 'Errore esportazione PDF',
        description: 'Impossibile generare il report statistiche.',
      });
    } finally {
      setExportingPdf(false);
    }
  };

  useEffect(() => {
    const initialize = async () => {
      await fetchSeasons();
      const activeId = useSeasonsStore.getState().activeSeason?.id;
      if (activeId) {
        await loadDetailedStats(activeId);
      }
    };
    initialize();
  }, [loadDetailedStats, fetchSeasons]);

  const hasPageError = seasonsError || statsError;

  if (!loading && !activeSeason && !seasonsError) {
    return (
      <div className="pb-24 pt-4">
        <ErrorState error={missingSeasonError()} />
      </div>
    );
  }

  if (hasPageError) {
    return (
      <div className="pb-24 pt-4">
        <ErrorState
          error={parseError(seasonsError || statsError)}
          onRetry={() => {
            fetchSeasons().then(() => {
              const activeId = useSeasonsStore.getState().activeSeason?.id;
              if (activeId) {
                loadDetailedStats(activeId);
              }
            });
          }}
          fullScreen
        />
      </div>
    );
  }

  return (
    <div className="space-y-3 pb-24">
      {/* Compact top header (Statistiche resta assente dalla bottom-nav mobile) */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/')}
            className="h-8 px-2 rounded-xl text-muted-foreground hover:text-foreground flex items-center gap-1 font-black uppercase text-[10px] tracking-widest"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Dashboard</span>
          </Button>
          <span className="text-muted-foreground/30">/</span>
          <h1 className="text-xs font-black uppercase tracking-widest text-foreground dark:text-white truncate">
            Statistiche
          </h1>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportPdf}
            disabled={loading || !teamRecord || exportingPdf}
            className="h-7 px-2.5 rounded-full border-primary/40 dark:border-brand-green/50 text-foreground dark:text-white text-[10px] font-black uppercase tracking-wider gap-1 shrink-0"
          >
            {exportingPdf ? (
              <Loader2 className="h-3 w-3 animate-spin text-primary dark:text-brand-green" />
            ) : (
              <FileDown className="h-3 w-3 text-primary dark:text-brand-green" />
            )}
            <span>PDF</span>
          </Button>
          {activeSeason?.name && (
            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/10 dark:bg-brand-green/15 border border-primary/40 dark:border-brand-green/50 text-foreground dark:text-white shrink-0">
              {activeSeason.name}
            </span>
          )}
        </div>
      </div>

      {/* Top filter: Totale / Campionato / Torneo / Amichevole */}
      <MatchTypeFilters
        context={detailedContext || undefined}
        loadingContext={loading || !detailedContext}
        filter={matchFilter}
        onFilterChange={setMatchFilter}
      />

      <Tabs value={activeMainTab} onValueChange={setActiveMainTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4 h-10 bg-transparent border-b border-border dark:border-white/10 rounded-none p-0 mb-3">
          <TabsTrigger value="record" className="h-10 text-[10px] font-black uppercase tracking-wider rounded-none bg-transparent border-b-2 border-transparent text-muted-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-primary dark:data-[state=active]:border-brand-green data-[state=active]:text-foreground dark:data-[state=active]:text-white transition-colors">Record</TabsTrigger>
          <TabsTrigger value="leaderboard" className="h-10 text-[10px] font-black uppercase tracking-wider rounded-none bg-transparent border-b-2 border-transparent text-muted-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-primary dark:data-[state=active]:border-brand-green data-[state=active]:text-foreground dark:data-[state=active]:text-white transition-colors">Giocatori</TabsTrigger>
          <TabsTrigger value="utilizzo" className="h-10 text-[10px] font-black uppercase tracking-wider rounded-none bg-transparent border-b-2 border-transparent text-muted-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-primary dark:data-[state=active]:border-brand-green data-[state=active]:text-foreground dark:data-[state=active]:text-white transition-colors">Utilizzo</TabsTrigger>
          <TabsTrigger value="grafici" className="h-10 text-[10px] font-black uppercase tracking-wider rounded-none bg-transparent border-b-2 border-transparent text-muted-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-primary dark:data-[state=active]:border-brand-green data-[state=active]:text-foreground dark:data-[state=active]:text-white transition-colors">Grafici</TabsTrigger>
        </TabsList>

        <TabsContent value="record" className="mt-0">
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-44 w-full rounded-2xl" />
              <div className="grid gap-3 md:grid-cols-2">
                <Skeleton className="h-24 w-full rounded-2xl" />
                <Skeleton className="h-24 w-full rounded-2xl" />
              </div>
            </div>
          ) : (
            <TeamRecord />
          )}
        </TabsContent>

        <TabsContent value="leaderboard" className="mt-0">
          {loading ? (
            <Skeleton className="h-96 w-full rounded-2xl" />
          ) : (
            <PlayerLeaderboard />
          )}
        </TabsContent>

        <TabsContent value="utilizzo" className="mt-0">
          {loading ? (
            <Skeleton className="h-[420px] w-full rounded-2xl" />
          ) : (
            <Tabs defaultValue="rosa" className="w-full">
              <div className="flex items-center justify-between mb-3">
                <TabsList className="bg-muted dark:bg-black/40 border border-border dark:border-white/10 p-0.5 rounded-lg h-8 transition-colors">
                  <TabsTrigger value="rosa" className="h-7 text-[9px] font-black uppercase rounded-md px-4 data-[state=active]:bg-background dark:data-[state=active]:bg-black data-[state=active]:text-foreground dark:data-[state=active]:text-white transition-all">ROSA</TabsTrigger>
                  <TabsTrigger value="formazione" className="h-7 text-[9px] font-black uppercase rounded-md px-4 data-[state=active]:bg-background dark:data-[state=active]:bg-black data-[state=active]:text-foreground dark:data-[state=active]:text-white transition-all">FORMAZIONE</TabsTrigger>
                </TabsList>
              </div>
              <TabsContent value="rosa" className="mt-0">
                <SquadUsageChart />
              </TabsContent>
              <TabsContent value="formazione" className="mt-0">
                <SquadFormationView />
              </TabsContent>
            </Tabs>
          )}
        </TabsContent>

        <TabsContent value="grafici" className="mt-0">
          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <Skeleton className="h-48 w-full rounded-2xl" />
              <Skeleton className="h-48 w-full rounded-2xl" />
              <Skeleton className="h-52 w-full rounded-2xl" />
              <Skeleton className="h-52 w-full rounded-2xl" />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <VenueStatsCharts />
                <GoalVenueCharts />
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <TeamPerformanceChart />
                <GoalsIntervalChart />
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
