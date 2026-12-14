import type { Player, TestResult } from './types';

export type StopwatchStartMode = 'simultaneous' | 'staggered';
export type StopwatchDuplicateRule = 'best' | 'last';
export type StopwatchDestination = 'new' | 'existing';

export interface StopwatchRunnerState {
  startedAtMs: number;
  finishedMs: number | null;
}

export interface StopwatchRecordedEntry {
  bestMs: number;
  lastMs: number;
  attempts: number[];
}

export function getPlayerSortSurname(player: Pick<Player, 'name' | 'lastName'>): string {
  const last = player.lastName?.trim();
  if (last) return last;
  const parts = String(player.name ?? '').trim().split(/\s+/).filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] : '';
}

export function getPlayerSortFirstName(
  player: Pick<Player, 'name' | 'firstName' | 'lastName'>
): string {
  const first = player.firstName?.trim();
  if (first) return first;
  const parts = String(player.name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length > 1) return parts.slice(0, -1).join(' ');
  return '';
}

export function sortPlayersAlphabetically(players: Player[]): Player[] {
  return [...players].sort((a, b) => {
    const surnameCmp = getPlayerSortSurname(a).localeCompare(
      getPlayerSortSurname(b),
      'it',
      { sensitivity: 'base' }
    );
    if (surnameCmp !== 0) return surnameCmp;
    return getPlayerSortFirstName(a).localeCompare(
      getPlayerSortFirstName(b),
      'it',
      { sensitivity: 'base' }
    );
  });
}

export function formatStopwatchClock(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalCentis = Math.floor(clamped / 10);
  const centis = totalCentis % 100;
  const totalSec = Math.floor(totalCentis / 100);
  const sec = totalSec % 60;
  const min = Math.floor(totalSec / 60);
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

export function formatNetCompact(ms: number): string {
  const clamped = Math.max(0, ms);
  const tenths = Math.floor(clamped / 100) % 10;
  const totalSec = Math.floor(clamped / 1000);
  const sec = totalSec % 60;
  const min = Math.floor(totalSec / 60);
  return min > 0
    ? `${min}:${String(sec).padStart(2, '0')}.${tenths}`
    : `${String(sec).padStart(2, '0')}.${tenths}s`;
}

export function formatSecondsResult(ms: number): string {
  return `${(Math.max(0, ms) / 1000).toFixed(2)}s`;
}

export function msToSecondsValue(ms: number): number {
  return Number((Math.max(10, ms) / 1000).toFixed(2));
}

export function pickNextUntimedPlayerIds(
  sortedPlayers: Player[],
  recorded: Record<string, StopwatchRecordedEntry>,
  count: number
): string[] {
  const safeCount = Math.max(0, count);
  if (safeCount === 0 || sortedPlayers.length === 0) return [];
  const untimed = sortedPlayers.filter((p) => !recorded[p.id]).map((p) => p.id);
  const source = untimed.length > 0 ? untimed : sortedPlayers.map((p) => p.id);
  return source.slice(0, safeCount);
}

export function commitHeatResults(
  prevRecorded: Record<string, StopwatchRecordedEntry>,
  runners: Record<string, StopwatchRunnerState>
): { nextRecorded: Record<string, StopwatchRecordedEntry>; addedCount: number } {
  const nextRecorded: Record<string, StopwatchRecordedEntry> = {};
  for (const [pid, entry] of Object.entries(prevRecorded)) {
    nextRecorded[pid] = {
      bestMs: entry.bestMs,
      lastMs: entry.lastMs,
      attempts: [...entry.attempts],
    };
  }

  let addedCount = 0;
  for (const [pid, runner] of Object.entries(runners)) {
    if (runner.finishedMs === null) continue;
    const ms = Math.max(10, runner.finishedMs);
    addedCount += 1;

    if (!nextRecorded[pid]) {
      nextRecorded[pid] = { bestMs: ms, lastMs: ms, attempts: [ms] };
    } else {
      nextRecorded[pid].attempts.push(ms);
      nextRecorded[pid].lastMs = ms;
      if (ms < nextRecorded[pid].bestMs) {
        nextRecorded[pid].bestMs = ms;
      }
    }
  }

  return { nextRecorded, addedCount };
}

export function resolveFinalResults(
  recorded: Record<string, StopwatchRecordedEntry>,
  rule: StopwatchDuplicateRule,
  existingResults: TestResult[] = []
): TestResult[] {
  const merged = new Map<string, number>();

  for (const row of existingResults) {
    if (Number.isFinite(row.value)) {
      merged.set(row.playerId, row.value);
    }
  }

  for (const [pid, entry] of Object.entries(recorded)) {
    const newSeconds = msToSecondsValue(rule === 'best' ? entry.bestMs : entry.lastMs);
    const existing = merged.get(pid);
    if (existing === undefined) {
      merged.set(pid, newSeconds);
    } else if (rule === 'best') {
      merged.set(pid, Math.min(existing, newSeconds));
    } else {
      merged.set(pid, newSeconds);
    }
  }

  return Array.from(merged.entries()).map(([playerId, value]) => ({
    playerId,
    value,
  }));
}

export function selectActiveRunnersOrdered(
  runners: Record<string, StopwatchRunnerState>
): Array<{ playerId: string; state: StopwatchRunnerState }> {
  return Object.entries(runners)
    .filter(([, state]) => state.finishedMs === null)
    .sort((a, b) => a[1].startedAtMs - b[1].startedAtMs)
    .map(([playerId, state]) => ({ playerId, state }));
}

export function selectStartedRunnersStable(
  runners: Record<string, StopwatchRunnerState>,
  selectedIds: string[]
): Array<{ playerId: string; state: StopwatchRunnerState }> {
  const orderMap = new Map<string, number>();
  selectedIds.forEach((id, idx) => orderMap.set(id, idx));

  return Object.entries(runners)
    .sort((a, b) => {
      if (a[1].startedAtMs !== b[1].startedAtMs) {
        return a[1].startedAtMs - b[1].startedAtMs;
      }
      return (orderMap.get(a[0]) ?? 9999) - (orderMap.get(b[0]) ?? 9999);
    })
    .map(([playerId, state]) => ({ playerId, state }));
}

export function selectFinishedRunnersRanked(
  runners: Record<string, StopwatchRunnerState>
): Array<{ playerId: string; finishedMs: number }> {
  return Object.entries(runners)
    .filter((entry): entry is [string, StopwatchRunnerState & { finishedMs: number }] => entry[1].finishedMs !== null)
    .sort((a, b) => a[1].finishedMs - b[1].finishedMs)
    .map(([playerId, state]) => ({ playerId, finishedMs: state.finishedMs }));
}

export function deferFirstInQueue(queueIds: string[]): string[] {
  if (queueIds.length <= 1) return [...queueIds];
  return [...queueIds.slice(1), queueIds[0]];
}

export function playStopwatchCue(kind: 'tick' | 'go', enabled: boolean): void {
  if (!enabled || typeof window === 'undefined') return;

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(kind === 'go' ? 90 : 35);
    }
  } catch {
    // Ignore unsupported vibration
  }

  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = kind === 'go' ? 880 : 520;
    gain.gain.value = kind === 'go' ? 0.08 : 0.04;
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;
    const dur = kind === 'go' ? 0.16 : 0.07;
    osc.start(now);
    osc.stop(now + dur);
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 300);
  } catch {
    // Ignore autoplay/audio errors
  }
}
