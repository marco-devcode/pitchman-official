"use client";

import { useState, useEffect, useMemo } from "react";
import dynamic from "next/dynamic";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Plus, PlusCircle, Trash2, Loader2, Eraser, ClipboardCheck, Target, Users, Filter, CalendarRange, Archive, Clock, UserX } from "lucide-react";
import { PiTrafficCone } from "react-icons/pi";
import { useTrainingStore } from "@/store/useTrainingStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useSeasonsStore } from "@/store/useSeasonsStore";
import { usePlayersStore } from "@/store/usePlayersStore";
import { useAuthStore } from "@/store/useAuthStore";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { format, startOfWeek, addWeeks, subWeeks, isSameWeek, parseISO, addDays } from "date-fns";
import { it } from "date-fns/locale";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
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
const TrainingStatsDialog = dynamic(() => import("@/components/allenamento/training-stats-dialog").then((mod) => mod.TrainingStatsDialog), { ssr: false });
const TrainingListDialog = dynamic(() => import("@/components/allenamento/training-list-dialog").then((mod) => mod.TrainingListDialog), { ssr: false });
import { ErrorState } from "@/components/ui/error-state";
import { parseError, missingSeasonError } from "@/lib/error-utils";

const WEEK_DAYS = [
  { label: 'L', value: 1 },
  { label: 'M', value: 2 },
  { label: 'M', value: 3 },
  { label: 'G', value: 4 },
  { label: 'V', value: 5 },
  { label: 'S', value: 6 },
  { label: 'D', value: 0 },
] as const;

