"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useMatchDetailStore } from "@/store/useMatchDetailStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import {
  computeElapsedMs,
  computeEventMinute,
  formatMatchClock,
  useLiveTimerStore,
  type MatchPeriod,
} from "@/store/useLiveTimerStore";
import {
  formatDisplayMinute,
  getEventIcon,
  getEventLabel,
} from "@/lib/match-events";
import type { MatchEventType } from "@/lib/types";
import { cn, displayPlayerName } from "@/lib/utils";
import {
  ArrowRightLeft,
  Lightbulb,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Target,
  Trash2,
  Zap,
} from "lucide-react";
import { GiSoccerBall } from "react-icons/gi";
import { IoSquare } from "react-icons/io5";
import { LiveMatchEventWorkflow } from "./live-match-event-workflow";

type WakeLockLike = { release: () => Promise<void> };

const PERIODS: MatchPeriod[] = ["1T", "2T", "1TS", "2TS"];

export function LiveMatchTracker({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { match, events, addEvent, deleteEvent, lineup, allPlayers } =
    useMatchDetailStore();
  const teamName = useSettingsStore((state) => state.teamName) || "PITCHMAN";

  const isRunning = useLiveTimerStore((s) => s.isRunning);
  const elapsedMs = useLiveTimerStore((s) => s.elapsedMs);
  const startedAt = useLiveTimerStore((s) => s.startedAt);
  const period = useLiveTimerStore((s) => s.period);
  const ensureMatch = useLiveTimerStore((s) => s.ensureMatch);
  const toggle = useLiveTimerStore((s) => s.toggle);
  const adjustSeconds = useLiveTimerStore((s) => s.adjustSeconds);
  const switchPeriod = useLiveTimerStore((s) => s.switchPeriod);
  const resetPeriod = useLiveTimerStore((s) => s.resetPeriod);
  const setIsTrackerOpen = useLiveTimerStore((s) => s.setIsTrackerOpen);

  const [displayMs, setDisplayMs] = useState(0);
  const [askDetails, setAskDetails] = useState(true);
  const [activeTeam, setActiveTeam] = useState<"home" | "away">("home");

  const [workflowOpen, setWorkflowOpen] = useState(false);
  const [activeEventType, setActiveEventType] = useState<MatchEventType>("goal");

  const wakeLockRef = useRef<WakeLockLike | null>(null);

  const releaseWakeLock = useCallback(() => {
    const lock = wakeLockRef.current;
    wakeLockRef.current = null;
    if (lock) lock.release().catch(() => {});
  }, []);

  const requestWakeLock = useCallback(async () => {
    try {
      const nav = navigator as unknown as {
        wakeLock?: { request: (type: "screen") => Promise<WakeLockLike> };
      };
      if (nav.wakeLock && !wakeLockRef.current) {
        wakeLockRef.current = await nav.wakeLock.request("screen");
      }
    } catch {
      // Wake lock unsupported or denied
    }
  }, []);

  useEffect(() => {
    setIsTrackerOpen(open);
    return () => setIsTrackerOpen(false);
  }, [open, setIsTrackerOpen]);

  // Sync timer to the currently opened match and default team tab to OUR team
  useEffect(() => {
    if (!open || !match) return;
    ensureMatch(match.id, match.seasonId);
    setActiveTeam(match.isHome ? "home" : "away");
  }, [open, match, ensureMatch]);

  // Keep screen awake only while live modal is open and clock is running
  useEffect(() => {
    if (open && isRunning) {
      requestWakeLock();
    } else {
      releaseWakeLock();
    }
    return () => releaseWakeLock();
  }, [open, isRunning, requestWakeLock, releaseWakeLock]);

  // Instant reactive clock update (fixes stale display after reset/adjust)
  useEffect(() => {
    const sync = () => {
      setDisplayMs(computeElapsedMs({ isRunning, elapsedMs, startedAt }));
    };
    sync();
    if (!open || !isRunning) return;
    const interval = setInterval(sync, 250);
    return () => clearInterval(interval);
  }, [open, isRunning, elapsedMs, startedAt]);

  const liveScore = useMemo(() => {
    let home = 0;
    let away = 0;
    for (const e of events) {
      if (e.type === "goal") {
        if (e.team === "home") home += 1;
        else away += 1;
      } else if (e.type === "own_goal") {
        if (e.team === "home") away += 1;
        else home += 1;
      }
    }
    return { home, away };
  }, [events]);

  const recentEvents = useMemo(() => {
    return [...events].slice(-3).reverse();
  }, [events]);

  const playerMap = useMemo(
    () => new Map(allPlayers.map((p) => [p.id, p])),
    [allPlayers]
  );

  if (!match) return null;

  const homeName = match.isHome ? teamName : match.opponent;
  const awayName = !match.isHome ? teamName : match.opponent;
  const ourTeamSide: "home" | "away" = match.isHome ? "home" : "away";

  const duration = match.duration || 90;
  const halfTime = Math.floor(duration / 2);
  const currentMinute = computeEventMinute(displayMs);
  const elapsedWholeMin = Math.floor(displayMs / 60000);
  const periodLimit = period === "1T" || period === "2T" ? halfTime : 15;
  const overtimeMin = elapsedWholeMin > periodLimit ? elapsedWholeMin - periodLimit : 0;
  const overallDisplayLabel = formatDisplayMinute(currentMinute, period, duration);

  const handleEventClick = async (type: MatchEventType) => {
    const isOurTeam = activeTeam === ourTeamSide;
    // Always open picker for our substitutions so player minutes stay accurate
    if (askDetails || (type === "substitution" && isOurTeam)) {
      setActiveEventType(type);
      setWorkflowOpen(true);
      return;
    }

    await addEvent({
      matchId: match.id,
      type,
      team: activeTeam,
      minute: currentMinute,
      period,
      playerName: isOurTeam ? "" : match.opponent,
    });
  };

  const handleWorkflowComplete = async (data: Record<string, unknown>) => {
    await addEvent({
      matchId: match.id,
      type: activeEventType,
      team: activeTeam,
      minute: currentMinute,
      period,
      ...data,
    });
  };

  const eventButtons: Array<{
    type: MatchEventType;
    label: string;
    icon: React.ReactNode;
    className: string;
  }> = [
    {
      type: "goal",
      label: "GOL",
      icon: <GiSoccerBall className="h-5 w-5 text-primary dark:text-brand-green shrink-0" />,
      className:
        "border-primary dark:border-brand-green bg-primary/10 dark:bg-brand-green/15 hover:bg-primary/15 dark:hover:bg-brand-green/20 text-foreground dark:text-white",
    },
    {
      type: "substitution",
      label: "CAMBIO",
      icon: <ArrowRightLeft className="h-4 w-4 text-primary dark:text-brand-green shrink-0" />,
      className:
        "border-border dark:border-white/15 bg-card dark:bg-white/[0.04] hover:border-primary dark:hover:border-brand-green text-foreground dark:text-white",
    },
    {
      type: "yellow_card",
      label: "GIALLO",
      icon: <IoSquare className="h-4 w-4 text-amber-500 shrink-0" />,
      className:
        "border-amber-500/50 bg-amber-500/10 hover:bg-amber-500/15 text-foreground dark:text-white",
    },
    {
      type: "red_card",
      label: "ROSSO",
      icon: <IoSquare className="h-4 w-4 text-rose-500 shrink-0" />,
      className:
        "border-rose-500/50 bg-rose-500/10 hover:bg-rose-500/15 text-foreground dark:text-white",
    },
    {
      type: "chance",
      label: "OCCASIONE",
      icon: <Lightbulb className="h-4 w-4 text-primary dark:text-brand-green shrink-0" />,
      className:
        "border-border dark:border-white/15 bg-card dark:bg-white/[0.04] hover:border-primary dark:hover:border-brand-green text-foreground dark:text-white",
    },
    {
      type: "woodwork",
      label: "PALO",
      icon: <Target className="h-4 w-4 text-primary dark:text-brand-green shrink-0" />,
      className:
        "border-border dark:border-white/15 bg-card dark:bg-white/[0.04] hover:border-primary dark:hover:border-brand-green text-foreground dark:text-white",
    },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[96vw] sm:max-w-md max-h-[92vh] overflow-y-auto bg-background dark:bg-black border border-border dark:border-brand-green/30 text-foreground dark:text-white p-4 sm:p-5 rounded-3xl shadow-2xl space-y-3.5">
        <DialogHeader className="space-y-2 pr-6">
          <DialogTitle className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5 text-primary dark:text-brand-green" />
            <span>Live Match</span>
          </DialogTitle>

          {/* Compact Live Scoreboard */}
          <div className="rounded-2xl border border-border/70 dark:border-white/10 bg-card dark:bg-white/[0.03] px-3 py-2 flex items-center justify-between gap-2">
            <span className="flex-1 text-[11px] font-black uppercase truncate text-left">
              {homeName}
            </span>
            <div className="px-2.5 py-0.5 rounded-lg bg-muted dark:bg-white/10 text-base font-black tabular-nums leading-none shrink-0">
              {liveScore.home} - {liveScore.away}
            </div>
            <span className="flex-1 text-[11px] font-black uppercase truncate text-right">
              {awayName}
            </span>
          </div>
        </DialogHeader>

        {/* Simplified Timer Card */}
        <section className="rounded-2xl border border-primary/40 dark:border-brand-green/50 bg-gradient-to-br from-primary/10 via-card to-card dark:from-brand-green/15 dark:via-black/90 dark:to-black p-3.5 space-y-3">
          {/* Period Pills */}
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-muted/60 dark:bg-black/60">
            {PERIODS.map((p) => {
              const active = period === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => switchPeriod(match.id, p, match.seasonId)}
                  className={cn(
                    "py-1.5 rounded-lg text-[10px] font-black uppercase border transition-all",
                    active
                      ? "border-primary dark:border-brand-green bg-primary/15 dark:bg-brand-green/20 text-foreground dark:text-white"
                      : "border-transparent text-muted-foreground hover:text-foreground dark:hover:text-white"
                  )}
                >
                  {p}
                </button>
              );
            })}
          </div>

          {/* Main Clock */}
          <div className="text-center space-y-1">
            <div className="text-5xl font-black tabular-nums tracking-tight leading-none text-foreground dark:text-white">
              {formatMatchClock(displayMs)}
            </div>
            <div className="flex items-center justify-center gap-2 text-[10px] font-bold uppercase text-muted-foreground tabular-nums">
              <span>Minuto gara: {overallDisplayLabel}</span>
              {overtimeMin > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 font-black">
                  +{overtimeMin}&apos; recupero
                </span>
              )}
            </div>
          </div>

          {/* Controls: -1' | Start/Pause | +1' | Reset */}
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => adjustSeconds(match.id, -60, match.seasonId)}
              className="h-10 px-2.5 rounded-xl border-border dark:border-white/15 font-black text-xs tabular-nums shrink-0"
              aria-label="Sottrai 1 minuto"
            >
              <Minus className="h-3 w-3 mr-0.5" />1&apos;
            </Button>

            <Button
              type="button"
              onClick={() => toggle(match.id, match.seasonId)}
              className="flex-1 h-11 rounded-xl bg-primary dark:bg-brand-green text-primary-foreground font-black uppercase text-xs tracking-wider flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
            >
              {isRunning ? (
                <>
                  <Pause className="h-4 w-4 fill-current" />
                  <span>Pausa</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  <span>Avvia</span>
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => adjustSeconds(match.id, 60, match.seasonId)}
              className="h-10 px-2.5 rounded-xl border-border dark:border-white/15 font-black text-xs tabular-nums shrink-0"
              aria-label="Aggiungi 1 minuto"
            >
              <Plus className="h-3 w-3 mr-0.5" />1&apos;
            </Button>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => resetPeriod(match.id, match.seasonId)}
              className="h-10 w-10 rounded-xl border-border dark:border-white/15 text-muted-foreground hover:text-foreground dark:hover:text-white shrink-0"
              aria-label="Azzera tempo"
              title="Azzera tempo"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </section>

        {/* Team Selector */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-muted/60 dark:bg-white/[0.04] border border-border/70 dark:border-white/10">
          {(["home", "away"] as const).map((side) => {
            const active = activeTeam === side;
            const name = side === "home" ? homeName : awayName;
            const score = side === "home" ? liveScore.home : liveScore.away;
            return (
              <button
                key={side}
                type="button"
                onClick={() => setActiveTeam(side)}
                className={cn(
                  "h-10 px-2.5 rounded-xl text-[11px] font-black uppercase tracking-wide flex items-center justify-center gap-1.5 border transition-all min-w-0",
                  active
                    ? "bg-card dark:bg-black border-primary dark:border-brand-green text-foreground dark:text-white shadow-sm"
                    : "border-transparent text-muted-foreground hover:text-foreground dark:hover:text-white"
                )}
              >
                <span className="truncate">{name}</span>
                <span className="tabular-nums opacity-70 shrink-0">({score})</span>
              </button>
            );
          })}
        </div>

        {/* Event Action Grid */}
        <div className="grid grid-cols-2 gap-2">
          {eventButtons.map((btn) => (
            <button
              key={btn.type}
              type="button"
              onClick={() => handleEventClick(btn.type)}
              className={cn(
                "h-14 rounded-2xl border-2 px-3 flex items-center justify-center gap-2 text-[11px] font-black uppercase tracking-wider active:scale-[0.97] transition-all",
                btn.className
              )}
            >
              {btn.icon}
              <span>{btn.label}</span>
            </button>
          ))}
        </div>

        {/* Ask Details Toggle */}
        <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-muted/40 dark:bg-white/[0.03] border border-border/70 dark:border-white/10">
          <div className="min-w-0">
            <div className="text-[10px] font-black uppercase tracking-wider text-foreground dark:text-white">
              Chiedi autore &amp; assist
            </div>
            <div className="text-[9px] font-semibold text-muted-foreground">
              Disattiva per segnare gli eventi con 1 solo tap
            </div>
          </div>
          <Switch
            checked={askDetails}
            onCheckedChange={setAskDetails}
            className="data-[state=checked]:bg-primary dark:data-[state=checked]:bg-brand-green scale-90 shrink-0"
          />
        </div>

        {/* Recent Live Events + 1-Tap Undo */}
        {recentEvents.length > 0 && (
          <section className="rounded-2xl border border-border/70 dark:border-white/10 overflow-hidden bg-card dark:bg-white/[0.02]">
            <div className="px-3.5 py-1.5 border-b border-border/60 dark:border-white/10 text-[9px] font-black uppercase tracking-wider text-muted-foreground">
              Ultime azioni
            </div>
            <div className="divide-y divide-border/60 dark:divide-white/10">
              {recentEvents.map((ev) => {
                const player = ev.playerId ? playerMap.get(ev.playerId) : undefined;
                const displayName = player
                  ? displayPlayerName(player)
                  : ev.playerName || (ev.team === "home" ? homeName : awayName);
                return (
                  <div
                    key={ev.id}
                    className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[10px] font-black tabular-nums text-muted-foreground w-9 shrink-0">
                        {formatDisplayMinute(ev.minute, ev.period, duration)}
                      </span>
                      <span className="shrink-0">{getEventIcon(ev, "h-3.5 w-3.5")}</span>
                      <div className="min-w-0 truncate">
                        <span className="text-[10px] font-black uppercase mr-1.5">
                          {getEventLabel(ev)}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {displayName}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteEvent(ev.id)}
                      className="h-7 px-2 rounded-lg border border-border dark:border-white/15 text-[9px] font-black uppercase text-[hsl(var(--loss-deep))] dark:text-[hsl(var(--loss))] hover:bg-[hsl(var(--loss)/0.1)] flex items-center gap-1 shrink-0"
                      aria-label="Annulla evento"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Annulla</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </DialogContent>

      <LiveMatchEventWorkflow
        open={workflowOpen}
        onOpenChange={setWorkflowOpen}
        eventType={activeEventType}
        team={activeTeam}
        isOurTeam={activeTeam === ourTeamSide}
        lineup={lineup}
        allPlayers={allPlayers}
        opponentName={match.opponent}
        onComplete={handleWorkflowComplete}
      />
    </Dialog>
  );
}
