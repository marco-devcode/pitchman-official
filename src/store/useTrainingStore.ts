
"use client";

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { trainingRepository } from '@/lib/repositories/training-repository';
import type { TrainingSession, TrainingAttendance, TrainingStatus } from '@/lib/types';
import { useAuthStore } from './useAuthStore';
import { useSeasonsStore } from './useSeasonsStore';
import { useSettingsStore } from './useSettingsStore';
import { startOfWeek, addDays, format, startOfDay } from 'date-fns';
import { getErrorMessage } from '@/lib/error-utils';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { getFirestore } from 'firebase/firestore';

interface TrainingState {
  sessions: TrainingSession[];
  seasonId: string | null;
  loading: boolean;
  error: string | null;
  fetchAll: (force?: boolean) => Promise<void>;
  generateSessions: (startDate: Date, endDate: Date, sessionsPerWeek: number) => Promise<void>;
  deleteSession: (id: string) => Promise<void>;
  deleteSessions: (ids: string[]) => Promise<void>;
  clearAllSessions: () => Promise<void>;
  updateSessionLocally: (id: string, updates: Partial<TrainingSession>) => void;
  subscribe: (userId: string, seasonId: string) => () => void;
}

let activeSubscribedSeasonId: string | null = null;

export const useTrainingStore = create<TrainingState>()(
  persist(
    (set, get) => ({
      sessions: [],
      seasonId: null,
      loading: false,
      error: null,

      fetchAll: async (force = false) => {
        const user = useAuthStore.getState().user;
        const activeSeason = useSeasonsStore.getState().activeSeason;
        if (!user || !activeSeason) return;

        if (!force && activeSubscribedSeasonId === activeSeason.id && !get().loading) {
          return;
        }

        if (get().seasonId !== activeSeason.id) {
          set({ sessions: [], seasonId: activeSeason.id, loading: true, error: null });
        } else if (get().sessions.length === 0) {
          set({ loading: true, error: null });
        }
        try {
          const sessions = await trainingRepository.getAll(activeSeason.id);
          set({ 
            sessions: sessions.sort((a, b) => a.date.localeCompare(b.date)), 
            seasonId: activeSeason.id,
            loading: false,
            error: null,
          });
        } catch (e) {
          console.error("Fetch all sessions error:", e);
          set({ loading: false, error: getErrorMessage(e) });
        }
      },

      generateSessions: async (startDate, endDate, sessionsPerWeek) => {
        const user = useAuthStore.getState().user;
        const activeSeason = useSeasonsStore.getState().activeSeason;
        
        if (!user || !activeSeason) {
          console.error("Missing user or active season for generation");
          return;
        }

        const seasonId = activeSeason.id;
        set({ loading: true });
        
        try {
          const newSessions: Omit<TrainingSession, 'id'>[] = [];
          const start = startOfDay(startDate);
          const end = startOfDay(endDate);
          
          const autoSetPresence = useSettingsStore.getState().autoSetPresenceOnGenerate;
          // We need dynamically loaded players to populate attendance
          let currentPlayers: any[] = [];
          if (autoSetPresence) {
            const { usePlayersStore } = await import('./usePlayersStore');
            currentPlayers = usePlayersStore.getState().players;
          }
          
          let currentWeekIter = startOfWeek(start, { weekStartsOn: 1 });
          let sessionCount = get().sessions.length;

          const trainingDays = useSettingsStore.getState().trainingDays;
          const offsets = trainingDays.length > 0 ? trainingDays.map(d => (d === 0 ? 6 : d - 1)) : [0, 2, 4];

          while (currentWeekIter <= end) {
            for (const offset of offsets) {
              const sessionDate = addDays(currentWeekIter, offset);
              if (sessionDate >= start && sessionDate <= end) {
                sessionCount++;
                newSessions.push({
                  userId: user.id,
                  seasonId,
                  date: format(sessionDate, "yyyy-MM-dd"),
                  index: sessionCount,
                  notes: "",
                  focus: "",
                  attendances: autoSetPresence 
                    ? currentPlayers.map(p => ({ playerId: p.id, status: 'presente' as const })) 
                    : []
                });
              }
            }
            currentWeekIter = addDays(currentWeekIter, 7);
          }

          if (newSessions.length > 0) {
            await trainingRepository.bulkAdd(newSessions, activeSeason.id);
          }
          await get().fetchAll();
        } catch (e) {
          console.error("Errore generazione allenamenti:", e);
        } finally {
          set({ loading: false });
        }
      },

      deleteSession: async (id) => {
        const user = useAuthStore.getState().user;
        const activeSeason = useSeasonsStore.getState().activeSeason;
        if (!user || !activeSeason) return;

        try {
          await trainingRepository.delete(activeSeason.id, id);

          const inMemory = get().seasonId === activeSeason.id ? get().sessions.filter((s) => s.id !== id) : [];
          const remaining = inMemory.length > 0 ? inMemory : await trainingRepository.getAll(activeSeason.id);
          const sorted = [...remaining].sort((a, b) => a.date.localeCompare(b.date));

          const { getFirestore, doc, writeBatch } = await import('firebase/firestore');
          const db = getFirestore();
          const batch = writeBatch(db);
          let hasUpdates = false;

          const reindexed = sorted.map((session, idx) => {
            const nextIndex = idx + 1;
            if (session.index !== nextIndex) {
              const docRef = doc(db, 'teams', activeSeason.id, 'sessions', session.id);
              batch.update(docRef, { index: nextIndex });
              hasUpdates = true;
              return { ...session, index: nextIndex };
            }
            return session;
          });

          if (hasUpdates) {
            await batch.commit();
          }
          set({ sessions: reindexed });
          await get().fetchAll();
        } catch (e) {
          console.error("Delete session error:", e);
        }
      },

      deleteSessions: async (ids) => {
        const user = useAuthStore.getState().user;
        const activeSeason = useSeasonsStore.getState().activeSeason;
        if (!user || !activeSeason || ids.length === 0) return;

        try {
          await trainingRepository.deleteMany(activeSeason.id, ids);

          const deletedSet = new Set(ids);
          const inMemory =
            get().seasonId === activeSeason.id
              ? get().sessions.filter((s) => !deletedSet.has(s.id))
              : [];
          const remaining = inMemory.length > 0 ? inMemory : await trainingRepository.getAll(activeSeason.id);
          const sorted = [...remaining].sort((a, b) => a.date.localeCompare(b.date));

          const { getFirestore, doc, writeBatch } = await import('firebase/firestore');
          const db = getFirestore();
          const batch = writeBatch(db);
          let hasUpdates = false;

          const reindexed = sorted.map((session, idx) => {
            const nextIndex = idx + 1;
            if (session.index !== nextIndex) {
              const docRef = doc(db, 'teams', activeSeason.id, 'sessions', session.id);
              batch.update(docRef, { index: nextIndex });
              hasUpdates = true;
              return { ...session, index: nextIndex };
            }
            return session;
          });

          if (hasUpdates) {
            await batch.commit();
          }
          set({ sessions: reindexed });
          await get().fetchAll();
        } catch (e) {
          console.error("Delete sessions error:", e);
        }
      },

      clearAllSessions: async () => {
        const user = useAuthStore.getState().user;
        const activeSeason = useSeasonsStore.getState().activeSeason;
        if (!user || !activeSeason) return;
        
        set({ loading: true });
        try {
          const ids = get().sessions.map(s => s.id);
          if (ids.length > 0) {
            await trainingRepository.deleteMany(activeSeason.id, ids);
          }
          set({ sessions: [], loading: false });
        } catch (e) {
          console.error("Clear all sessions error:", e);
          set({ loading: false });
        }
      },

      updateSessionLocally: (id: string, updates: Partial<TrainingSession>) => {
        set(state => ({
          sessions: state.sessions.map(s => s.id === id ? { ...s, ...updates } : s)
        }));
      },
      subscribe: (userId: string, seasonId: string) => {
        activeSubscribedSeasonId = seasonId;
        if (get().seasonId !== seasonId) {
          set({ sessions: [], seasonId, loading: true, error: null });
        }
        const db = getFirestore();
        const sessionsRef = collection(db, 'teams', seasonId, 'sessions');
        // Nessun where: il percorso seleziona gia' la stagione, e il filtro per
        // seasonId aggiungeva niente. Stessa scelta di players e matches.
        const q = query(sessionsRef);
        const unsubscribe = onSnapshot(q, (snapshot) => {
          const sessions = snapshot.docs.map(doc => {
            const data = { ...doc.data(), id: doc.id } as TrainingSession;
            return data;
          });
          set({
            sessions: sessions.sort((a, b) => a.date.localeCompare(b.date)),
            seasonId,
            loading: false,
            error: null,
          });
        }, (err) => {
          console.error("Training onSnapshot error:", err);
          set({ loading: false, error: getErrorMessage(err) });
        });
        return () => {
          if (activeSubscribedSeasonId === seasonId) activeSubscribedSeasonId = null;
          unsubscribe();
        };
      },
    }),
    {
      name: 'pitchman-training',
    }
  )
);