export default function AllenamentoPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const sessions = useTrainingStore((s) => s.sessions);
  const loading = useTrainingStore((s) => s.loading);
  const trainingError = useTrainingStore((s) => s.error);
  const fetchAll = useTrainingStore((s) => s.fetchAll);
  const generateSessions = useTrainingStore((s) => s.generateSessions);
  const deleteSession = useTrainingStore((s) => s.deleteSession);
  const deleteSessions = useTrainingStore((s) => s.deleteSessions);
  const clearAllSessions = useTrainingStore((s) => s.clearAllSessions);
  const sessionsPerWeek = useSettingsStore((s) => s.sessionsPerWeek);
  const trainingDays = useSettingsStore((s) => s.trainingDays);
  const fetchSettings = useSettingsStore((s) => s.fetchSettings);
  const activeSeason = useSeasonsStore((s) => s.activeSeason);
  const seasonsError = useSeasonsStore((s) => s.error);
  const players = usePlayersStore((s) => s.players);
  const fetchPlayers = usePlayersStore((s) => s.fetchAll);

  const [currentWeekStart, setCurrentWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [isGeneratorOpen, setIsGeneratorOpen] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [genStart, setGenStart] = useState(format(new Date(), "yyyy-MM-dd"));
  const [genEnd, setGenEnd] = useState(format(addWeeks(new Date(), 4), "yyyy-MM-dd"));
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [focusFilter, setFocusFilter] = useState<string | null>(null);

  // States for deletions
  const [isDeleteMode, setIsDeleteMode] = useState(false);
  const [sessionToDelete, setSessionToDelete] = useState<string | null>(null);
  const [isClearAllOpen, setIsClearAllOpen] = useState(false);
  const [isClearWeekOpen, setIsClearWeekOpen] = useState(false);

  useEffect(() => {
    if (activeSeason) {
      fetchAll();
      fetchPlayers();
    }
  }, [fetchAll, activeSeason, fetchPlayers]);

  useEffect(() => {
    if (user) {
      fetchSettings(user.id);
    }
  }, [user, fetchSettings]);

  const weekSessions = useMemo(() => {
    return sessions.filter(s => {
      try {
        const sessionDate = s.date.includes('T') ? parseISO(s.date) : new Date(s.date);
        const isInWeek = isSameWeek(sessionDate, currentWeekStart, { weekStartsOn: 1 });

        if (!isInWeek) return false;
        if (focusFilter && s.focus !== focusFilter) return false;

        return true;
      } catch (e) {
        return false;
      }
    });
  }, [sessions, currentWeekStart, focusFilter]);

  const uniqueFocuses = useMemo(() => {
    const focuses = new Set<string>();
    sessions.forEach(s => {
      if (s.focus && s.focus.trim() !== "") {
        focuses.add(s.focus);
      }
    });
    return Array.from(focuses).sort();
  }, [sessions]);

  const handleGenerate = async () => {
    setIsGeneratorOpen(false);
    setTimeout(() => {
      const [sy, sm, sd] = genStart.split('-').map(Number);
      const [ey, em, ed] = genEnd.split('-').map(Number);
      generateSessions(new Date(sy, sm - 1, sd), new Date(ey, em - 1, ed), sessionsPerWeek);
    }, 150);
  };

  const handleDeleteSingle = async () => {
    if (sessionToDelete) {
      const id = sessionToDelete;
      setSessionToDelete(null);
      setTimeout(() => deleteSession(id), 150);
    }
  };

  const handleDeleteWeek = async () => {
    const ids = weekSessions.map(s => s.id);
    setIsClearWeekOpen(false);
    setIsDeleteMode(false);
    setTimeout(() => deleteSessions(ids), 150);
  };

  const handleDeleteAll = async () => {
    setIsClearAllOpen(false);
    setIsDeleteMode(false);
    setTimeout(() => clearAllSessions(), 300);
  };

  const nextWeek = () => setCurrentWeekStart(addWeeks(currentWeekStart, 1));
  const prevWeek = () => setCurrentWeekStart(subWeeks(currentWeekStart, 1));

  const hasPageError = seasonsError || trainingError;

  if (!loading && !activeSeason && !seasonsError) {
    return (
      <div className="pb-24 pt-4 w-full">
        <PageHeader title="Allenamento" />
        <ErrorState error={missingSeasonError()} />
      </div>
    );
  }

  return (
    <div className="w-full space-y-6 pb-20">
      {!hasPageError && (
        <div className="w-full px-1">
          <div className="flex flex-col gap-2 w-full">
            {/* Riga 1 - Azioni principali con gerarchia visiva */}
            <div className="grid grid-cols-4 gap-2 w-full">
              <Button
                variant="ghost"
                className="w-full rounded-xl px-0 h-10 bg-card dark:bg-white/[0.04] border border-border dark:border-white/10 hover:bg-muted dark:hover:bg-white/[0.08] flex flex-col sm:flex-row items-center justify-center gap-1 group transition-all active:scale-95"
                onClick={() => setIsStatsOpen(true)}
              >
                <ClipboardCheck className="h-4 w-4 text-primary dark:text-brand-green group-hover:scale-110 transition-transform" />
                <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-tighter text-muted-foreground group-hover:text-foreground transition-colors">Report</span>
              </Button>

              <Button
                className="w-full rounded-xl px-0 h-10 bg-primary dark:bg-brand-green border border-transparent text-white dark:text-black hover:opacity-90 flex flex-col sm:flex-row items-center justify-center gap-1 group transition-all active:scale-95 shadow-sm dark:shadow-theme"
                onClick={() => setIsGeneratorOpen(true)}
              >
                <PlusCircle className="h-4 w-4 group-hover:scale-110 transition-transform" />
                <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-tighter">Genera</span>
              </Button>

              <Button
                variant="ghost"
                className="w-full rounded-xl px-0 h-10 bg-card dark:bg-white/[0.04] border border-border dark:border-white/10 hover:bg-muted dark:hover:bg-white/[0.08] flex flex-col sm:flex-row items-center justify-center gap-1 group transition-all active:scale-95"
                onClick={() => setIsArchiveOpen(true)}
              >
                <Archive className="h-4 w-4 text-primary dark:text-brand-green group-hover:scale-110 transition-transform" />
                <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-tighter text-muted-foreground group-hover:text-foreground transition-colors">Archivio</span>
              </Button>

              <Button
                variant="ghost"
                aria-pressed={isDeleteMode}
                className={cn(
                  "w-full rounded-xl px-0 h-10 border flex flex-col sm:flex-row items-center justify-center gap-1 group transition-all active:scale-95",
                  isDeleteMode
                    ? "bg-rose-500/15 border-rose-500/50 text-rose-500"
                    : "bg-card dark:bg-white/[0.02] border-border dark:border-white/10 text-muted-foreground hover:text-rose-500 hover:border-rose-500/40 hover:bg-rose-500/5"
                )}
                onClick={() => setIsDeleteMode((prev) => !prev)}
              >
                <Trash2 className="h-4 w-4 group-hover:scale-110 transition-transform" />
                <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-tighter">
                  {isDeleteMode ? "Fine" : "Elimina"}
                </span>
              </Button>
            </div>

            {/* Riga 2 - Navigazione rapida Esercizi + Test */}
            <div className="grid grid-cols-2 gap-2 w-full">
              <Button
                variant="ghost"
                className="w-full rounded-xl px-3 h-10 bg-card dark:bg-black/50 border border-border dark:border-white/10 hover:border-primary/40 dark:hover:border-brand-green/40 hover:bg-muted/50 dark:hover:bg-white/[0.04] flex items-center justify-between gap-2 group transition-all active:scale-95"
                onClick={() => router.push('/allenamento/libreria')}
              >
                <span className="flex items-center gap-2">
                  <span className="h-6 w-6 rounded-lg bg-primary/10 dark:bg-brand-green/10 flex items-center justify-center">
                    <PiTrafficCone className="h-3.5 w-3.5 text-primary dark:text-brand-green" />
                  </span>
                  <span className="text-[10px] font-black uppercase tracking-wider text-foreground dark:text-white">Esercizi</span>
                </span>
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50 group-hover:translate-x-0.5 transition-transform" />
              </Button>

              <Button
                variant="ghost"
                className="w-full rounded-xl px-3 h-10 bg-card dark:bg-black/50 border border-border dark:border-white/10 hover:border-primary/40 dark:hover:border-brand-green/40 hover:bg-muted/50 dark:hover:bg-white/[0.04] flex items-center justify-between gap-2 group transition-all active:scale-95"
                onClick={() => router.push('/allenamento/test')}
              >
                <span className="flex items-center gap-2">
                  <span className="h-6 w-6 rounded-lg bg-primary/10 dark:bg-brand-green/10 flex items-center justify-center">
                    <Target className="h-3.5 w-3.5 text-primary dark:text-brand-green" />
                  </span>
                  <span className="text-[10px] font-black uppercase tracking-wider text-foreground dark:text-white">Test</span>
                </span>
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50 group-hover:translate-x-0.5 transition-transform" />
              </Button>
            </div>

            {isDeleteMode && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-rose-500/5 border border-rose-500/25">
                <span className="text-[10px] font-black uppercase tracking-widest text-rose-500 px-1">
                  Modalità elimina
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={weekSessions.length === 0}
                    onClick={() => setIsClearWeekOpen(true)}
                    className="h-7 px-2.5 text-[9px] font-black uppercase rounded-lg border-border dark:border-white/10 text-foreground dark:text-white"
                  >
                    <Eraser className="h-3 w-3 mr-1 text-primary dark:text-brand-green" />
                    Elimina Settimana
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={sessions.length === 0}
                    onClick={() => setIsClearAllOpen(true)}
                    className="h-7 px-2.5 text-[9px] font-black uppercase rounded-lg border-rose-500/40 text-rose-500 hover:bg-rose-500 hover:text-white"
                  >
                    <Trash2 className="h-3 w-3 mr-1" />
                    Elimina Tutto
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsDeleteMode(false)}
                    className="h-7 px-2 text-[9px] font-black uppercase rounded-lg text-muted-foreground"
                  >
                    Annulla
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {hasPageError ? (
        <div className="w-full px-1">
          <ErrorState 
            error={parseError(seasonsError || trainingError)} 
            onRetry={() => {
              useSeasonsStore.getState().fetchAll();
              fetchAll();
            }}
            fullScreen
          />
        </div>
      ) : (
        <div className="w-full px-1 space-y-6">
          <div className="flex items-center justify-between border-b border-white/5 pb-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={prevWeek}
              className="h-10 w-10 text-foreground/50 dark:text-white/50 hover:bg-primary/10 dark:hover:bg-brand-green/10 hover:text-primary dark:hover:text-brand-green rounded-xl transition-all"
            >
              <ChevronLeft className="h-6 w-6" />
            </Button>

            <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
              <PopoverTrigger asChild>
                <Button variant="ghost" className="flex flex-col items-center h-auto hover:bg-transparent px-2 transition-opacity active:opacity-70">
                  <div className="flex items-center gap-1.5 translate-y-0.5">
                    <CalendarRange className="h-3 w-3 text-primary/40 dark:text-brand-green/40" />
                    <span className="text-[10px] font-black uppercase text-muted-foreground dark:text-muted-foreground/50 tracking-widest leading-tight">Settimana del</span>
                  </div>
                  <span className="text-sm font-black uppercase text-foreground tracking-tight mt-0.5">
                    {format(currentWeekStart, "dd MMM yyyy", { locale: it })}
                    <span className="text-muted-foreground mx-1.5 opacity-50">-</span>
                    {format(addDays(currentWeekStart, 6), "dd MMM yyyy", { locale: it })}
                  </span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 rounded-2xl bg-card dark:bg-background border-border dark:border-white/10 text-foreground" align="center">
                <Calendar
                  mode="single"
                  selected={currentWeekStart}
                  onSelect={(date) => {
                    if (date) {
                      setCurrentWeekStart(startOfWeek(date, { weekStartsOn: 1 }));
                      setIsCalendarOpen(false);
                    }
                  }}
                  initialFocus
                  locale={it}
                  className="p-3 bg-card dark:bg-background rounded-2xl"
                  classNames={{
                    weekday: "text-muted-foreground dark:text-muted-foreground/30 rounded-md w-9 font-black text-[0.6rem] uppercase tracking-tighter text-center",
                    caption_label: "text-sm font-black uppercase tracking-[0.2em] text-foreground dark:text-white",
                    day: "h-10 w-10 p-0 m-0 flex items-center justify-center relative",
                    day_button: "text-foreground/80 dark:text-white/60 hover:bg-muted dark:hover:bg-black hover:text-foreground dark:hover:text-white hover:border hover:border-primary/30 dark:hover:border-brand-green/30 hover:shadow-sm dark:hover:shadow-theme-bright rounded-xl h-10 w-10 flex items-center justify-center p-0 font-black transition-all cursor-pointer relative z-10",
                    selected: "!bg-transparent border-2 border-primary dark:border-brand-green text-primary dark:text-brand-green shadow-sm dark:shadow-theme-strong hover:!bg-muted dark:hover:!bg-black hover:!text-foreground dark:hover:!text-white rounded-xl",
                    today: "bg-muted/50 dark:bg-white/5 text-foreground/50 dark:text-white/40 rounded-xl",
                    button_previous: "hover:bg-primary/10 dark:hover:bg-brand-green/10 hover:text-primary dark:hover:text-brand-green rounded-lg transition-colors p-1 text-foreground/50 dark:text-white/50",
                    button_next: "hover:bg-primary/10 dark:hover:bg-brand-green/10 hover:text-primary dark:hover:text-brand-green rounded-lg transition-colors p-1 text-foreground/50 dark:text-white/50",
                  }}
                />
              </PopoverContent>
            </Popover>

            <Button
              variant="ghost"
              size="icon"
              onClick={nextWeek}
              className="h-10 w-10 text-foreground/50 dark:text-white/50 hover:bg-primary/10 dark:hover:bg-brand-green/10 hover:text-primary dark:hover:text-brand-green rounded-xl transition-all"
            >
              <ChevronRight className="h-6 w-6" />
            </Button>
          </div>

          {/* Strip visiva (non interattiva) dei giorni di allenamento configurati nelle impostazioni */}
          <div
            aria-label="Giorni di allenamento configurati"
            className="grid grid-cols-7 gap-1.5 pointer-events-none select-none"
          >
            {WEEK_DAYS.map((day) => {
              const isTrainingDay = trainingDays?.includes(day.value);
              return (
                <div
                  key={day.value}
                  className={cn(
                    "h-7 rounded-lg flex items-center justify-center gap-1 text-[10px] font-black uppercase border",
                    isTrainingDay
                      ? "bg-primary/15 dark:bg-brand-green/15 border-primary/40 dark:border-brand-green/50 text-primary dark:text-brand-green"
                      : "bg-muted/30 dark:bg-white/[0.03] border-transparent text-muted-foreground/40"
                  )}
                >
                  <span>{day.label}</span>
                  {isTrainingDay && (
                    <span className="h-1 w-1 rounded-full bg-primary dark:bg-brand-green" />
                  )}
                </div>
              );
            })}
          </div>

          <div className="w-full space-y-4">
            {weekSessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-4 text-center space-y-4 bg-muted/20 dark:bg-white/5 rounded-3xl border border-dashed border-border/50 dark:border-brand-green/10">
                <div className="h-16 w-16 rounded-2xl bg-primary/10 dark:bg-brand-green/10 flex items-center justify-center">
                  <CalendarRange className="h-8 w-8 text-primary dark:text-brand-green opacity-50" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-black uppercase tracking-wider text-foreground">Nessun allenamento</h3>
                  <p className="text-[11px] text-muted-foreground uppercase font-medium">Non ci sono sessioni programmate per questa settimana.</p>
                </div>
                <Button 
                  onClick={() => setIsGeneratorOpen(true)}
                  className="rounded-xl h-9 bg-primary dark:bg-brand-green text-primary-foreground dark:text-black font-black uppercase text-[10px] tracking-widest px-6 hover:opacity-90 transition-all active:scale-95"
                >
                  Genera ora
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {weekSessions.map((session) => (
                  <Card 
                    key={session.id} 
                    className="group overflow-hidden border-border/50 dark:border-white/10 bg-card dark:bg-black/40 hover:border-primary/30 dark:hover:border-brand-green/30 transition-all cursor-pointer active:scale-[0.98] rounded-3xl"
                    onClick={() => router.push(`/allenamento/${session.id}`)}
                  >
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div className="space-y-0.5">
                          <div className="text-[10px] font-black uppercase text-primary dark:text-brand-green tracking-widest">
                            {format(session.date.includes('T') ? parseISO(session.date) : new Date(session.date), "EEEE d MMMM", { locale: it })}
                          </div>
                          <h3 className="text-lg font-black uppercase tracking-tight text-foreground dark:text-white leading-tight">
                            {session.focus || "Sessione di Allenamento"}
                          </h3>
                        </div>
                        {isDeleteMode && (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Elimina sessione"
                            className="h-8 w-8 rounded-xl text-rose-500 bg-rose-500/10 hover:text-white hover:bg-rose-500 transition-all shrink-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSessionToDelete(session.id);
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>

                      <div className="space-y-2 mt-3 pt-3 border-t border-border/50 dark:border-white/5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase text-foreground tracking-widest">
                            {(() => {
                              const att = (session.attendances as Array<{ status: string }> | undefined) || [];
                              const present = att.filter(a => a.status === 'presente' || a.status === 'ritardo').length;
                              return `${present} / ${players.length} ATLETI`;
                            })()}
                          </span>
                          <span className="text-[10px] font-black uppercase text-primary dark:text-brand-green tracking-widest">
                            {session.exercises?.length || 0} ESERCIZI
                          </span>
                        </div>
                        <div className="h-2 w-full bg-muted dark:bg-zinc-900 rounded-full overflow-hidden border border-border/30 dark:border-brand-green/10 relative">
                          {(() => {
                            const att = (session.attendances as Array<{ status: string }> | undefined) || [];
                            const present = att.filter(a => a.status === 'presente' || a.status === 'ritardo').length;
                            const late = att.filter(a => a.status === 'ritardo').length;
                            const total = players.length;
                            const presentPct = total > 0 ? (present / total) * 100 : 0;
                            const latePct = total > 0 ? (late / total) * 100 : 0;
                            return (
                              <>
                                <div
                                  className="h-full transition-all duration-500 rounded-full shadow-theme-strong bg-primary dark:bg-brand-green"
                                  style={{ width: `${presentPct}%` }}
                                />
                                {late > 0 && (
                                  <div
                                    className="absolute top-0 right-0 h-full bg-yellow-500 rounded-r-full"
                                    style={{ width: `${latePct}%` }}
                                    title={`${late} ritardo${late > 1 ? 'i' : ''}`}
                                  />
                                )}
                              </>
                            );
                          })()}
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[9px] font-bold uppercase text-green-600 dark:text-green-400 flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {(() => {
                              const att = (session.attendances as Array<{ status: string }> | undefined) || [];
                              return att.filter(a => a.status === 'presente').length;
                            })()} Presenti
                          </span>
                          {(() => {
                            const att = (session.attendances as Array<{ status: string }> | undefined) || [];
                            const late = att.filter(a => a.status === 'ritardo').length;
                            if (late === 0) return null;
                            return (
                              <span className="text-[9px] font-bold uppercase text-yellow-600 dark:text-yellow-400 flex items-center gap-1">
                                <Clock className="h-3 w-3" /> {late} Ritardo{late > 1 ? 'i' : ''}
                              </span>
                            );
                          })()}
                          <span className="text-[9px] font-bold uppercase text-red-600 dark:text-red-400 flex items-center gap-1">
                            <UserX className="h-3 w-3" />
                            {(() => {
                              const att = (session.attendances as Array<{ status: string }> | undefined) || [];
                              const present = att.filter(a => a.status === 'presente' || a.status === 'ritardo').length;
                              return Math.max(0, players.length - present);
                            })()} Assenti
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Dialogs */}
      <TrainingStatsDialog 
        open={isStatsOpen} 
        onOpenChange={setIsStatsOpen} 
        currentWeekStart={currentWeekStart}
      />

      <TrainingListDialog
        open={isArchiveOpen}
        onOpenChange={setIsArchiveOpen}
        sessions={sessions}
      />

      <Dialog open={isGeneratorOpen} onOpenChange={setIsGeneratorOpen}>
        <DialogContent className="sm:max-w-[425px] rounded-3xl bg-card dark:bg-black border-border dark:border-brand-green/30 backdrop-blur-xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase tracking-tighter text-foreground dark:text-white">Genera Programmazione</DialogTitle>
            <DialogDescription className="text-[11px] font-medium uppercase tracking-tight text-muted-foreground">
              Crea automaticamente le sessioni di allenamento per un periodo specifico.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 py-4">
            <div className="grid gap-2">
              <Label htmlFor="start" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Data Inizio</Label>
              <Input
                id="start"
                type="date"
                value={genStart}
                onChange={(e) => setGenStart(e.target.value)}
                className="rounded-2xl bg-muted/50 dark:bg-white/5 border-border/50 dark:border-white/10 h-11 font-bold focus:ring-primary dark:focus:ring-brand-green"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="end" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Data Fine</Label>
              <Input
                id="end"
                type="date"
                value={genEnd}
                onChange={(e) => setGenEnd(e.target.value)}
                className="rounded-2xl bg-muted/50 dark:bg-white/5 border-border/50 dark:border-white/10 h-11 font-bold focus:ring-primary dark:focus:ring-brand-green"
              />
            </div>
          </div>
          <DialogFooter>
            <Button 
              onClick={handleGenerate}
              className="w-full rounded-2xl h-12 bg-primary dark:bg-brand-green text-primary-foreground dark:text-black font-black uppercase tracking-widest hover:opacity-90 transition-all active:scale-95"
            >
              Genera Sessioni
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!sessionToDelete} onOpenChange={(open) => !open && setSessionToDelete(null)}>
        <AlertDialogContent className="rounded-3xl bg-card dark:bg-black border-border dark:border-brand-green/30">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-black uppercase tracking-tighter">Sei sicuro?</AlertDialogTitle>
            <AlertDialogDescription className="text-[11px] font-medium uppercase tracking-tight text-muted-foreground">
              Questa azione non può essere annullata. La sessione verrà eliminata definitivamente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="rounded-2xl font-black uppercase text-[10px] tracking-widest border-border/50">Annulla</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteSingle}
              className="rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-black uppercase text-[10px] tracking-widest"
            >
              Elimina
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={isClearWeekOpen} onOpenChange={setIsClearWeekOpen}>
        <AlertDialogContent className="rounded-3xl bg-card dark:bg-black border-border dark:border-brand-green/30">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-black uppercase tracking-tighter">Elimina Settimana?</AlertDialogTitle>
            <AlertDialogDescription className="text-[11px] font-medium uppercase tracking-tight text-muted-foreground">
              Stai per eliminare tutte le sessioni di questa settimana. Confermi?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="rounded-2xl font-black uppercase text-[10px] tracking-widest border-border/50">Annulla</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteWeek}
              className="rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-black uppercase text-[10px] tracking-widest"
            >
              Elimina Tutto
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={isClearAllOpen} onOpenChange={setIsClearAllOpen}>
        <AlertDialogContent className="rounded-3xl bg-card dark:bg-black border-border dark:border-brand-green/30">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-black uppercase tracking-tighter text-rose-500">Elimina Tutto?</AlertDialogTitle>
            <AlertDialogDescription className="text-[11px] font-medium uppercase tracking-tight text-muted-foreground">
              Questa azione eliminerà TUTTE le sessioni di allenamento del database. Sei assolutamente sicuro?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="rounded-2xl font-black uppercase text-[10px] tracking-widest border-border/50">Annulla</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteAll}
              className="rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-black uppercase text-[10px] tracking-widest"
            >
              Sì, Elimina Tutto
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
