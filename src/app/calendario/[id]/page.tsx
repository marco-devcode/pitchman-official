
"use client";

import { useEffect, useState, useMemo, Suspense } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MatchLineupTab } from "@/components/partite/match-lineup-tab";
import { MatchEventsTab } from "@/components/partite/match-events-tab";
import { MatchNotesTab } from "@/components/partite/match-notes-tab";
import { useMatchDetailStore } from "@/store/useMatchDetailStore";
import { useMatchesStore } from "@/store/useMatchesStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { MatchFormDialog } from "@/components/partite/match-form-dialog";
import { CalendarDays, Settings2, Users, Zap, FileText, Home, Plane, AlertCircle, ArrowLeft, Clock, Shield } from 'lucide-react';
import { format, parseISO, isValid } from 'date-fns';
import { it } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import {
  buildRoundLabelMap,
  getMatchOutcome,
  getMatchRoundPrefix,
} from '@/lib/calendario-helpers';

function MatchDetailContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const id = params.id as string;
  const urlSeasonId = searchParams.get('s');

  const { match, lineup, loading, error, load, updateMatch } = useMatchDetailStore();
  const allMatches = useMatchesStore((state) => state.matches);
  const teamName = useSettingsStore((state) => state.teamName);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const roundLabel = useMemo(() => {
    if (!match) return null;
    if (allMatches.length > 0) {
      const sorted = [...allMatches].sort(
        (a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime()
      );
      const label = buildRoundLabelMap(sorted).get(match.id);
      if (label) return label;
    }
    if (typeof match.round === 'number' && match.round > 0) {
      return `${getMatchRoundPrefix(match.type)}${match.round}`;
    }
    return null;
  }, [match, allMatches]);

  useEffect(() => {
    if (id) {
      load(id, urlSeasonId || undefined);
    }
  }, [id, urlSeasonId, load]);

  const handleSaveMatch = async (data: any) => {
    await updateMatch(data);
  };

  if (loading) {
    return (
      <div className="space-y-4 max-w-4xl mx-auto">
        <Skeleton className="h-12 w-3/4" />
        <Skeleton className="h-48 w-full rounded-2xl" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 max-w-md mx-auto text-center px-4">
        <div className="h-24 w-24 rounded-full bg-destructive/10 dark:bg-destructive/20 flex items-center justify-center mb-2 border border-destructive/20 dark:border-destructive/30 shadow-sm dark:shadow-[0_0_20px_rgba(239,68,68,0.2)] relative">
          <AlertCircle className="h-12 w-12 text-destructive opacity-90" />
          <div className="absolute inset-0 rounded-full animate-pulse opacity-20 bg-destructive"></div>
        </div>
        <h2 className="text-2xl font-black text-foreground dark:text-white uppercase tracking-widest mt-2 relative after:content-[''] after:absolute after:bottom-[-8px] after:left-1/2 after:-translate-x-1/2 after:w-16 after:h-[3px] after:bg-gradient-to-r after:from-transparent after:via-destructive dark:after:via-destructive after:to-transparent">
          Dettagli non disponibili
        </h2>
        <Card className="mt-4 border-destructive/20 bg-card/5 w-full rounded-2xl shadow-sm dark:shadow-[0_0_15px_rgba(239,68,68,0.05)] dark:bg-black/40 backdrop-blur-sm">
          <CardContent className="p-4">
            <p className="text-sm font-medium text-destructive/80 dark:text-red-400 leading-relaxed">
              {error}
            </p>
          </CardContent>
        </Card>
        <div className="flex gap-3 w-full mt-4">
          <Button
            variant="outline"
            className="flex-1 font-black uppercase text-xs tracking-wider rounded-xl bg-background dark:bg-black border-2 border-border dark:border-white/10 text-foreground dark:text-white hover:bg-muted dark:hover:bg-white/5 h-12 transition-all shadow-sm"
            onClick={() => router.push('/calendario')}
          >
            <ArrowLeft className="h-4 w-4 mr-2" /> Torna Indietro
          </Button>
          <Button
            className="flex-1 font-black uppercase text-xs tracking-wider rounded-xl bg-primary dark:bg-black border-2 border-transparent dark:border-brand-green/80 text-white dark:text-white hover:opacity-90 dark:hover:bg-brand-green/10 h-12 shadow-md dark:shadow-theme-strong transition-all"
            onClick={() => load(id, urlSeasonId || undefined)}
          >
            Riprova
          </Button>
        </div>
      </div>
    );
  }

  if (!match) return null;

  const parsedDate = parseISO(match.date);
  const formattedDate = isValid(parsedDate)
    ? format(parsedDate, "dd MMM yyyy", { locale: it })
    : new Date(match.date).toLocaleDateString('it-IT', { day: '2-digit', month: 'short', year: 'numeric' });
  const hasResult = match.status === 'completed' || !!match.result;
  const outcome = hasResult ? getMatchOutcome(match) : null;
  const statusPill = outcome === 'V'
    ? { label: 'Vittoria', className: 'bg-[hsl(var(--win-deep)/0.14)] dark:bg-[hsl(var(--win)/0.16)] text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))]' }
    : outcome === 'N'
      ? { label: 'Pareggio', className: 'bg-[hsl(var(--draw)/0.2)] text-muted-foreground dark:text-slate-300' }
      : outcome === 'P'
        ? { label: 'Sconfitta', className: 'bg-[hsl(var(--loss)/0.14)] dark:bg-[hsl(var(--loss)/0.16)] text-[hsl(var(--loss-deep))] dark:text-[hsl(var(--loss))]' }
        : match.status === 'canceled'
          ? { label: 'Annullata', className: 'bg-rose-500/10 text-rose-500 border border-rose-500/30' }
          : { label: 'Programmata', className: 'bg-primary/10 dark:bg-brand-green/15 border border-primary/40 dark:border-brand-green/50 text-foreground dark:text-white' };

  return (
    <div className="max-w-4xl mx-auto space-y-4 pb-20">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 pt-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/calendario')}
            className="h-9 px-2.5 rounded-xl text-muted-foreground hover:text-foreground flex items-center gap-1.5 font-black uppercase text-[10px] tracking-widest"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Calendario</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsFormOpen(true)}
            className="h-9 px-3 rounded-xl bg-card dark:bg-black border-border dark:border-brand-green/30 text-foreground dark:text-white hover:bg-muted dark:hover:bg-brand-green/10 flex items-center gap-1.5 font-black uppercase text-[10px] tracking-widest"
          >
            <Settings2 className="h-3.5 w-3.5 text-primary dark:text-brand-green" />
            <span>Modifica</span>
          </Button>
        </div>

        <Card className="bg-card dark:bg-black/80 border border-border dark:border-brand-green/30 shadow-sm dark:shadow-theme overflow-hidden rounded-2xl text-foreground">
          <CardContent className="p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/70 dark:border-white/10">
              <span className="text-[10px] font-black uppercase tracking-widest text-foreground dark:text-white truncate">
                {match.type}{roundLabel ? ` · ${roundLabel}` : ''}
              </span>
              <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wide shrink-0", statusPill.className)}>
                {statusPill.label}
              </span>
            </div>

            <div className="flex items-center justify-between w-full gap-2 sm:gap-4 py-1">
              <div className="flex-1 text-center min-w-0 space-y-1">
                <p
                  className={cn(
                    "text-[10px] sm:text-xs font-black uppercase tracking-wider truncate",
                    match.isHome ? "text-foreground dark:text-white" : "text-muted-foreground"
                  )}
                >
                  {match.isHome ? (teamName || "PITCHMAN") : match.opponent.toUpperCase()}
                </p>
                <p className="text-5xl md:text-6xl font-black tabular-nums leading-none text-foreground dark:text-white">
                  {match.result?.home ?? "-"}
                </p>
              </div>

              <div className="text-2xl md:text-3xl font-black text-muted-foreground/30 px-1 self-end pb-1 shrink-0">
                {match.result ? "-" : "VS"}
              </div>

              <div className="flex-1 text-center min-w-0 space-y-1">
                <p
                  className={cn(
                    "text-[10px] sm:text-xs font-black uppercase tracking-wider truncate",
                    !match.isHome ? "text-foreground dark:text-white" : "text-muted-foreground"
                  )}
                >
                  {!match.isHome ? (teamName || "PITCHMAN") : match.opponent.toUpperCase()}
                </p>
                <p className="text-5xl md:text-6xl font-black tabular-nums leading-none text-foreground dark:text-white">
                  {match.result?.away ?? "-"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-3 border-t border-border/70 dark:border-white/10 text-[11px] font-bold text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5 text-primary dark:text-brand-green" />
                <span className="text-foreground dark:text-white capitalize">{formattedDate}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                {match.isHome ? (
                  <Home className="h-3.5 w-3.5 text-primary dark:text-brand-green" />
                ) : (
                  <Plane className="h-3.5 w-3.5 text-primary dark:text-brand-green" />
                )}
                <span className="uppercase tracking-wider text-foreground dark:text-white">
                  {match.isHome ? 'Casa' : 'Trasferta'}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-primary dark:text-brand-green" />
                <span className="tabular-nums text-foreground dark:text-white">{match.duration}&apos;</span>
              </span>
              {lineup?.formation && (
                <span className="inline-flex items-center gap-1.5">
                  <Shield className="h-3.5 w-3.5 text-primary dark:text-brand-green" />
                  <span className="text-foreground dark:text-white">{lineup.formation}</span>
                </span>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue={searchParams.get('tab') || "eventi"} className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-4 h-12 bg-muted/50 dark:bg-black/40 border border-border dark:border-brand-green/20 p-1 rounded-xl">
          <TabsTrigger value="eventi" className="flex items-center gap-1.5 text-[9px] font-black uppercase rounded-lg data-[state=active]:bg-muted dark:data-[state=active]:bg-black data-[state=active]:text-foreground dark:data-[state=active]:text-white data-[state=active]:border data-[state=active]:border-primary dark:data-[state=active]:border-brand-green data-[state=active]:shadow-sm dark:data-[state=active]:shadow-theme text-muted-foreground transition-all">
            <Zap className="h-3.5 w-3.5 text-primary dark:text-brand-green" /> Cronaca
          </TabsTrigger>
          <TabsTrigger value="formazione" className="flex items-center gap-1.5 text-[9px] font-black uppercase rounded-lg data-[state=active]:bg-muted dark:data-[state=active]:bg-black data-[state=active]:text-foreground dark:data-[state=active]:text-white data-[state=active]:border data-[state=active]:border-primary dark:data-[state=active]:border-brand-green data-[state=active]:shadow-sm dark:data-[state=active]:shadow-theme text-muted-foreground transition-all">
            <Users className="h-3.5 w-3.5 text-primary dark:text-brand-green" /> Formazione
          </TabsTrigger>
          <TabsTrigger value="note" className="flex items-center gap-1.5 text-[9px] font-black uppercase rounded-lg data-[state=active]:bg-muted dark:data-[state=active]:bg-black data-[state=active]:text-foreground dark:data-[state=active]:text-white data-[state=active]:border data-[state=active]:border-primary dark:data-[state=active]:border-brand-green data-[state=active]:shadow-sm dark:data-[state=active]:shadow-theme text-muted-foreground transition-all">
            <FileText className="h-3.5 w-3.5 text-primary dark:text-brand-green" /> Note
          </TabsTrigger>
        </TabsList>

        <TabsContent value="eventi" className="outline-none">
          <MatchEventsTab />
        </TabsContent>

        <TabsContent value="formazione" className="outline-none">
          <MatchLineupTab />
        </TabsContent>

        <TabsContent value="note" className="outline-none">
          <MatchNotesTab />
        </TabsContent>
      </Tabs>

      <MatchFormDialog
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        onSave={handleSaveMatch}
        match={match}
      />
    </div>
  );
}

export default function MatchDetailPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center uppercase font-black text-muted-foreground animate-pulse">Inizializzazione Sistema...</div>}>
      <MatchDetailContent />
    </Suspense>
  );
}
