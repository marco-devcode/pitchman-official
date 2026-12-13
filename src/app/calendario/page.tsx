"use client";

import { useEffect, useState, useMemo, useRef } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/useAuthStore';
import { useMatchesStore } from '@/store/useMatchesStore';
import { useSeasonsStore } from '@/store/useSeasonsStore';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Calendar as CalendarIcon,
  ArrowRight,
  Home,
  Plane,
  History,
  PlusCircle,
  ChevronRight,
  Globe,
  ClipboardCopy,
  Trash2,
  Pencil,
  Save
} from "lucide-react";
import { PiTrafficCone } from "react-icons/pi";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { cn } from '@/lib/utils';
import { scoreBoxStyle } from '@/lib/score-box';
import { getNextMatch } from '@/lib/match-events';
import {
  buildRoundLabelMap,
  formatNextMatchBadge,
  getMatchOutcome,
  getRecentCompletedMatches,
  type MatchOutcomeCode,
} from '@/lib/calendario-helpers';
import { MATCH_TYPES, type MatchType } from '@/lib/types';
const MatchFormDialog = dynamic(() => import("@/components/partite/match-form-dialog").then((mod) => mod.MatchFormDialog), { ssr: false });
const ImportTuttocampoDialog = dynamic(() => import("@/components/partite/import-tuttocampo-dialog").then((mod) => mod.ImportTuttocampoDialog), { ssr: false });
const ImportCalendarioScraperDialog = dynamic(() => import("@/components/partite/import-calendario-scraper-dialog").then((mod) => mod.ImportCalendarioScraperDialog), { ssr: false });
import { RoleGuard } from "@/components/auth/RoleGuard";
import { useStatsStore } from "@/store/useStatsStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const OUTCOME_STYLES: Record<
  MatchOutcomeCode,
  { bar: string; pill: string; selectedBorder: string }
> = {
  V: {
    bar: 'bg-[hsl(var(--win-deep))] dark:bg-[hsl(var(--win))]',
    pill: 'bg-[hsl(var(--win-deep)/0.14)] dark:bg-[hsl(var(--win)/0.16)] text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))]',
    selectedBorder: 'border-[hsl(var(--win-deep))] dark:border-[hsl(var(--win))]',
  },
  N: {
    bar: 'bg-[hsl(var(--draw))]',
    pill: 'bg-[hsl(var(--draw)/0.2)] text-muted-foreground dark:text-slate-300',
    selectedBorder: 'border-muted-foreground dark:border-slate-300',
  },
  P: {
    bar: 'bg-[hsl(var(--loss))]',
    pill: 'bg-[hsl(var(--loss)/0.14)] dark:bg-[hsl(var(--loss)/0.16)] text-[hsl(var(--loss-deep))] dark:text-[hsl(var(--loss))]',
    selectedBorder: 'border-[hsl(var(--loss-deep))] dark:border-[hsl(var(--loss))]',
  },
};

