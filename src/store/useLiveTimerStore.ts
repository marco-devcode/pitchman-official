"use client";

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type MatchPeriod = '1T' | '2T' | '1TS' | '2TS';

export interface LiveTimerClockSnapshot {
  isRunning: boolean;
  elapsedMs: number;
  startedAt: number | null;
}

export function computeElapsedMs(
  state: LiveTimerClockSnapshot,
  now: number = Date.now()
): number {
  if (!state.isRunning || state.startedAt === null) {
    return Math.max(0, state.elapsedMs);
  }
  return Math.max(0, state.elapsedMs + Math.max(0, now - state.startedAt));
}

export function computeEventMinute(elapsedMs: number): number {
  return Math.max(1, Math.ceil(Math.max(0, elapsedMs) / 60000));
}

export function formatMatchClock(elapsedMs: number): string {
  const totalSeconds = Math.floor(Math.max(0, elapsedMs) / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface LiveTimerState extends LiveTimerClockSnapshot {
  matchId: string | null;
  seasonId: string | null;
  period: MatchPeriod;
  isTrackerOpen: boolean;

  ensureMatch: (matchId: string, seasonId?: string | null) => void;
  toggle: (matchId: string, seasonId?: string | null) => void;
  adjustSeconds: (matchId: string, deltaSeconds: number, seasonId?: string | null) => void;
  switchPeriod: (matchId: string, period: MatchPeriod, seasonId?: string | null) => void;
  resetPeriod: (matchId: string, seasonId?: string | null) => void;
  setIsTrackerOpen: (isOpen: boolean) => void;
  clearSession: () => void;
}

export const useLiveTimerStore = create<LiveTimerState>()(
  persist(
    (set, get) => ({
      matchId: null,
      seasonId: null,
      isRunning: false,
      elapsedMs: 0,
      startedAt: null,
      period: '1T',
      isTrackerOpen: false,

      ensureMatch: (matchId, seasonId = null) => {
        const state = get();
        if (state.matchId !== matchId) {
          set({
            matchId,
            seasonId,
            isRunning: false,
            elapsedMs: 0,
            startedAt: null,
            period: '1T',
          });
        } else if (seasonId && !state.seasonId) {
          set({ seasonId });
        }
      },

      toggle: (matchId, seasonId = null) => {
        const state = get();
        const now = Date.now();
        if (state.matchId !== matchId) {
          set({
            matchId,
            seasonId,
            isRunning: true,
            elapsedMs: 0,
            startedAt: now,
            period: '1T',
          });
          return;
        }
        if (state.isRunning) {
          set({
            isRunning: false,
            elapsedMs: computeElapsedMs(state, now),
            startedAt: null,
            seasonId: seasonId ?? state.seasonId,
          });
        } else {
          set({
            isRunning: true,
            startedAt: now,
            seasonId: seasonId ?? state.seasonId,
          });
        }
      },

      adjustSeconds: (matchId, deltaSeconds, seasonId = null) => {
        const state = get();
        const now = Date.now();
        const base = state.matchId === matchId ? computeElapsedMs(state, now) : 0;
        const nextElapsed = Math.max(0, base + deltaSeconds * 1000);
        const keepRunning = state.matchId === matchId && state.isRunning;

        set({
          matchId,
          seasonId: seasonId ?? (state.matchId === matchId ? state.seasonId : null),
          elapsedMs: nextElapsed,
          startedAt: keepRunning ? now : null,
          isRunning: keepRunning,
          period: state.matchId === matchId ? state.period : '1T',
        });
      },

      switchPeriod: (matchId, period, seasonId = null) => {
        const state = get();
        set({
          matchId,
          seasonId: seasonId ?? (state.matchId === matchId ? state.seasonId : null),
          period,
          isRunning: false,
          elapsedMs: 0,
          startedAt: null,
        });
      },

      resetPeriod: (matchId, seasonId = null) => {
        const state = get();
        set({
          matchId,
          seasonId: seasonId ?? (state.matchId === matchId ? state.seasonId : null),
          isRunning: false,
          elapsedMs: 0,
          startedAt: null,
        });
      },

      setIsTrackerOpen: (isOpen) => set({ isTrackerOpen: isOpen }),

      clearSession: () =>
        set({
          matchId: null,
          seasonId: null,
          isRunning: false,
          elapsedMs: 0,
          startedAt: null,
          period: '1T',
          isTrackerOpen: false,
        }),
    }),
    {
      name: 'pitchman-live-timer',
    }
  )
);
