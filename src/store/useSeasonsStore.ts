
"use client";

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { seasonRepository } from '@/lib/repositories/season-repository';
import { activeSeasonRepository } from '@/lib/repositories/active-season-repository';
import type { Season } from '@/lib/types';
import { useAuthStore } from './useAuthStore';
import { getErrorMessage } from '@/lib/error-utils';

interface SeasonsState {
    seasons: Season[];
    activeSeason: Season | null;
    ownerUserId: string | null;
    loading: boolean;
    error: string | null;
    fetchAll: (force?: boolean) => Promise<void>;
    addSeason: (name: string) => Promise<Season>;
    setActiveSeason: (id: string) => Promise<void>;
    removeSeason: (id: string) => Promise<void>;
    renameSeason: (id: string, name: string) => Promise<void>;
    joinSeason: (id: string) => Promise<void>;
    resetSeasons: () => void;
}

const FETCH_TTL_MS = 30_000;
let inFlightFetch: Promise<void> | null = null;
let inFlightUserId: string | null = null;
let lastFetchedAt = 0;
let lastFetchedUserId: string | null = null;

export const useSeasonsStore = create<SeasonsState>()(
  persist(
    (set, get) => ({
    seasons: [],
    activeSeason: null,
    ownerUserId: null,
    loading: false,
    error: null,

    resetSeasons: () => {
      lastFetchedAt = 0;
      lastFetchedUserId = null;
      inFlightFetch = null;
      inFlightUserId = null;
      set({ seasons: [], activeSeason: null, ownerUserId: null, loading: false, error: null });
    },

    fetchAll: async (force = false) => {
        const user = useAuthStore.getState().user;
        if (!user) {
            set({ loading: false, seasons: [], activeSeason: null, ownerUserId: null, error: null });
            return;
        }

        if (get().ownerUserId && get().ownerUserId !== user.id) {
            lastFetchedAt = 0;
            lastFetchedUserId = null;
            set({ seasons: [], activeSeason: null, ownerUserId: user.id });
        }

        if (
            !force &&
            lastFetchedUserId === user.id &&
            get().seasons.length > 0 &&
            Date.now() - lastFetchedAt < FETCH_TTL_MS
        ) {
            return;
        }

        if (inFlightFetch && inFlightUserId === user.id) {
            return inFlightFetch;
        }

        if (get().seasons.length === 0) set({ loading: true, error: null });
        let task!: Promise<void>;
        task = (async () => {
            try {
                const { active, all } = await seasonRepository.ensureDefaultAndGetAll(user.id);

                // Ordiniamo le stagioni per data di creazione (dalla più recente alla meno recente)
                const sorted = [...all].sort((a, b) =>
                    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                );

                // Una sola stagione attiva, e la sua identita' viene dalla
                // scelta PERSONALE salvata nel documento utente, non dal campo
                // `isActive` di ogni stagione.
                const activeId = active?.id ?? (sorted.length > 0 ? sorted[0].id : null);
                const seasonsWithActive = sorted.map((s) => ({ ...s, isActive: s.id === activeId }));

                lastFetchedAt = Date.now();
                lastFetchedUserId = user.id;

                set({
                    seasons: seasonsWithActive,
                    activeSeason: activeId ? seasonsWithActive.find((s) => s.id === activeId) ?? null : null,
                    ownerUserId: user.id,
                    loading: false,
                    error: null,
                });
            } catch (error) {
                console.error("Error fetching seasons:", error);
                set({ loading: false, error: getErrorMessage(error) });
            } finally {
                if (inFlightFetch === task) {
                    inFlightFetch = null;
                    inFlightUserId = null;
                }
            }
        })();

        inFlightFetch = task;
        inFlightUserId = user.id;
        return task;
    },

    addSeason: async (name) => {
        const user = useAuthStore.getState().user;
        if (!user) return undefined as unknown as Season;
        // Prevent duplicates: check if a season with this name already exists
        const existing = get().seasons.find(s => s.name.toLowerCase() === name.toLowerCase());
        if (existing) {
            await get().setActiveSeason(existing.id);
            return existing;
        }
        const newSeason = await seasonRepository.add(name, user.id);
        await get().fetchAll(true);
        return newSeason;
    },

    setActiveSeason: async (id) => {
        const user = useAuthStore.getState().user;
        if (!user) return;
        // Salva nel documento DELL'UTENTE, non su quello della stagione.
        //
        // Il motivo e' che la stagione e' condivisa: scrivere isActive sul suo
        // documento cambierebbe anche la stagione attiva del proprietario, e
        // le regole Firestore negano la scrittura a un ospite perche' puo'
        // toccare solo sharedWith e updatedAt. Quel diniego faceva fallire
        // l'intero fetchAll: la stagione appena unita non compariva in lista.
        // La scelta della stagione attiva e' personale, quindi vive da parte.
        await activeSeasonRepository.set(user.id, id);
        // Update local state immediately (no fetchAll — prefetch handles refresh)
        const sortedSeasons = get().seasons.map((s) => ({ ...s, isActive: s.id === id }));
        const newActive = sortedSeasons.find((s) => s.id === id) || null;
        set({ seasons: sortedSeasons, activeSeason: newActive, loading: false });
    },

    removeSeason: async (id) => {
        const user = useAuthStore.getState().user;
        if (!user) return;
        const wasActive = get().activeSeason?.id === id;
        const remainingBeforeDelete = get().seasons.filter(s => s.id !== id);
        const newActive = wasActive
            ? (remainingBeforeDelete.length > 0 ? remainingBeforeDelete[0] : null)
            : get().activeSeason;

        // 1. Snapshot for rollback
        const previousSeasons = get().seasons;
        const previousActive = get().activeSeason;

        // 2. Update local state IMMEDIATELY — UI responds instantly
        lastFetchedAt = 0;
        set({ seasons: remainingBeforeDelete, activeSeason: newActive });

        // 3. Try Firestore operations — if anything fails, rollback UI
        try {
            // If deleted season was active, switch the flag to another one.
            // Scrive nel documento dell'utente, non su quello della stagione:
            // la stagione cancellata potrebbe essere condivisa con altri e la
            // scrittura li riguarderebbe. Vedi activeSeasonRepository.
            if (wasActive && remainingBeforeDelete.length > 0) {
                await activeSeasonRepository.set(user.id, remainingBeforeDelete[0].id);
            }
            // Delete all subcollections + season document
            await seasonRepository.delete(id);
        } catch (err: any) {
            console.error("Failed to delete season from Firestore:", err);
            console.error("Error code:", err?.code, "message:", err?.message);
            // Rollback: restore previous UI state
            set({ seasons: previousSeasons, activeSeason: previousActive });
            // Re-throw with detailed message for the UI
            throw new Error(`Delete failed: ${err?.code || 'unknown'} — ${err?.message || 'no message'}`);
        }
    },

    renameSeason: async (id, name) => {
        const user = useAuthStore.getState().user;
        if (!user) return;
        await seasonRepository.rename(id, name);
        await get().fetchAll(true);
    },

    joinSeason: async (id) => {
        const user = useAuthStore.getState().user;
        if (!user) return;
        await seasonRepository.joinSeason(id, user.id);
        // La stagione appena unita DIVENTA quella attiva.
        //
        // Senza questo l'utente entra nella stagione e si ritrova su un'altra,
        // quella di prima: la app funziona, ma lui sta guardando una stagione
        // vuota e pensa che la condivisione non abbia funzionato. Il codice
        // che ha appena inserito indica esattamente dove voleva andare.
        await activeSeasonRepository.set(user.id, id);
        await get().fetchAll(true);
    }
    }),
    {
      name: 'pitchman-seasons-storage',
      partialize: (state) => ({
        seasons: state.seasons,
        activeSeason: state.activeSeason,
        ownerUserId: state.ownerUserId,
      }),
    }
  )
);