export default function CalendarioPage() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [isMatchFormOpen, setIsMatchFormOpen] = useState(false);
  const [isScraperImportOpen, setIsScraperImportOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isDeleteAllOpen, setIsDeleteAllOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [pendingDeletions, setPendingDeletions] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<MatchType | 'all'>('all');
  const [selectedRecentId, setSelectedRecentId] = useState<string | null>(null);

  const activeSeason = useSeasonsStore((s) => s.activeSeason);
  const fetchSeasons = useSeasonsStore((s) => s.fetchAll);
  const matches = useMatchesStore((s) => s.matches);
  const fetchMatches = useMatchesStore((s) => s.fetchAll);
  const addMatch = useMatchesStore((s) => s.add);
  const removeMatch = useMatchesStore((s) => s.remove);
  const removeAllMatches = useMatchesStore((s) => s.removeAll);
  const loading = useMatchesStore((s) => s.loading);
  const loadSummaryStats = useStatsStore((s) => s.loadSummaryStats);
  const statsDefaultFilter = useSettingsStore((s) => s.statsDefaultFilter);
  const fetchSettings = useSettingsStore((s) => s.fetchSettings);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const init = async () => {
      if (!isAuthenticated || !user) {
        if (mounted) router.push('/login');
        return;
      }

      await fetchSeasons();
      const season = useSeasonsStore.getState().activeSeason;
      if (season) {
        await fetchMatches(season.id);
      }
    };

    if (mounted) {
      init();
    }
  }, [mounted, isAuthenticated, user, fetchSeasons, fetchMatches, router]);

  const sortedMatches = useMemo(() => {
    return [...matches].sort((a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime());
  }, [matches]);

  const roundLabelMap = useMemo(() => buildRoundLabelMap(sortedMatches), [sortedMatches]);

  const nextMatch = useMemo(() => getNextMatch(sortedMatches), [sortedMatches]);

  const recentMatches = useMemo(() => getRecentCompletedMatches(sortedMatches, 5), [sortedMatches]);

  const selectedRecent = useMemo(() => {
    if (recentMatches.length === 0) return null;
    if (selectedRecentId) {
      const found = recentMatches.find((item) => item.match.id === selectedRecentId);
      if (found) return found;
    }
    return recentMatches[recentMatches.length - 1];
  }, [recentMatches, selectedRecentId]);

  const handleCreateMatch = async (data: any) => {
    const newMatch = await addMatch(data);
    if (newMatch) {
      loadSummaryStats(activeSeason?.id);
    }
  };

  const handleSaveChanges = async () => {
    const seasonId = activeSeason?.id;
    for (const id of pendingDeletions) {
      await removeMatch(id);
    }
    if (seasonId) loadSummaryStats(seasonId);
    setPendingDeletions([]);
    setIsEditMode(false);
  };

  const handleCancelChanges = () => {
    setPendingDeletions([]);
    setIsEditMode(false);
  };

  const UI_Matches = useMemo(() => {
    return sortedMatches.filter(m => !pendingDeletions.includes(m.id));
  }, [sortedMatches, pendingDeletions]);

  // Tab visibili solo se esiste almeno un evento di quel tipo
  const presentTypes = useMemo(
    () => MATCH_TYPES.filter(t => matches.some(m => m.type === t)),
    [matches]
  );

  const filteredMatches = useMemo(() => {
    if (activeTab === 'all') return UI_Matches;
    return UI_Matches.filter(m => m.type === activeTab);
  }, [UI_Matches, activeTab]);

  /**
   * La tab iniziale segue la stessa preferenza che governa le statistiche:
   * se in Gestione squadra hai scelto 'Campionato', il calendario si apre sul
   * campionato invece che su tutte.
   *
   * Si applica SOLO all'apertura e quando la preferenza cambia: dopo, la tab
   * e' dell'utente.
   */
  const tabSettataDaPreferenza = useRef(false);
  useEffect(() => {
    if (tabSettataDaPreferenza.current) return;
    if (!statsDefaultFilter || statsDefaultFilter === 'all') {
      tabSettataDaPreferenza.current = true;
      return;
    }
    if (loading) return;
    const esiste = matches.some((m) => m.type === statsDefaultFilter);
    setActiveTab(esiste ? statsDefaultFilter : 'all');
    tabSettataDaPreferenza.current = true;
  }, [statsDefaultFilter, matches, loading]);

  useEffect(() => {
    if (user) fetchSettings(user.id);
  }, [user, fetchSettings]);

  const handleDeleteAllMatches = async () => {
    const seasonId = activeSeason?.id;
    setIsDeleteAllOpen(false);
    setIsEditMode(false);
    setPendingDeletions([]);
    setTimeout(async () => {
      try {
        await removeAllMatches();
        if (seasonId) loadSummaryStats(seasonId);
        document.body.style.pointerEvents = "";
      } catch (error) {
        console.error("Errore durante l'eliminazione di tutte le partite:", error);
      }
    }, 200);
  };

  if (!mounted) return null;

  return (
    <div className="space-y-4 pb-24">
      {/* 1. RIGA UNICA FILTRI + AZIONI */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden py-0.5 min-w-0">
          {(['all', ...presentTypes] as (MatchType | 'all')[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setActiveTab(t)}
              className={cn(
                'px-2.5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider transition-all whitespace-nowrap shrink-0',
                activeTab === t
                  ? 'bg-background dark:bg-white/10 border border-primary/50 dark:border-brand-green/60 text-foreground dark:text-white'
                  : 'border border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              {t === 'all' ? 'Tutte' : t}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <RoleGuard allowedRoles={['developer']}>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 rounded-xl bg-muted/60 dark:bg-black/80 border-border dark:border-brand-green/30 text-foreground dark:text-white hover:bg-muted dark:hover:bg-black transition-all shadow-sm"
              onClick={() => setIsScraperImportOpen(true)}
              title="Sincronizza da URL (Scraping)"
              aria-label="Sincronizza da URL (Scraping)"
            >
              <Globe className="h-3.5 w-3.5 text-primary dark:text-brand-green" />
            </Button>
          </RoleGuard>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 rounded-xl bg-muted/60 dark:bg-black/80 border-border dark:border-brand-green/30 text-foreground dark:text-white hover:bg-muted dark:hover:bg-black transition-all shadow-sm"
            onClick={() => setIsImportOpen(true)}
            title="Importazione Smart (Copia e Incolla)"
            aria-label="Importazione Smart (Copia e Incolla)"
          >
            <ClipboardCopy className="h-3.5 w-3.5 text-primary dark:text-brand-green" />
          </Button>
          <Button
            className="h-8 px-2.5 rounded-xl bg-primary dark:bg-brand-green text-white dark:text-black hover:opacity-90 transition-all shadow-sm dark:shadow-theme flex items-center gap-1"
            onClick={() => setIsMatchFormOpen(true)}
            title="Nuova Partita"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span className="font-black uppercase text-[10px] tracking-wide">Partita</span>
          </Button>
        </div>
      </div>

      {/* 2. HERO PROSSIMO INCONTRO */}
      {nextMatch && (
        <Card
          onClick={() => router.push(`/calendario/${nextMatch.id}`)}
          className="rounded-2xl border border-primary/40 dark:border-brand-green/50 bg-gradient-to-br from-primary/10 via-card to-card dark:from-brand-green/15 dark:via-black/90 dark:to-black cursor-pointer group hover:border-primary dark:hover:border-brand-green transition-all shadow-md dark:shadow-theme"
        >
          <CardContent className="p-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="h-1.5 w-1.5 rounded-full bg-primary dark:bg-brand-green animate-pulse shrink-0" />
                <span className="text-[10px] font-black uppercase tracking-widest text-primary dark:text-brand-green whitespace-nowrap">
                  Prossimo · {roundLabelMap.get(nextMatch.id) ?? ''}
                </span>
                <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-md bg-muted dark:bg-white/10 text-muted-foreground truncate">
                  {nextMatch.type}
                </span>
              </div>
              <span className="text-[10px] font-black uppercase tracking-wide tabular-nums px-2 py-0.5 rounded-full bg-primary/15 dark:bg-brand-green/15 text-primary dark:text-brand-green shrink-0">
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
              <div className="h-9 w-9 rounded-xl bg-primary dark:bg-brand-green text-white dark:text-black flex items-center justify-center shrink-0 shadow-sm group-hover:translate-x-0.5 transition-transform">
                <ArrowRight className="h-4 w-4" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 3. ULTIMI INCONTRI (INTERATTIVO & COMPATTO) */}
      <section>
        {selectedRecent ? (
          <Card className="bg-card dark:bg-black/60 border border-border dark:border-white/10 rounded-2xl overflow-hidden shadow-sm">
            <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 border-b border-border/70 dark:border-white/10">
              <div className="flex items-center gap-1.5">
                <History className="h-3.5 w-3.5 text-primary dark:text-brand-green" />
                <h3 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                  Ultimi Incontri
                </h3>
              </div>

              <div className="flex items-center gap-1.5">
                {recentMatches.map((item) => {
                  const style = OUTCOME_STYLES[item.outcome];
                  const isSelected = selectedRecent.match.id === item.match.id;
                  return (
                    <button
                      key={item.match.id}
                      type="button"
                      onClick={() => setSelectedRecentId(item.match.id)}
                      aria-label={`${item.outcome} contro ${item.match.opponent}`}
                      aria-pressed={isSelected}
                      className={cn(
                        "h-6 w-6 rounded-full text-[10px] font-black flex items-center justify-center transition-all cursor-pointer",
                        style.pill,
                        isSelected
                          ? cn("scale-110 border-2", style.selectedBorder)
                          : "opacity-75 hover:opacity-100 border border-transparent"
                      )}
                    >
                      {item.outcome}
                    </button>
                  );
                })}
              </div>
            </div>

            {(() => {
              const m = selectedRecent.match;
              const style = OUTCOME_STYLES[selectedRecent.outcome];
              const s = scoreBoxStyle({
                isHome: m.isHome,
                home: Number(m.result?.home ?? 0),
                away: Number(m.result?.away ?? 0),
              });
              return (
                <div
                  onClick={() => router.push(`/calendario/${m.id}`)}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-muted/50 dark:hover:bg-white/[0.04] transition-colors group"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className={cn("h-7 w-1 rounded-full shrink-0", style.bar)} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground tabular-nums">
                        {format(parseISO(m.date), "dd/MM/yyyy")} · {m.isHome ? "Casa" : "Trasferta"}
                      </p>
                      <p className="text-xs sm:text-sm font-black uppercase truncate text-foreground dark:text-white group-hover:text-primary dark:group-hover:text-brand-green transition-colors">
                        {m.opponent}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={cn("px-2.5 py-1 rounded-lg text-xs font-black tabular-nums whitespace-nowrap", style.pill)}>
                      {s.pair[0]} - {s.pair[1]}
                    </span>
                    <ChevronRight className="h-4 w-4 text-muted-foreground/60 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              );
            })()}
          </Card>
        ) : (
          <div className="p-5 border border-dashed border-border dark:border-white/10 rounded-2xl text-center space-y-1">
            <div className="inline-flex items-center gap-1.5 text-muted-foreground">
              <History className="h-3.5 w-3.5 text-primary dark:text-brand-green" />
              <span className="text-[10px] font-black uppercase tracking-widest">Ultimi Incontri</span>
            </div>
            <p className="text-xs font-bold uppercase text-muted-foreground/70">Nessun risultato registrato</p>
          </div>
        )}
      </section>

      {/* 4. LISTA COMPLETA (ALTA DENSITA', HAIRLINE) */}
      <section className="space-y-2">
        <div className="flex items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2">
            <CalendarIcon className="h-3.5 w-3.5 text-primary dark:text-brand-green" />
            <h3 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              Tutte le Partite
            </h3>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-muted dark:bg-white/10 text-muted-foreground tabular-nums">
              {filteredMatches.length} Gare
            </span>
          </div>

          {!isEditMode ? (
            sortedMatches.length > 0 && (
              <button
                type="button"
                className="h-7 px-2 rounded-lg border border-border dark:border-white/10 bg-card dark:bg-white/[0.03] text-[10px] font-bold uppercase tracking-wide text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors cursor-pointer"
                onClick={() => setIsEditMode(true)}
                title="Modifica Lista"
              >
                <Pencil className="h-3 w-3" />
                <span>Modifica</span>
              </button>
            )
          ) : (
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                className="h-7 px-2.5 text-[10px] font-black uppercase border-border dark:border-brand-green/50 text-foreground dark:text-white hover:bg-muted dark:hover:bg-brand-green/10 rounded-lg transition-all"
                onClick={handleCancelChanges}
              >
                Annulla
              </Button>
              {UI_Matches.length > 0 && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-rose-500 hover:text-white hover:bg-rose-500 bg-rose-500/10 border border-rose-500/30 transition-all rounded-lg"
                  onClick={() => setIsDeleteAllOpen(true)}
                  title="Elimina tutto (Definitivo)"
                  aria-label="Elimina tutto (Definitivo)"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              )}
              <Button
                variant="outline"
                size="icon"
                className="h-7 w-7 bg-primary dark:bg-brand-green border-none text-white dark:text-black rounded-lg shadow-sm hover:opacity-90 transition-all"
                onClick={handleSaveChanges}
                title="Salva Modifiche"
                aria-label="Salva Modifiche"
              >
                <Save className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </div>

        {filteredMatches.length > 0 ? (
          <Card className="bg-card dark:bg-black/60 border border-border dark:border-white/10 rounded-2xl overflow-hidden divide-y divide-border/70 dark:divide-white/[0.06] shadow-sm">
            {filteredMatches.map((m) => {
              const hasResult = m.status === 'completed' || !!m.result;
              const outcome = hasResult ? (getMatchOutcome(m) ?? 'N') : null;
              const isScheduled = !hasResult && m.status !== 'canceled';
              const barClass = outcome
                ? OUTCOME_STYLES[outcome].bar
                : m.status === 'canceled'
                  ? 'bg-rose-500/70'
                  : 'bg-primary dark:bg-brand-green';

              return (
                <div
                  key={m.id}
                  onClick={() => router.push(`/calendario/${m.id}`)}
                  className="relative flex items-center justify-between gap-2.5 px-3 py-2.5 cursor-pointer hover:bg-muted/50 dark:hover:bg-white/[0.04] transition-colors group"
                >
                  <span className={cn("absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full", barClass)} />

                  <div className="flex items-center gap-2.5 min-w-0 flex-1 pl-1">
                    <div className="w-11 text-center shrink-0">
                      <p
                        className={cn(
                          "text-[10px] font-black uppercase tabular-nums leading-none",
                          isScheduled
                            ? "text-primary dark:text-brand-green"
                            : "text-foreground dark:text-white"
                        )}
                      >
                        {format(parseISO(m.date), "dd MMM", { locale: it })}
                      </p>
                      <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground mt-1 leading-none">
                        {roundLabelMap.get(m.id) ?? ''}
                      </p>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-black uppercase tracking-tight text-foreground dark:text-white group-hover:text-primary dark:group-hover:text-brand-green transition-colors truncate">
                        {m.opponent}
                      </p>
                      <p className="text-[10px] font-semibold uppercase text-muted-foreground/80 mt-0.5 truncate">
                        {m.type} · {m.isHome ? "Casa" : "Trasferta"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {hasResult && outcome ? (
                      (() => {
                        const s = scoreBoxStyle({
                          isHome: m.isHome,
                          home: Number(m.result?.home ?? 0),
                          away: Number(m.result?.away ?? 0),
                        });
                        return (
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-md text-[11px] font-black tabular-nums whitespace-nowrap",
                              OUTCOME_STYLES[outcome].pill
                            )}
                          >
                            {s.pair[0]} - {s.pair[1]}
                          </span>
                        );
                      })()
                    ) : m.status === 'canceled' ? (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase border border-rose-500/40 bg-rose-500/10 text-rose-500 whitespace-nowrap">
                        Annullata
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-primary/10 dark:bg-theme-fill border border-primary/25 dark:border-theme-dim text-primary dark:text-theme whitespace-nowrap">
                        Prog.
                      </span>
                    )}

                    {isEditMode ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-rose-500 hover:text-white hover:bg-rose-500 bg-rose-500/10 rounded-lg shrink-0 transition-colors"
                        aria-label={`Rimuovi ${m.opponent}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setPendingDeletions(prev => [...prev, m.id]);
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50 group-hover:translate-x-0.5 transition-transform shrink-0" />
                    )}
                  </div>
                </div>
              );
            })}
          </Card>
        ) : loading && sortedMatches.length === 0 ? (
          <Card className="bg-card dark:bg-black/60 border border-border dark:border-white/10 rounded-2xl overflow-hidden divide-y divide-border/70 dark:divide-white/[0.06]">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="px-3 py-3">
                <Skeleton className="h-8 w-full rounded-lg bg-muted/60 dark:bg-white/5" />
              </div>
            ))}
          </Card>
        ) : sortedMatches.length === 0 ? (
          <div className="py-12 text-center bg-card dark:bg-black/20 border border-dashed border-border dark:border-white/10 rounded-3xl">
            <PiTrafficCone className="h-12 w-12 text-muted-foreground/20 mx-auto mb-4" />
            <p className="text-sm font-black uppercase tracking-widest text-muted-foreground/40 mb-4">Mister inizia a popolare il calendario!</p>
            <Button
              variant="outline"
              className="rounded-full font-bold uppercase tracking-wider text-xs px-6 border-border dark:border-white/10 hover:bg-muted dark:hover:bg-white/5"
              onClick={() => setIsMatchFormOpen(true)}
            >
              Aggiungi +
            </Button>
          </div>
        ) : (
          <div className="py-12 text-center bg-card dark:bg-black/20 border border-dashed border-border dark:border-white/10 rounded-3xl">
            <PiTrafficCone className="h-12 w-12 text-muted-foreground/20 mx-auto mb-4" />
            <p className="text-sm font-black uppercase tracking-widest text-muted-foreground/40 mb-4">Nessun evento in questa categoria</p>
          </div>
        )}
      </section>

      <MatchFormDialog
        open={isMatchFormOpen}
        onOpenChange={setIsMatchFormOpen}
        onSave={handleCreateMatch}
      />

      {isImportOpen && (
        <ImportTuttocampoDialog
          open={isImportOpen}
          onOpenChange={setIsImportOpen}
        />
      )}

      {isScraperImportOpen && (
        <ImportCalendarioScraperDialog
          open={isScraperImportOpen}
          onOpenChange={setIsScraperImportOpen}
        />
      )}

      <AlertDialog open={isDeleteAllOpen} onOpenChange={setIsDeleteAllOpen}>
        <AlertDialogContent className="max-w-[90vw] rounded-3xl border border-border dark:border-brand-green/20 shadow-2xl p-8 bg-card dark:bg-black">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-black uppercase tracking-tight text-red-600">Svuota Calendario</AlertDialogTitle>
            <AlertDialogDescription className="text-sm font-bold text-muted-foreground uppercase tracking-wider">
              Sei sicuro di voler eliminare TUTTE le {matches.length} partite? Questa azione è irreversibile.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row gap-3 mt-8">
            <AlertDialogCancel className="flex-1 mt-0 rounded-2xl font-black text-foreground uppercase text-xs h-12 bg-muted hover:bg-muted/80 dark:bg-card border-none">Annulla</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteAllMatches} className="flex-1 bg-black border-2 border-red-600 text-red-600 hover:bg-red-600 hover:text-white rounded-2xl font-black uppercase text-xs h-12 shadow-lg shadow-red-600/20 transition-all">
              Elimina Tutto
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
