'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Play,
  RotateCcw,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useSeasonsStore } from '@/store/useSeasonsStore';
import { useToast } from '@/hooks/use-toast';
import { testRepository } from '@/lib/repositories/test-repository';
import { baseUnit } from '@/lib/test-utils';
import type { PhysicalTest, Player } from '@/lib/types';
import {
  commitHeatResults,
  deferFirstInQueue,
  formatNetCompact,
  formatSecondsResult,
  formatStopwatchClock,
  getPlayerSortFirstName,
  getPlayerSortSurname,
  pickNextUntimedPlayerIds,
  playStopwatchCue,
  resolveFinalResults,
  selectActiveRunnersOrdered,
  selectFinishedRunnersRanked,
  selectStartedRunnersStable,
  sortPlayersAlphabetically,
  type StopwatchDestination,
  type StopwatchDuplicateRule,
  type StopwatchRecordedEntry,
  type StopwatchRunnerState,
  type StopwatchStartMode,
} from '@/lib/stopwatch-test';
import { cn } from '@/lib/utils';

interface TestStopwatchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  players: Player[];
  existingTests: PhysicalTest[];
  initialTargetTest?: PhysicalTest | null;
  onSaved?: (testId: string) => void;
}

type Step = 1 | 2 | 3;
type TimerStatus = 'idle' | 'countdown' | 'running' | 'stopped';

const DEFAULT_PRESETS = ['30m Sprint', '100m Campo', 'Salita Albero Storto'];
const INTERVAL_OPTIONS: Array<{ val: number; label: string }> = [
  { val: 5, label: '5s' },
  { val: 10, label: '10s' },
  { val: 15, label: '15s' },
  { val: 20, label: '20s' },
  { val: 30, label: '30s' },
  { val: 0, label: 'Manuale' },
];

type WakeLockLike = { release: () => Promise<void> };

