"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Play, Pause, Maximize2, Zap, X } from "lucide-react";
import {
  computeElapsedMs,
  formatMatchClock,
  useLiveTimerStore,
} from "@/store/useLiveTimerStore";
import { useMatchDetailStore } from "@/store/useMatchDetailStore";

export function FloatingMatchTimer() {
  const matchId = useLiveTimerStore((s) => s.matchId);
  const seasonId = useLiveTimerStore((s) => s.seasonId);
  const isRunning = useLiveTimerStore((s) => s.isRunning);
  const elapsedMs = useLiveTimerStore((s) => s.elapsedMs);
  const startedAt = useLiveTimerStore((s) => s.startedAt);
  const period = useLiveTimerStore((s) => s.period);
  const isTrackerOpen = useLiveTimerStore((s) => s.isTrackerOpen);
  const toggle = useLiveTimerStore((s) => s.toggle);
  const setIsTrackerOpen = useLiveTimerStore((s) => s.setIsTrackerOpen);
  const clearSession = useLiveTimerStore((s) => s.clearSession);

  const loadedMatchSeasonId = useMatchDetailStore((s) =>
    s.match && s.match.id === matchId ? s.match.seasonId : null
  );

  const [displayMs, setDisplayMs] = useState(0);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const sync = () => {
      setDisplayMs(computeElapsedMs({ isRunning, elapsedMs, startedAt }));
    };
    sync();
    if (!isRunning) return;
    const interval = setInterval(sync, 250);
    return () => clearInterval(interval);
  }, [isRunning, elapsedMs, startedAt]);

  if (!matchId || isTrackerOpen) return null;

  const targetSeason = seasonId || loadedMatchSeasonId;

  const handleReturnToMatch = () => {
    setIsTrackerOpen(true);
    const matchUrl = `/calendario/${matchId}${targetSeason ? `?s=${targetSeason}` : ""}`;
    if (!pathname.includes(matchId)) {
      router.push(matchUrl);
    }
  };

  return (
    <div className="fixed bottom-24 right-4 z-[100] animate-in slide-in-from-right-4 duration-300">
      <div className="bg-card/95 dark:bg-black/95 backdrop-blur-xl border border-primary/50 dark:border-brand-green/40 rounded-2xl px-3.5 py-2.5 shadow-xl flex items-center gap-3 text-foreground dark:text-white">
        <button
          type="button"
          onClick={handleReturnToMatch}
          className="flex items-center gap-2 text-left"
          title="Apri Live Match"
        >
          <Zap className="h-3.5 w-3.5 text-primary dark:text-brand-green shrink-0" />
          <div className="leading-none">
            <div className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">
              Live · {period}
            </div>
            <div className="text-xl font-black tabular-nums tracking-tight mt-0.5">
              {formatMatchClock(displayMs)}
            </div>
          </div>
        </button>

        <div className="h-8 w-px bg-border dark:bg-white/10" />

        <div className="flex items-center gap-1">
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 rounded-full hover:bg-primary/15 dark:hover:bg-brand-green/20 text-primary dark:text-brand-green"
            onClick={() => toggle(matchId, targetSeason)}
            aria-label={isRunning ? "Pausa" : "Avvia"}
          >
            {isRunning ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="h-4 w-4 fill-current translate-x-0.5" />
            )}
          </Button>

          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 rounded-full hover:bg-muted dark:hover:bg-white/10 text-foreground dark:text-white"
            onClick={handleReturnToMatch}
            aria-label="Espandi Live"
          >
            <Maximize2 className="h-4 w-4" />
          </Button>

          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 rounded-full hover:bg-[hsl(var(--loss)/0.15)] text-[hsl(var(--loss-deep))] dark:text-[hsl(var(--loss))]"
            onClick={clearSession}
            aria-label="Chiudi timer"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