export function TestStopwatchDialog({
  open,
  onOpenChange,
  players,
  existingTests,
  initialTargetTest = null,
  onSaved,
}: TestStopwatchDialogProps) {
  const user = useAuthStore((s) => s.user);
  const activeSeason = useSeasonsStore((s) => s.activeSeason);
  const { toast } = useToast();

  const sortedPlayers = useMemo(() => sortPlayersAlphabetically(players), [players]);
  const playerMap = useMemo(
    () => new Map(sortedPlayers.map((p) => [p.id, p])),
    [sortedPlayers]
  );

  const timedTests = useMemo(
    () =>
      existingTests
        .filter((t) => baseUnit(t.unit) === 'secondi')
        .sort((a, b) => b.date.localeCompare(a.date)),
    [existingTests]
  );

  const presetNames = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const t of timedTests) {
      const clean = t.name.trim();
      const key = clean.toLowerCase();
      if (clean && !seen.has(key)) {
        seen.add(key);
        out.push(clean);
      }
      if (out.length >= 4) break;
    }
    for (const d of DEFAULT_PRESETS) {
      const key = d.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(d);
      }
    }
    return out.slice(0, 5);
  }, [timedTests]);

  // Setup state
  const [step, setStep] = useState<Step>(1);
  const [destination, setDestination] = useState<StopwatchDestination>('new');
  const [targetTestId, setTargetTestId] = useState<string>('');
  const [testName, setTestName] = useState('30m Sprint');
  const [testType, setTestType] = useState<'velocita' | 'resistenza'>('velocita');
  const [startMode, setStartMode] = useState<StopwatchStartMode>('simultaneous');
  const [intervalSec, setIntervalSec] = useState<number>(10);
  const [useCountdown, setUseCountdown] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [heatNumber, setHeatNumber] = useState<number>(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Live engine state
  const [timerStatus, setTimerStatus] = useState<TimerStatus>('idle');
  const [countdownVal, setCountdownVal] = useState<number>(3);
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [runners, setRunners] = useState<Record<string, StopwatchRunnerState>>({});

  // Session accumulated results
  const [recorded, setRecorded] = useState<Record<string, StopwatchRecordedEntry>>({});
  const [dupRule, setDupRule] = useState<StopwatchDuplicateRule>('best');
  const [saving, setSaving] = useState<boolean>(false);

  // High-frequency refs (avoid 60fps React re-renders)
  const rafRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const wakeLockRef = useRef<WakeLockLike | null>(null);
  const timerStatusRef = useRef<TimerStatus>('idle');
  const sessionStartPerfRef = useRef<number>(0);
  const sessionElapsedMsRef = useRef<number>(0);
  const nextReleasePerfRef = useRef<number>(0);
  const queueIdsRef = useRef<string[]>([]);
  const runnersRef = useRef<Record<string, StopwatchRunnerState>>({});
  const startModeRef = useRef<StopwatchStartMode>('simultaneous');
  const intervalSecRef = useRef<number>(10);
  const soundEnabledRef = useRef<boolean>(true);
  const lastCueSecondRef = useRef<number>(-1);

  // DOM element refs for smooth direct updates
  const clockElRef = useRef<HTMLDivElement | null>(null);
  const netElsRef = useRef<Map<string, HTMLSpanElement>>(new Map());
  const nextRemElRef = useRef<HTMLSpanElement | null>(null);
  const nextBarElRef = useRef<HTMLDivElement | null>(null);
  const nextBannerElRef = useRef<HTMLDivElement | null>(null);

  timerStatusRef.current = timerStatus;
  queueIdsRef.current = queueIds;
  runnersRef.current = runners;
  startModeRef.current = startMode;
  intervalSecRef.current = intervalSec;
  soundEnabledRef.current = soundEnabled;

  const releaseWakeLock = useCallback(() => {
    const lock = wakeLockRef.current;
    wakeLockRef.current = null;
    if (lock) {
      lock.release().catch(() => {});
    }
  }, []);

  const requestWakeLock = useCallback(async () => {
    try {
      const nav = navigator as unknown as {
        wakeLock?: { request: (type: 'screen') => Promise<WakeLockLike> };
      };
      if (nav.wakeLock && !wakeLockRef.current) {
        wakeLockRef.current = await nav.wakeLock.request('screen');
      }
    } catch {
      // Wake lock not supported or rejected
    }
  }, []);

  const stopLoops = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (countdownTimerRef.current !== null) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    releaseWakeLock();
  }, [releaseWakeLock]);

  useEffect(() => {
    return () => {
      stopLoops();
    };
  }, [stopLoops]);

  // Reset cleanly whenever dialog opens
  useEffect(() => {
    if (!open) {
      stopLoops();
      return;
    }
    setStep(1);
    setHeatNumber(1);
    setRecorded({});
    setRunners({});
    runnersRef.current = {};
    setQueueIds([]);
    queueIdsRef.current = [];
    setTimerStatus('idle');
    timerStatusRef.current = 'idle';
    sessionElapsedMsRef.current = 0;
    nextReleasePerfRef.current = 0;
    lastCueSecondRef.current = -1;
    setDupRule('best');
    setSaving(false);

    if (initialTargetTest && baseUnit(initialTargetTest.unit) === 'secondi') {
      setDestination('existing');
      setTargetTestId(initialTargetTest.id);
      setTestName(initialTargetTest.name);
      setTestType(initialTargetTest.type === 'resistenza' ? 'resistenza' : 'velocita');
      setStartMode(initialTargetTest.type === 'resistenza' ? 'staggered' : 'simultaneous');
    } else {
      setDestination('new');
      setTargetTestId(timedTests[0]?.id ?? '');
      setTestName(timedTests[0]?.name ?? '30m Sprint');
      setTestType(timedTests[0]?.type === 'resistenza' ? 'resistenza' : 'velocita');
      setStartMode('simultaneous');
    }

    setSelectedIds(pickNextUntimedPlayerIds(sortedPlayers, {}, 4));
    // Only reset on dialog open or target test change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialTargetTest?.id]);

  const targetTest = useMemo(
    () => (destination === 'existing' ? timedTests.find((t) => t.id === targetTestId) ?? null : null),
    [destination, timedTests, targetTestId]
  );

  const launchNextInQueue = useCallback((nowPerf: number): string | null => {
    const currentQueue = queueIdsRef.current;
    if (currentQueue.length === 0) return null;
    const [nextId, ...rest] = currentQueue;
    queueIdsRef.current = rest;
    setQueueIds(rest);

    const nextRunners: Record<string, StopwatchRunnerState> = {
      ...runnersRef.current,
      [nextId]: { startedAtMs: nowPerf, finishedMs: null },
    };
    runnersRef.current = nextRunners;
    setRunners(nextRunners);

    if (intervalSecRef.current > 0 && rest.length > 0) {
      nextReleasePerfRef.current = nowPerf + intervalSecRef.current * 1000;
      lastCueSecondRef.current = -1;
    } else {
      nextReleasePerfRef.current = 0;
    }

    playStopwatchCue('go', soundEnabledRef.current);
    return nextId;
  }, []);

  const tickRef = useRef<() => void>(() => {});
  tickRef.current = () => {
    if (timerStatusRef.current !== 'running') return;
    const nowPerf = performance.now();
    sessionElapsedMsRef.current = nowPerf - sessionStartPerfRef.current;

    if (
      startModeRef.current === 'staggered' &&
      intervalSecRef.current > 0 &&
      queueIdsRef.current.length > 0 &&
      nextReleasePerfRef.current > 0
    ) {
      const remMs = nextReleasePerfRef.current - nowPerf;
      if (remMs <= 0) {
        launchNextInQueue(nextReleasePerfRef.current);
        rafRef.current = requestAnimationFrame(() => tickRef.current());
        return;
      }

      const remSecCeil = Math.ceil(remMs / 1000);
      if (remSecCeil <= 2 && remSecCeil > 0 && remSecCeil !== lastCueSecondRef.current) {
        lastCueSecondRef.current = remSecCeil;
        playStopwatchCue('tick', soundEnabledRef.current);
      }

      if (nextRemElRef.current) {
        nextRemElRef.current.textContent = `tra ${(remMs / 1000).toFixed(1)}s`;
      }
      if (nextBarElRef.current) {
        const pct = Math.min(100, Math.max(0, (remMs / (intervalSecRef.current * 1000)) * 100));
        nextBarElRef.current.style.width = `${pct}%`;
        nextBarElRef.current.style.backgroundColor = remMs <= 2000 ? '#f59e0b' : '';
      }
      if (nextBannerElRef.current) {
        nextBannerElRef.current.style.borderColor = remMs <= 2000 ? 'rgba(245, 158, 11, 0.8)' : '';
      }
    }

    if (clockElRef.current) {
      clockElRef.current.textContent = formatStopwatchClock(sessionElapsedMsRef.current);
    }

    const currentRunners = runnersRef.current;
    for (const [pid, state] of Object.entries(currentRunners)) {
      if (state.finishedMs === null) {
        const el = netElsRef.current.get(pid);
        if (el) {
          el.textContent = formatNetCompact(nowPerf - state.startedAtMs);
        }
      }
    }

    rafRef.current = requestAnimationFrame(() => tickRef.current());
  };

  const beginRunning = useCallback(() => {
    const nowPerf = performance.now();
    sessionStartPerfRef.current = nowPerf;
    sessionElapsedMsRef.current = 0;
    timerStatusRef.current = 'running';
    setTimerStatus('running');
    requestWakeLock();

    if (startModeRef.current === 'simultaneous') {
      queueIdsRef.current = [];
      setQueueIds([]);
      nextReleasePerfRef.current = 0;
      const nextRunners: Record<string, StopwatchRunnerState> = {};
      for (const pid of selectedIds) {
        nextRunners[pid] = { startedAtMs: nowPerf, finishedMs: null };
      }
      runnersRef.current = nextRunners;
      setRunners(nextRunners);
      playStopwatchCue('go', soundEnabledRef.current);
    } else {
      queueIdsRef.current = [...selectedIds];
      setQueueIds([...selectedIds]);
      runnersRef.current = {};
      setRunners({});
      launchNextInQueue(nowPerf);
    }

    rafRef.current = requestAnimationFrame(() => tickRef.current());
  }, [selectedIds, requestWakeLock, launchNextInQueue]);

  const handleStart = () => {
    if (selectedIds.length === 0) return;
    stopLoops();
    if (startMode === 'simultaneous' && useCountdown) {
      setTimerStatus('countdown');
      timerStatusRef.current = 'countdown';
      setCountdownVal(3);
      playStopwatchCue('tick', soundEnabled);
      let left = 3;
      countdownTimerRef.current = setInterval(() => {
        left -= 1;
        if (left <= 0) {
          if (countdownTimerRef.current) {
            clearInterval(countdownTimerRef.current);
            countdownTimerRef.current = null;
          }
          beginRunning();
        } else {
          setCountdownVal(left);
          playStopwatchCue('tick', soundEnabledRef.current);
        }
      }, 750);
    } else {
      beginRunning();
    }
  };

  const handleStop = () => {
    if (timerStatusRef.current === 'running') {
      sessionElapsedMsRef.current = performance.now() - sessionStartPerfRef.current;
    }
    stopLoops();
    timerStatusRef.current = 'stopped';
    setTimerStatus('stopped');
  };

  const handleResetHeat = () => {
    stopLoops();
    sessionElapsedMsRef.current = 0;
    nextReleasePerfRef.current = 0;
    lastCueSecondRef.current = -1;
    runnersRef.current = {};
    setRunners({});
    const resetQueue = startModeRef.current === 'staggered' ? [...selectedIds] : [];
    queueIdsRef.current = resetQueue;
    setQueueIds(resetQueue);
    timerStatusRef.current = 'idle';
    setTimerStatus('idle');
    if (clockElRef.current) clockElRef.current.textContent = '00:00.00';
  };

  const handleRecordFinish = (pid: string) => {
    if (timerStatusRef.current !== 'running') return;
    const current = runnersRef.current[pid];
    if (!current || current.finishedMs !== null) return;
    const nowPerf = performance.now();
    const nextRunners: Record<string, StopwatchRunnerState> = {
      ...runnersRef.current,
      [pid]: {
        startedAtMs: current.startedAtMs,
        finishedMs: Math.max(10, nowPerf - current.startedAtMs),
      },
    };
    runnersRef.current = nextRunners;
    setRunners(nextRunners);

    const anyRunning = Object.values(nextRunners).some((r) => r.finishedMs === null);
    if (!anyRunning && queueIdsRef.current.length === 0) {
      sessionElapsedMsRef.current = nowPerf - sessionStartPerfRef.current;
      stopLoops();
      timerStatusRef.current = 'stopped';
      setTimerStatus('stopped');
      playStopwatchCue('go', soundEnabledRef.current);
    }
  };

  const handleUndoFinish = (pid: string) => {
    const current = runnersRef.current[pid];
    if (!current) return;
    const nextRunners: Record<string, StopwatchRunnerState> = {
      ...runnersRef.current,
      [pid]: { startedAtMs: current.startedAtMs, finishedMs: null },
    };
    runnersRef.current = nextRunners;
    setRunners(nextRunners);

    if (timerStatusRef.current === 'stopped') {
      timerStatusRef.current = 'running';
      setTimerStatus('running');
      requestWakeLock();
      rafRef.current = requestAnimationFrame(() => tickRef.current());
    }
  };

  const handleReleaseNow = () => {
    if (timerStatusRef.current !== 'running' || queueIdsRef.current.length === 0) return;
    launchNextInQueue(performance.now());
  };

  const handleDeferNext = () => {
    if (queueIdsRef.current.length <= 1) return;
    const next = deferFirstInQueue(queueIdsRef.current);
    queueIdsRef.current = next;
    setQueueIds(next);
  };

  const handleTogglePlayer = (pid: string) => {
    setSelectedIds((prev) =>
      prev.includes(pid) ? prev.filter((id) => id !== pid) : [...prev, pid]
    );
  };

  const handleGoStep = (target: Step) => {
    if (target !== 2 && timerStatusRef.current === 'running') return;
    if (target === 2 && selectedIds.length === 0) return;
    if (target === 2 && timerStatusRef.current === 'idle') {
      runnersRef.current = {};
      setRunners({});
      const q = startMode === 'staggered' ? [...selectedIds] : [];
      queueIdsRef.current = q;
      setQueueIds(q);
    }
    setStep(target);
  };

  const handleNextHeat = () => {
    const { nextRecorded, addedCount } = commitHeatResults(recorded, runnersRef.current);
    setRecorded(nextRecorded);
    setHeatNumber((n) => n + 1);
    stopLoops();
    sessionElapsedMsRef.current = 0;
    nextReleasePerfRef.current = 0;
    runnersRef.current = {};
    setRunners({});
    queueIdsRef.current = [];
    setQueueIds([]);
    timerStatusRef.current = 'idle';
    setTimerStatus('idle');
    setSelectedIds(pickNextUntimedPlayerIds(sortedPlayers, nextRecorded, 4));
    setStep(1);
    if (addedCount > 0) {
      toast({
        title: `Batteria #${heatNumber} salvata`,
        description: `${addedCount} ${addedCount === 1 ? 'tempo aggiunto' : 'tempi aggiunti'} alla sessione.`,
      });
    }
  };

  const handleFinishToReview = () => {
    if (timerStatusRef.current === 'running') {
      handleStop();
    }
    const { nextRecorded } = commitHeatResults(recorded, runnersRef.current);
    setRecorded(nextRecorded);
    runnersRef.current = {};
    setRunners({});
    queueIdsRef.current = [];
    setQueueIds([]);
    sessionElapsedMsRef.current = 0;
    timerStatusRef.current = 'idle';
    setTimerStatus('idle');
    setStep(3);
  };

  const handleAdjustRecorded = (pid: string, deltaMs: number) => {
    setRecorded((prev) => {
      const entry = prev[pid];
      if (!entry) return prev;
      const key = dupRule === 'best' ? 'bestMs' : 'lastMs';
      const nextVal = Math.max(100, entry[key] + deltaMs);
      return {
        ...prev,
        [pid]: {
          ...entry,
          bestMs: key === 'bestMs' ? nextVal : Math.min(entry.bestMs, nextVal),
          lastMs: key === 'lastMs' ? nextVal : entry.lastMs,
        },
      };
    });
  };

  const handleDeleteRecorded = (pid: string) => {
    setRecorded((prev) => {
      const copy = { ...prev };
      delete copy[pid];
      return copy;
    });
  };

  const sortedRecordedEntries = useMemo(() => {
    return Object.entries(recorded)
      .map(([pid, entry]) => ({
        playerId: pid,
        player: playerMap.get(pid),
        entry,
        ms: dupRule === 'best' ? entry.bestMs : entry.lastMs,
      }))
      .sort((a, b) => a.ms - b.ms);
  }, [recorded, playerMap, dupRule]);

  const handleSaveToTest = async () => {
    if (!user?.id || !activeSeason?.id || sortedRecordedEntries.length === 0) return;
    setSaving(true);
    try {
      let savedId = '';
      if (destination === 'existing' && targetTest) {
        const merged = resolveFinalResults(recorded, dupRule, targetTest.results);
        await testRepository.updateResults(targetTest.id, activeSeason.id, merged);
        savedId = targetTest.id;
        toast({
          title: 'Tempi aggiornati',
          description: `${sortedRecordedEntries.length} tempi salvati in ${targetTest.name}.`,
        });
      } else {
        const finalResults = resolveFinalResults(recorded, dupRule, []);
        const cleanName = testName.trim() || 'Test Cronometro';
        savedId = await testRepository.create(user.id, activeSeason.id, {
          name: cleanName,
          type: testType,
          unit: 'secondi_ascendente',
          date: new Date().toISOString(),
          results: finalResults,
        });
        toast({
          title: 'Test salvato',
          description: `${cleanName} creato con ${finalResults.length} tempi.`,
        });
      }
      stopLoops();
      onSaved?.(savedId);
    } catch (error) {
      console.error('Stopwatch save error:', error);
      toast({
        variant: 'destructive',
        title: 'Errore nel salvataggio',
        description: 'Impossibile salvare i tempi nel test.',
      });
    } finally {
      setSaving(false);
    }
  };

  const activeRunners = useMemo(() => selectActiveRunnersOrdered(runners), [runners]);
  const startedRunners = useMemo(
    () => selectStartedRunnersStable(runners, selectedIds),
    [runners, selectedIds]
  );
  const finishedRunners = useMemo(() => selectFinishedRunnersRanked(runners), [runners]);
  const finishedRankMap = useMemo(
    () => new Map(finishedRunners.map((f, idx) => [f.playerId, idx + 1])),
    [finishedRunners]
  );
  const totalUniqueTimed = useMemo(() => {
    const ids = new Set(Object.keys(recorded));
    for (const f of finishedRunners) ids.add(f.playerId);
    return ids.size;
  }, [recorded, finishedRunners]);

  const untimedCount = sortedPlayers.filter((p) => !recorded[p.id]).length;
  const nextQueuePlayer = queueIds.length > 0 ? playerMap.get(queueIds[0]) : undefined;
  const nextQueueOrder = queueIds.length > 0 ? selectedIds.indexOf(queueIds[0]) + 1 : 0;

  const formatShortLabel = (player: Player | undefined) => {
    if (!player) return 'Atleta';
    const last = getPlayerSortSurname(player);
    const first = getPlayerSortFirstName(player);
    return first ? `${last} ${first.charAt(0).toUpperCase()}.` : last;
  };

  const handleOpenChangeSafe = (nextOpen: boolean) => {
    if (!nextOpen && timerStatusRef.current === 'running') {
      toast({
        title: 'Cronometro attivo',
        description: 'Completa la batteria o premi Reset per chiudere.',
      });
      return;
    }
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChangeSafe}>
      <DialogContent className="max-w-[96vw] sm:max-w-lg max-h-[92vh] overflow-hidden flex flex-col p-0 rounded-3xl bg-background dark:bg-black border border-border dark:border-brand-green/30 text-foreground dark:text-white shadow-2xl">
        <DialogHeader className="px-4 py-3 border-b border-border/70 dark:border-white/10 shrink-0">
          <div className="flex items-center justify-between gap-2 pr-6">
            <div className="flex items-center gap-2 min-w-0">
              {step > 1 && timerStatus !== 'running' && (
                <button
                  type="button"
                  onClick={() => handleGoStep(step === 3 ? 2 : 1)}
                  className="h-8 w-8 rounded-lg border border-border dark:border-white/10 flex items-center justify-center hover:bg-muted dark:hover:bg-white/5 shrink-0"
                  aria-label="Indietro"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              )}
              <div className="min-w-0">
                <DialogTitle className="text-sm font-black uppercase tracking-wider flex items-center gap-1.5 truncate">
                  <Timer className="h-4 w-4 text-primary dark:text-brand-green shrink-0" />
                  <span>Cronometro Test</span>
                </DialogTitle>
                <DialogDescription className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground truncate">
                  {step === 1
                    ? startMode === 'staggered'
                      ? 'Setup Sequenza'
                      : 'Setup Batteria'
                    : step === 2
                      ? startMode === 'staggered'
                        ? 'Partenza a Intervalli'
                        : `Batteria #${heatNumber} Live`
                      : 'Riepilogo & Salvataggio'}
                </DialogDescription>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (totalUniqueTimed > 0 || timerStatus !== 'running') {
                  handleFinishToReview();
                }
              }}
              className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tabular-nums border border-primary/40 dark:border-brand-green/40 bg-primary/10 dark:bg-brand-green/15 text-foreground dark:text-white shrink-0"
            >
              {totalUniqueTimed}/{sortedPlayers.length} tempi
            </button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {step === 1 && (
            <>
              {/* Destination & Test Name */}
              <div className="rounded-2xl border border-border dark:border-white/10 bg-card dark:bg-white/[0.03] p-3 space-y-2.5">
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-muted/60 dark:bg-black/60">
                  <button
                    type="button"
                    onClick={() => setDestination('new')}
                    className={cn(
                      'py-1.5 rounded-lg text-[10px] font-black uppercase border transition-all',
                      destination === 'new'
                        ? 'border-primary dark:border-brand-green bg-primary/10 dark:bg-brand-green/15 text-foreground dark:text-white'
                        : 'border-transparent text-muted-foreground'
                    )}
                  >
                    Nuovo Test / Set
                  </button>
                  <button
                    type="button"
                    disabled={timedTests.length === 0}
                    onClick={() => {
                      setDestination('existing');
                      if (!targetTestId && timedTests[0]) {
                        setTargetTestId(timedTests[0].id);
                        setTestName(timedTests[0].name);
                        setTestType(timedTests[0].type === 'resistenza' ? 'resistenza' : 'velocita');
                      }
                    }}
                    className={cn(
                      'py-1.5 rounded-lg text-[10px] font-black uppercase border transition-all disabled:opacity-40',
                      destination === 'existing'
                        ? 'border-primary dark:border-brand-green bg-primary/10 dark:bg-brand-green/15 text-foreground dark:text-white'
                        : 'border-transparent text-muted-foreground'
                    )}
                  >
                    Test Esistente
                  </button>
                </div>

                {destination === 'new' ? (
                  <>
                    <div className="space-y-1">
                      <label className="block text-[9px] font-black uppercase tracking-wider text-muted-foreground">
                        Nome test
                      </label>
                      <Input
                        value={testName}
                        onChange={(e) => setTestName(e.target.value)}
                        placeholder="Es: 30m Sprint"
                        className="h-9 text-xs font-bold rounded-xl bg-background dark:bg-black border-border dark:border-brand-green/30"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {presetNames.map((name) => (
                        <button
                          key={name}
                          type="button"
                          onClick={() => setTestName(name)}
                          className={cn(
                            'px-2 py-0.5 rounded-full text-[9px] font-black uppercase border transition-colors',
                            testName === name
                              ? 'border-primary dark:border-brand-green bg-primary/10 dark:bg-brand-green/15 text-foreground dark:text-white'
                              : 'border-border dark:border-white/10 text-muted-foreground'
                          )}
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {(['velocita', 'resistenza'] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTestType(t)}
                          className={cn(
                            'px-2.5 py-1 rounded-full text-[9px] font-black uppercase border transition-colors',
                            testType === t
                              ? 'border-primary dark:border-brand-green bg-primary/10 dark:bg-brand-green/15 text-foreground dark:text-white'
                              : 'border-border dark:border-white/10 text-muted-foreground'
                          )}
                        >
                          {t === 'velocita' ? 'Velocità' : 'Resistenza'}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="space-y-1.5">
                    <label className="block text-[9px] font-black uppercase tracking-wider text-muted-foreground">
                      Seleziona test esistente
                    </label>
                    <div className="max-h-28 overflow-y-auto space-y-1">
                      {timedTests.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setTargetTestId(t.id);
                            setTestName(t.name);
                            setTestType(t.type === 'resistenza' ? 'resistenza' : 'velocita');
                          }}
                          className={cn(
                            'w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between text-xs font-bold transition-colors',
                            targetTestId === t.id
                              ? 'border-primary dark:border-brand-green bg-primary/10 dark:bg-brand-green/15 text-foreground dark:text-white'
                              : 'border-border dark:border-white/10 text-muted-foreground'
                          )}
                        >
                          <span className="truncate">{t.name}</span>
                          <span className="text-[10px] font-bold tabular-nums shrink-0 ml-2">
                            {t.results.length} tempi
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Start Mode Selector */}
              <div className="rounded-2xl border border-border dark:border-white/10 bg-card dark:bg-white/[0.03] p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                    Tipo di partenza
                  </span>
                  <button
                    type="button"
                    onClick={() => setSoundEnabled((v) => !v)}
                    className="inline-flex items-center gap-1 text-[9px] font-black uppercase text-muted-foreground hover:text-foreground dark:hover:text-white"
                  >
                    {soundEnabled ? (
                      <Volume2 className="h-3.5 w-3.5 text-primary dark:text-brand-green" />
                    ) : (
                      <VolumeX className="h-3.5 w-3.5" />
                    )}
                    <span>{soundEnabled ? 'Suono ON' : 'Muto'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setStartMode('simultaneous')}
                    className={cn(
                      'p-2.5 rounded-xl border text-left transition-all',
                      startMode === 'simultaneous'
                        ? 'border-primary dark:border-brand-green bg-primary/10 dark:bg-brand-green/15'
                        : 'border-border dark:border-white/10 bg-muted/40 dark:bg-black/40'
                    )}
                  >
                    <div className="text-[11px] font-black uppercase text-foreground dark:text-white">
                      Partenza Insieme
                    </div>
                    <div className="text-[9px] text-muted-foreground">
                      Tutti a 00:00 (sprint)
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStartMode('staggered')}
                    className={cn(
                      'p-2.5 rounded-xl border text-left transition-all',
                      startMode === 'staggered'
                        ? 'border-primary dark:border-brand-green bg-primary/10 dark:bg-brand-green/15'
                        : 'border-border dark:border-white/10 bg-muted/40 dark:bg-black/40'
                    )}
                  >
                    <div className="text-[11px] font-black uppercase text-foreground dark:text-white">
                      A Intervalli
                    </div>
                    <div className="text-[9px] text-muted-foreground">
                      1 alla volta (resistenza)
                    </div>
                  </button>
                </div>

                {startMode === 'staggered' ? (
                  <div className="space-y-1.5 pt-1 border-t border-border/60 dark:border-white/10">
                    <span className="block text-[9px] font-black uppercase tracking-wider text-muted-foreground">
                      Intervallo tra le partenze
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {INTERVAL_OPTIONS.map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => setIntervalSec(opt.val)}
                          className={cn(
                            'px-2.5 py-1 rounded-full text-[9px] font-black uppercase border tabular-nums transition-colors',
                            intervalSec === opt.val
                              ? 'border-primary dark:border-brand-green bg-primary/10 dark:bg-brand-green/15 text-foreground dark:text-white'
                              : 'border-border dark:border-white/10 text-muted-foreground'
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <label className="inline-flex items-center gap-2 text-[10px] font-bold text-muted-foreground cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={useCountdown}
                      onChange={(e) => setUseCountdown(e.target.checked)}
                    />
                    <span>Countdown 3-2-1 prima del VIA</span>
                  </label>
                )}
              </div>

              {/* Alphabetical Roster Selection */}
              <div className="rounded-2xl border border-primary/40 dark:border-brand-green/40 bg-card dark:bg-white/[0.03] p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-foreground dark:text-white">
                    {startMode === 'staggered' ? 'Ordine di partenza' : 'Batteria'} #{heatNumber} (
                    {selectedIds.length})
                  </span>
                  <span className="text-[9px] font-bold text-muted-foreground tabular-nums">
                    A-Z · {untimedCount} senza tempo
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIds(pickNextUntimedPlayerIds(sortedPlayers, recorded, 4))
                    }
                    className="px-2.5 py-1 rounded-full text-[9px] font-black uppercase border border-primary dark:border-brand-green bg-primary/10 dark:bg-brand-green/15 text-foreground dark:text-white"
                  >
                    Prossimi 4
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIds(sortedPlayers.map((p) => p.id))}
                    className="px-2.5 py-1 rounded-full text-[9px] font-black uppercase border border-border dark:border-white/10 text-muted-foreground"
                  >
                    Tutti ({sortedPlayers.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="px-2.5 py-1 rounded-full text-[9px] font-black uppercase border border-border dark:border-white/10 text-muted-foreground"
                  >
                    Svuota
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5 max-h-56 overflow-y-auto pr-0.5">
                  {sortedPlayers.map((player) => {
                    const orderIdx = selectedIds.indexOf(player.id);
                    const isSelected = orderIdx >= 0;
                    const rec = recorded[player.id];
                    return (
                      <button
                        key={player.id}
                        type="button"
                        onClick={() => handleTogglePlayer(player.id)}
                        className={cn(
                          'px-2.5 py-2 rounded-xl border text-left flex items-center justify-between gap-1.5 transition-all',
                          isSelected
                            ? 'border-primary dark:border-brand-green bg-primary/10 dark:bg-brand-green/15'
                            : 'border-border dark:border-white/10 bg-muted/40 dark:bg-black/40'
                        )}
                      >
                        <span className="text-xs font-black truncate text-foreground dark:text-white">
                          {formatShortLabel(player)}
                        </span>
                        {isSelected && startMode === 'staggered' ? (
                          <span className="text-[10px] font-black tabular-nums px-1.5 py-0.5 rounded-full bg-primary dark:bg-brand-green text-primary-foreground shrink-0">
                            #{orderIdx + 1}
                          </span>
                        ) : rec ? (
                          <span className="text-[9px] font-black tabular-nums px-1.5 py-0.5 rounded bg-[hsl(var(--win-deep)/0.16)] dark:bg-[hsl(var(--win)/0.18)] text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))] shrink-0">
                            {formatSecondsResult(rec.bestMs)}
                          </span>
                        ) : isSelected ? (
                          <span className="h-2.5 w-2.5 rounded-full bg-primary dark:bg-brand-green shrink-0" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              <Button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => handleGoStep(2)}
                className="w-full h-11 rounded-2xl bg-primary dark:bg-brand-green text-primary-foreground font-black uppercase text-xs tracking-wider flex items-center justify-center gap-2"
              >
                <span>
                  {startMode === 'staggered' ? 'Prepara Sequenza' : 'Prepara Batteria'} (
                  {selectedIds.length} atleti)
                </span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </>
          )}

          {step === 2 && (
            <>
              {/* Master Clock Panel */}
              <div className="rounded-2xl border border-primary/40 dark:border-brand-green/50 bg-gradient-to-br from-primary/10 via-card to-card dark:from-brand-green/15 dark:via-black/90 dark:to-black p-3.5 text-center space-y-1.5">
                <div className="flex items-center justify-between text-[9px] font-black uppercase tracking-wider gap-2">
                  <span className="truncate text-muted-foreground">{testName}</span>
                  <span className="px-2 py-0.5 rounded-full border border-primary/40 dark:border-brand-green/40 bg-primary/10 dark:bg-brand-green/15 text-foreground dark:text-white inline-flex items-center gap-1 shrink-0">
                    {timerStatus === 'running' && (
                      <span className="h-1.5 w-1.5 rounded-full bg-primary dark:bg-brand-green animate-pulse" />
                    )}
                    {startMode === 'staggered'
                      ? intervalSec > 0
                        ? `Intervallo ${intervalSec}s`
                        : 'Manuale'
                      : 'Insieme'}
                  </span>
                </div>

                <div
                  ref={clockElRef}
                  className="text-4xl sm:text-5xl font-black tracking-tight tabular-nums leading-none py-1 text-foreground dark:text-white"
                >
                  {timerStatus === 'countdown'
                    ? countdownVal
                    : formatStopwatchClock(sessionElapsedMsRef.current)}
                </div>

                <div className="text-[9px] font-bold uppercase tabular-nums text-muted-foreground">
                  In corsa: {activeRunners.length} · In coda: {queueIds.length} · Arrivati:{' '}
                  {finishedRunners.length}
                </div>
              </div>

              {/* Next-in-queue banner (staggered mode) */}
              {startMode === 'staggered' &&
                queueIds.length > 0 &&
                (timerStatus === 'idle' || timerStatus === 'running') && (
                  <div
                    ref={nextBannerElRef}
                    className="rounded-2xl border border-primary/40 dark:border-brand-green/40 bg-card dark:bg-white/[0.03] p-3 space-y-2"
                  >
                    {timerStatus === 'idle' ? (
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[9px] font-black uppercase tracking-wider text-muted-foreground">
                            Primo al via
                          </div>
                          <div className="text-xs font-black truncate text-foreground dark:text-white">
                            #1 {formatShortLabel(nextQueuePlayer)}
                            {queueIds.length > 1 ? ` · poi ${queueIds.length - 1} in coda` : ''}
                          </div>
                        </div>
                        <span className="text-[9px] font-bold uppercase text-muted-foreground shrink-0">
                          {intervalSec > 0 ? `Ogni ${intervalSec}s` : 'Manuale'}
                        </span>
                      </div>
                    ) : intervalSec > 0 ? (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[9px] font-black uppercase tracking-wider text-muted-foreground">
                              Prossimo al via ({queueIds.length} in coda)
                            </div>
                            <div className="text-sm font-black truncate text-foreground dark:text-white">
                              #{nextQueueOrder} {formatShortLabel(nextQueuePlayer)}
                            </div>
                          </div>
                          <span
                            ref={nextRemElRef}
                            className="text-base font-black tabular-nums shrink-0 text-foreground dark:text-white"
                          >
                            tra {intervalSec.toFixed(1)}s
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full overflow-hidden bg-muted dark:bg-white/10">
                          <div
                            ref={nextBarElRef}
                            className="h-full bg-primary dark:bg-brand-green"
                            style={{ width: '100%' }}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            onClick={handleReleaseNow}
                            className="h-8 rounded-xl bg-primary dark:bg-brand-green text-primary-foreground text-[10px] font-black uppercase"
                          >
                            Via Ora
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={handleDeferNext}
                            disabled={queueIds.length <= 1}
                            className="h-8 rounded-xl text-[10px] font-black uppercase border-border dark:border-white/15 text-foreground dark:text-white"
                          >
                            In fondo
                          </Button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[9px] font-black uppercase tracking-wider text-muted-foreground">
                            Prossimo al via ({queueIds.length} in coda)
                          </span>
                          <button
                            type="button"
                            disabled={queueIds.length <= 1}
                            onClick={handleDeferNext}
                            className="px-2 py-0.5 rounded border border-border dark:border-white/15 text-[9px] font-black uppercase text-muted-foreground disabled:opacity-40"
                          >
                            In fondo
                          </button>
                        </div>
                        <Button
                          type="button"
                          onClick={handleReleaseNow}
                          className="w-full h-11 rounded-xl bg-primary dark:bg-brand-green text-primary-foreground text-xs font-black uppercase tracking-wider"
                        >
                          VIA #{nextQueueOrder} {formatShortLabel(nextQueuePlayer)}
                        </Button>
                      </>
                    )}
                  </div>
                )}

              {/* Zone 1: Fixed-position runner grid (buttons never shift when stopped) */}
              {startedRunners.length > 0 ? (
                <div className="space-y-1.5">
                  <div className="text-[9px] font-black uppercase tracking-wider text-muted-foreground px-0.5">
                    {activeRunners.length > 0
                      ? `In corsa (${activeRunners.length}) · tocca all'arrivo`
                      : `Batteria completata (${finishedRunners.length}/${startedRunners.length})`}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {startedRunners.map(({ playerId, state }) => {
                      const player = playerMap.get(playerId);
                      const isFinished = state.finishedMs !== null;
                      const rank = isFinished ? finishedRankMap.get(playerId) : undefined;
                      return (
                        <button
                          key={playerId}
                          type="button"
                          disabled={timerStatus !== 'running' || isFinished}
                          onClick={() => handleRecordFinish(playerId)}
                          className={cn(
                            'min-h-[76px] rounded-2xl border-2 p-3 flex flex-col justify-between text-left transition-colors',
                            isFinished
                              ? 'border-[hsl(var(--win-deep))] dark:border-[hsl(var(--win))] bg-[hsl(var(--win-deep)/0.14)] dark:bg-[hsl(var(--win)/0.18)] cursor-default'
                              : timerStatus === 'running'
                                ? 'border-primary dark:border-brand-green bg-card dark:bg-white/[0.04] active:scale-[0.97]'
                                : 'border-border dark:border-white/10 bg-card dark:bg-white/[0.02]'
                          )}
                        >
                          <div className="flex items-start justify-between gap-1.5 w-full">
                            <div className="text-sm font-black leading-tight truncate text-foreground dark:text-white">
                              {formatShortLabel(player)}
                            </div>
                            {rank !== undefined && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-black tabular-nums bg-[hsl(var(--win-deep))] dark:bg-[hsl(var(--win))] text-white dark:text-black shrink-0">
                                {rank}°
                              </span>
                            )}
                          </div>
                          <div className="flex items-baseline justify-between gap-1 w-full pt-1">
                            {isFinished ? (
                              <>
                                <span className="text-base font-black tabular-nums text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))]">
                                  {formatSecondsResult(state.finishedMs as number)}
                                </span>
                                <span className="inline-flex items-center gap-0.5 text-[8px] font-black uppercase text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))]">
                                  <Check className="h-3 w-3" />
                                  Fermato
                                </span>
                              </>
                            ) : (
                              <>
                                <span
                                  ref={(el) => {
                                    if (el) netElsRef.current.set(playerId, el);
                                    else netElsRef.current.delete(playerId);
                                  }}
                                  className="text-base font-black tabular-nums text-foreground dark:text-white"
                                >
                                  {formatNetCompact(performance.now() - state.startedAtMs)}
                                </span>
                                <span className="text-[8px] font-black uppercase text-muted-foreground">
                                  Arrivo
                                </span>
                              </>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : timerStatus === 'idle' && startMode === 'simultaneous' && selectedIds.length > 0 ? (
                <div className="space-y-1.5">
                  <div className="text-[9px] font-black uppercase tracking-wider text-muted-foreground px-0.5">
                    Posizioni pronte ({selectedIds.length} atleti)
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {selectedIds.map((pid) => (
                      <div
                        key={pid}
                        className="min-h-[76px] rounded-2xl border-2 border-border dark:border-white/10 bg-card dark:bg-white/[0.02] p-3 flex flex-col justify-between text-left opacity-80"
                      >
                        <div className="text-sm font-black leading-tight truncate text-foreground dark:text-white">
                          {formatShortLabel(playerMap.get(pid))}
                        </div>
                        <div className="flex items-baseline justify-between gap-1 w-full pt-1">
                          <span className="text-base font-black tabular-nums text-muted-foreground">
                            00.0s
                          </span>
                          <span className="text-[8px] font-black uppercase text-muted-foreground">
                            Pronto
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : timerStatus === 'idle' ? (
                <div className="rounded-2xl border border-border dark:border-white/10 bg-card dark:bg-white/[0.03] p-5 text-center space-y-1">
                  <div className="text-xs font-black uppercase text-foreground dark:text-white">
                    {selectedIds.length} atleti pronti
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Premi AVVIA SEQUENZA per far partire #1 subito.
                  </p>
                </div>
              ) : null}

              {/* Zone 2: ARRIVATI */}
              {finishedRunners.length > 0 && (
                <div className="rounded-2xl border border-[hsl(var(--win-deep)/0.5)] dark:border-[hsl(var(--win)/0.5)] overflow-hidden bg-card dark:bg-white/[0.02]">
                  <div className="px-3 py-1.5 border-b border-border/60 dark:border-white/10 bg-[hsl(var(--win-deep)/0.12)] dark:bg-[hsl(var(--win)/0.15)] flex items-center justify-between text-[9px] font-black uppercase tracking-wider text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))]">
                    <span>Arrivati ({finishedRunners.length})</span>
                    <span>Tempo netto</span>
                  </div>
                  <div className="divide-y divide-border/60 dark:divide-white/10">
                    {finishedRunners.map(({ playerId, finishedMs }, idx) => (
                      <div
                        key={playerId}
                        className="px-3 py-1.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[10px] font-black tabular-nums w-4 text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))]">
                            {idx + 1}°
                          </span>
                          <span className="font-black truncate text-foreground dark:text-white">
                            {formatShortLabel(playerMap.get(playerId))}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-black tabular-nums text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))]">
                            {formatSecondsResult(finishedMs)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUndoFinish(playerId)}
                            className="px-1.5 py-0.5 rounded border border-border dark:border-white/15 bg-background dark:bg-black text-[8px] font-black uppercase text-muted-foreground hover:text-foreground dark:hover:text-white"
                          >
                            Annulla
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Bottom Live Controls */}
              <div className="pt-1">
                {timerStatus === 'idle' && (
                  <Button
                    type="button"
                    onClick={handleStart}
                    className="w-full h-12 rounded-2xl bg-primary dark:bg-brand-green text-primary-foreground font-black uppercase text-sm tracking-widest flex items-center justify-center gap-2"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>{startMode === 'staggered' ? 'Avvia Sequenza' : 'Avvia Batteria'}</span>
                  </Button>
                )}

                {timerStatus === 'countdown' && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleResetHeat}
                    className="w-full h-11 rounded-2xl border-[hsl(var(--loss))] text-[hsl(var(--loss-deep))] dark:text-[hsl(var(--loss))] font-black uppercase text-xs"
                  >
                    Annulla Countdown
                  </Button>
                )}

                {timerStatus === 'running' && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleResetHeat}
                    className="w-full h-11 rounded-2xl border-border dark:border-white/15 font-black uppercase text-xs flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset</span>
                  </Button>
                )}

                {timerStatus === 'stopped' && (
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleNextHeat}
                      className="h-11 rounded-2xl border-primary/40 dark:border-brand-green/40 font-black uppercase text-[11px]"
                    >
                      Prossima Batteria
                    </Button>
                    <Button
                      type="button"
                      onClick={handleFinishToReview}
                      className="h-11 rounded-2xl bg-primary dark:bg-brand-green text-primary-foreground font-black uppercase text-[11px]"
                    >
                      Rivedi &amp; Salva ({totalUniqueTimed})
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="rounded-2xl border border-primary/40 dark:border-brand-green/40 bg-card dark:bg-white/[0.03] p-3 space-y-2.5">
                <div>
                  <div className="text-sm font-black uppercase text-foreground dark:text-white">
                    {destination === 'existing' && targetTest ? targetTest.name : testName}
                  </div>
                  <div className="text-[10px] font-bold uppercase text-muted-foreground">
                    {destination === 'existing' ? 'Test Esistente' : 'Nuovo Test'} · Secondi ·{' '}
                    {sortedRecordedEntries.length} atleti
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-muted/60 dark:bg-black/60">
                  <button
                    type="button"
                    onClick={() => setDupRule('best')}
                    className={cn(
                      'py-1.5 rounded-lg text-[9px] font-black uppercase border transition-all',
                      dupRule === 'best'
                        ? 'border-primary dark:border-brand-green bg-primary/10 dark:bg-brand-green/15 text-foreground dark:text-white'
                        : 'border-transparent text-muted-foreground'
                    )}
                  >
                    Tieni migliore
                  </button>
                  <button
                    type="button"
                    onClick={() => setDupRule('last')}
                    className={cn(
                      'py-1.5 rounded-lg text-[9px] font-black uppercase border transition-all',
                      dupRule === 'last'
                        ? 'border-primary dark:border-brand-green bg-primary/10 dark:bg-brand-green/15 text-foreground dark:text-white'
                        : 'border-transparent text-muted-foreground'
                    )}
                  >
                    Tieni ultimo
                  </button>
                </div>
              </div>

              {sortedRecordedEntries.length === 0 ? (
                <div className="rounded-2xl border border-border dark:border-white/10 p-8 text-center space-y-1">
                  <div className="text-xs font-black uppercase text-muted-foreground">
                    Nessun tempo registrato
                  </div>
                  <p className="text-[11px] text-muted-foreground/70">
                    Avvia una batteria per popolare la classifica netta.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-border dark:border-white/10 overflow-hidden bg-card dark:bg-white/[0.03]">
                  <div className="px-3.5 py-2 border-b border-border/60 dark:border-white/10 text-[9px] font-black uppercase tracking-wider flex items-center justify-between text-muted-foreground">
                    <span>Classifica Tempi Netti</span>
                    <span>{dupRule === 'best' ? 'Migliore' : 'Ultimo'}</span>
                  </div>
                  <div className="divide-y divide-border/60 dark:divide-white/10 max-h-64 overflow-y-auto">
                    {sortedRecordedEntries.map(({ playerId, player, entry, ms }, idx) => (
                      <div
                        key={playerId}
                        className="px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-5 text-center text-[11px] font-black tabular-nums text-muted-foreground">
                            {idx + 1}°
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-black truncate text-foreground dark:text-white">
                              {formatShortLabel(player)}
                            </div>
                            <div className="text-[9px] font-bold text-muted-foreground">
                              {entry.attempts.length}{' '}
                              {entry.attempts.length === 1 ? 'prova' : 'prove'}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleAdjustRecorded(playerId, -10)}
                            className="h-6 w-6 rounded border border-border dark:border-white/15 bg-muted/50 dark:bg-black text-xs font-black"
                            aria-label="Riduci 0.01s"
                          >
                            -
                          </button>
                          <span className="text-xs font-black tabular-nums w-12 text-center text-foreground dark:text-white">
                            {formatSecondsResult(ms)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleAdjustRecorded(playerId, 10)}
                            className="h-6 w-6 rounded border border-border dark:border-white/15 bg-muted/50 dark:bg-black text-xs font-black"
                            aria-label="Aumenta 0.01s"
                          >
                            +
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRecorded(playerId)}
                            className="h-6 w-6 rounded border border-[hsl(var(--loss)/0.5)] text-[hsl(var(--loss-deep))] dark:text-[hsl(var(--loss))] flex items-center justify-center ml-1"
                            aria-label="Rimuovi tempo"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-[1fr_1.35fr] gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setHeatNumber((n) => n + 1);
                    setSelectedIds(pickNextUntimedPlayerIds(sortedPlayers, recorded, 4));
                    setStep(1);
                  }}
                  className="h-11 rounded-2xl border-primary/40 dark:border-brand-green/40 font-black uppercase text-[11px]"
                >
                  + Altra Batteria
                </Button>
                <Button
                  type="button"
                  disabled={saving || sortedRecordedEntries.length === 0}
                  onClick={handleSaveToTest}
                  className="h-11 rounded-2xl bg-primary dark:bg-brand-green text-primary-foreground font-black uppercase text-[11px] flex items-center justify-center gap-1.5"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  <span>Salva nel Test</span>
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
