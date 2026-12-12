
"use client";

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { matchRepository } from '@/lib/repositories/match-repository';
import { playerRepository } from '@/lib/repositories/player-repository';
import { lineupRepository } from '@/lib/repositories/lineup-repository';
import { eventRepository } from '@/lib/repositories/event-repository';
import { statsRepository } from '@/lib/repositories/stats-repository';
import { enqueueMutation, isOffline } from '@/lib/sync-queue';
import { useStatsStore } from './useStatsStore';
import { useSeasonsStore } from './useSeasonsStore';
import { useAuthStore } from './useAuthStore';
import { useMatchesStore } from './useMatchesStore';
import { usePlayersStore } from './usePlayersStore';
import type { Match, Player, MatchLineup, MatchEvent, PlayerMatchStats } from '@/lib/types';
import { countGoals } from '@/lib/on-pitch';
import { computeMinutesPlayed, stoppagePeriodsActive } from '@/lib/player-minutes';
import { getStoppageFromEvent } from '@/lib/match-events';
import { parseISO, startOfDay } from 'date-fns';

interface MatchDetailState {
    matchId: string | null;
    match: Match | null;
    allPlayers: Player[];
    events: MatchEvent[];
    lineup: MatchLineup | null;
    stats: PlayerMatchStats[];
    loading: boolean;
    error: string | null;
    
    load: (matchId: string, seasonId?: string) => Promise<void>;
    updateMatch: (data: Partial<Omit<Match, 'id'>>) => Promise<void>;
    saveLineup: (lineup: MatchLineup) => Promise<void>;
    saveAllStats: (stats: PlayerMatchStats[]) => Promise<void>;
    addEvent: (event: Omit<MatchEvent, 'id'>) => Promise<void>;
    addEvents: (events: Omit<MatchEvent, 'id'>[]) => Promise<void>;
    updateEvent: (eventId: string, data: Partial<Omit<MatchEvent, 'id' | 'matchId'>>) => Promise<void>;
    deleteEvent: (eventId: string) => Promise<void>;
    syncAndPersistMinutes: () => Promise<void>;
}

const periodOrder: Record<string, number> = { '1T': 1, '2T': 2, '1TS': 3, '2TS': 4 };

/**
 * Contatore degli id temporanei.
 *
 * Serve perche' il solo Date.now() non garantisce l'unicita': ha risoluzione
 * al millisecondo, e piu' eventi salvati nella stessa milliseconda si
 * ritrovano con lo stesso id temporaneo. Vedi addEvent.
 */
let tempCounter = 0;

/**
 * Dato il nuovo insieme di eventi, ricava il recupero dichiarato e lo scrive
 * sulla partita.
 *
 * Il recupero e' un dato UNICO per periodo: se in cronaca ci sono piu' eventi
 * 'stoppage' per lo stesso tempo, vince l'ultimo (in ordine di periodo e
 * minuto). Non si sommano — 2TS = 5 seguito da 2TS = 3 significa "3", non 8:
 * il primo valore era una dichiarazione superata, non un blocco diverso.
 *
 * Un solo evento per periodo, come concordato: 1TS e 2TS sono due voci
 * distinte e non si toccano a vicenda.
 *
 * Se non ci sono piu' eventi stoppage per un periodo, il recupero di quel
 * periodo torna a 0: cancellare l'evento deve cancellare il dato, altrimenti
 * la partita resterebbe con minuti fantasma.
 */
export function deriveAddedTime(events: MatchEvent[]): Partial<Record<'1TS' | '2TS', number>> {
  const out: Partial<Record<'1TS' | '2TS', number>> = {};
  for (const e of events) {
    if (e.type !== 'stoppage') continue;
    if (e.period !== '1TS' && e.period !== '2TS') continue;
    const n = getStoppageFromEvent(e);
    if (n > 0) out[e.period] = n;
  }
  return out;
}

const normalizeEvent = (e: MatchEvent): MatchEvent => ({
  ...e,
  minute: typeof e.minute === 'number' ? e.minute : null,
});

const sortMatchEvents = (list: MatchEvent[]): MatchEvent[] =>
  [...list].sort((a, b) => {
    const pA = periodOrder[a.period] || 0;
    const pB = periodOrder[b.period] || 0;
    if (pA !== pB) return pA - pB;
    return (a.minute ?? 0) - (b.minute ?? 0);
  });

const hasGoalEvent = (list: MatchEvent[]): boolean =>
  list.some((e) => e.type === 'goal' || e.type === 'own_goal');

const deriveResultFromEvents = (
  previousEvents: MatchEvent[],
  nextEvents: MatchEvent[],
  currentResult: Match['result'],
): Match['result'] => {
  if (hasGoalEvent(previousEvents) || hasGoalEvent(nextEvents)) {
    return countGoals(nextEvents);
  }
  return currentResult;
};

const buildMatchSyncPatch = (
  result: Match['result'],
  addedTime: Partial<Record<'1TS' | '2TS', number>>,
): Partial<Match> => ({
  ...(result !== undefined ? { result } : {}),
  addedTime,
});

export const useMatchDetailStore = create<MatchDetailState>()(
  persist(
    (set, get) => ({
    matchId: null,
    match: null,
    allPlayers: [],
    events: [],
    lineup: null,
    stats: [],
    loading: true,
    error: null,

    load: async (matchId, seasonId) => {
        const quickSeasonId = seasonId || useSeasonsStore.getState().activeSeason?.id;
        const quickMatch = useMatchesStore.getState().matches.find((m) => m.id === matchId);
        const quickPlayers = usePlayersStore.getState().players;
        const statsState = useStatsStore.getState();
        const quickDetails =
            quickSeasonId &&
            statsState.loadedSeasonId === quickSeasonId &&
            !statsState.statsDirty
                ? statsState.detailedContext?.matchesDetails?.[matchId]
                : undefined;

        if (quickMatch) {
            const quickEvents = (quickDetails?.events ?? []).map(normalizeEvent);
            const quickHasGoals = hasGoalEvent(quickEvents);
            const quickRecalc = quickHasGoals ? countGoals(quickEvents) : undefined;
            const quickResult = quickRecalc ?? quickMatch.result;
            const quickResultDiff =
                quickHasGoals &&
                (!quickMatch.result ||
                    quickMatch.result.home !== quickResult!.home ||
                    quickMatch.result.away !== quickResult!.away);
            const quickShouldComplete =
                quickHasGoals &&
                quickMatch.status === 'scheduled' &&
                parseISO(quickMatch.date) < startOfDay(new Date());
            const quickPatch: Partial<Match> = {
                ...(quickResultDiff ? { result: quickResult } : {}),
                ...(quickShouldComplete ? { status: 'completed' as const } : {}),
            };
            const hydratedQuickMatch =
                quickResultDiff || quickShouldComplete
                    ? { ...quickMatch, ...quickPatch }
                    : quickMatch;

            set({
                matchId,
                match: hydratedQuickMatch,
                allPlayers: quickPlayers,
                events: quickEvents,
                lineup: quickDetails?.lineup ?? null,
                stats: quickDetails?.stats ?? [],
                loading: false,
                error: null,
            });
            // Se tutti i dettagli sono già in memoria e puliti, nessuna attesa aggiuntiva.
            // Aggiorna solo la rosa in background se mancava e riallinea eventuale risultato stantio.
            if (quickDetails) {
                if ((quickResultDiff || quickShouldComplete) && quickSeasonId) {
                    useMatchesStore.getState().patchMatch(matchId, quickPatch);
                    useStatsStore.getState().markStatsDirty(matchId);
                    matchRepository.update(matchId, quickSeasonId, quickPatch)
                        .catch((e) => console.error("Match repair error:", e));
                }
                if (!quickPlayers.length && quickSeasonId) {
                    const currentUser = useAuthStore.getState().user;
                    if (currentUser) {
                        playerRepository.getAll(currentUser.id, quickSeasonId).then((fresh) => {
                            if (get().matchId !== matchId) return;
                            set({ allPlayers: fresh });
                        }).catch(() => {});
                    }
                }
                return;
            }
        } else {
            set(state => ({
                loading: !state.match || state.matchId !== matchId,
                error: null,
                matchId,
                match: state.matchId === matchId ? state.match : null
            }));
        }
        
        try {
            const authState = useAuthStore.getState();
            if (!authState.isAuthenticated || !authState.user) {
                set({ error: "Accesso negato: devi essere loggato per visualizzare i dettagli.", loading: false });
                return;
            }
            
            const currentUser = authState.user;
            let targetSeasonId = quickSeasonId;
            if (!targetSeasonId) {
                await useSeasonsStore.getState().fetchAll();
                targetSeasonId = useSeasonsStore.getState().activeSeason?.id;
            }

            if (!targetSeasonId) {
                set({ error: "Identificativo stagione mancante.", loading: false });
                return;
            }

            // La partita e' gia' in memoria: il calendario l'ha appena letta e
            // mostrata a schermo, quindi rileggerla da Firestore costa un giro
            // di rete per restituire lo stesso oggetto. Si rilegge solo se non c'e'.
            const inMemoria = quickMatch ?? useMatchesStore.getState().matches.find((m) => m.id === matchId);
            const match = inMemoria ?? (await matchRepository.getById(matchId, targetSeasonId));

            if (!match) {
                set({ error: "Partita non trovata o permessi insufficienti.", loading: false });
                return;
            }

            const rosaInMemoria = usePlayersStore.getState().players;
            const allPlayers = rosaInMemoria.length ? rosaInMemoria : [];

            const [matchEvents, matchLineup, matchStats] = await Promise.all([
                eventRepository.getForMatch(matchId, targetSeasonId, currentUser.id),
                lineupRepository.getForMatch(matchId, targetSeasonId, currentUser.id),
                statsRepository.getForMatch(matchId, targetSeasonId, currentUser.id)
            ]);

            if (get().matchId !== matchId) return;

            if (!rosaInMemoria.length) {
                // Fuori dal percorso di caricamento e senza blocco: una rosa non
                // caricata e' un problema della scheda Formazione, non
                // dell'apertura della partita. Il controllo su matchId evita che
                // una risposta in arrivo sovrascriva la scena di un'altra
                // partita nel frattempo aperta.
                playerRepository.getAll(currentUser.id, targetSeasonId).then((fresh) => {
                    if (get().matchId !== matchId) return;
                    set({ allPlayers: fresh });
                }).catch(() => {});
            }

            // Ricalcola il risultato dagli eventi appena riletti, invece di
            // fidarsi di match.result salvato su Firestore.
            //
            // Il campo persistito puo' essere stantio: l'app lo aggiorna a ogni
            // evento, ma se una scrittura e' fallita, o se la partita e' stata
            // completata (che inizializza result a 0-0), oppure se gli eventi
            // sono stati corretti da un altro dispositivo, quel campo resta
            // indietro. Il sintomo era: gli eventi in cronaca c'erano tutti e
            // corretti, ma il punteggio mostrava 0-0 e il risultato non
            // riparava piu' da solo.
            //
            // Gli eventi sono la fonte di verita: se esistono, il risultato si
            // conta da loro. Se NON esistono eventi, si lascia il risultato
            // salvato: una partita con il risultato impostato a mano e senza
            // eventi registrati deve restare com'e'.
            const eventi = (matchEvents || []).map(normalizeEvent);
            // `haEventi` da solo NON basta per decidere di riscrivere il
            // risultato: un'ammonizione, una sostituzione o un gol di recupero
            // non sono gol. Con una partita il cui risultato e' stato inserito
            // a mano e un solo cartellino giallo, `haEventi` era vero e il
            // risultato veniva ricalcolato a 0-0, cancellando il punteggio
            // digitato. La riscrittura parte solo se ci sono eventi che
            // incidono sui gol.
            const eventiConGol = hasGoalEvent(eventi);
            const ricalcolato = countGoals(eventi);
            const resultFinale = eventiConGol
                ? { home: ricalcolato.home, away: ricalcolato.away }
                : match.result;

            set({
                match: { ...match, result: resultFinale },
                allPlayers,
                events: eventi,
                lineup: matchLineup || null,
                stats: matchStats || [],
                loading: false,
                error: null
            });

            if (eventiConGol) {
                const salvato = match.result;
                const diversoDaSalvato = !salvato || salvato.home !== resultFinale!.home || salvato.away !== resultFinale!.away;

                const partitaGiaPassata = parseISO(match.date) < startOfDay(new Date());
                const daCompletare = match.status === 'scheduled' && partitaGiaPassata;

                if (diversoDaSalvato || daCompletare) {
                    const repairPatch: Partial<Match> = {
                        ...(diversoDaSalvato ? { result: resultFinale } : {}),
                        ...(daCompletare ? { status: 'completed' as const } : {}),
                    };
                    useMatchesStore.getState().patchMatch(matchId, repairPatch);
                    useStatsStore.getState().markStatsDirty(matchId);
                    matchRepository.update(matchId, targetSeasonId, repairPatch)
                        .catch((e) => console.error("Match repair error:", e));
                }
            }
        } catch (e: any) {
            console.error("Match load error:", e);
            set({ 
                error: e.message || "Errore durante il recupero dei dati.", 
                loading: false 
            });
        }
    },

    syncAndPersistMinutes: async () => {
        const { match, lineup, events, matchId, allPlayers, stats: previousStats } = get();
        const user = useAuthStore.getState().user;
        if (!match || !matchId || !user) return;

        // Punto unico di invalidazione degli aggregati: ogni percorso che
        // cambia eventi, formazione o statistiche passa di qui (tranne
        // updateMatch, che segnala a parte).
        useStatsStore.getState().markStatsDirty(matchId);

        const duration = match.duration || 90;
        const pitchManTeam = match.isHome ? 'home' : 'away';
        const teamEvents = sortMatchEvents(events.filter(e => e.team === pitchManTeam));

        const starterIds = new Set<string>(
            (lineup?.starters ?? [])
                .map(p => (typeof p === 'string' ? p : p.playerId))
                .filter((id): id is string => Boolean(id) && id !== 'none')
        );
        const subIds = (lineup?.substitutes ?? [])
            .map(p => (typeof p === 'string' ? p : p.playerId))
            .filter((id): id is string => Boolean(id) && id !== 'none');

        const candidatePlayerIds = new Set<string>();
        for (const p of allPlayers) {
            if (p.id && p.id !== 'none') candidatePlayerIds.add(p.id);
        }
        for (const id of starterIds) candidatePlayerIds.add(id);
        for (const id of subIds) candidatePlayerIds.add(id);
        for (const e of teamEvents) {
            if (e.playerId && e.playerId !== 'none') candidatePlayerIds.add(e.playerId);
            if (e.assistPlayerId && e.assistPlayerId !== 'none') candidatePlayerIds.add(e.assistPlayerId);
            if (e.subOutPlayerId && e.subOutPlayerId !== 'none') candidatePlayerIds.add(e.subOutPlayerId);
        }
        for (const s of previousStats) {
            if (s.playerId && s.playerId !== 'none') candidatePlayerIds.add(s.playerId);
        }

        const stoppageActive = stoppagePeriodsActive(match);

        const newStats: PlayerMatchStats[] = Array.from(candidatePlayerIds).map(playerId => {
            const yellowCards = teamEvents.filter(e => e.type === 'yellow_card' && e.playerId === playerId).length;
            const redCards = teamEvents.filter(e => e.type === 'red_card' && e.playerId === playerId).length;
            const goals = teamEvents.filter(e => e.type === 'goal' && e.playerId === playerId).length;
            const assists = teamEvents.filter(e => e.type === 'goal' && e.assistPlayerId === playerId).length;
            // Nota: own_goal NON viene conteggiato come gol del giocatore

            const isStarter = starterIds.has(playerId);

            // Modello dei minuti in src/lib/player-minutes.ts: il recupero NON
            // conta e NON esiste piu' il "minuto forzato a 1".
            // computeMinutesPlayed restituisce 0 se !isStarter && !subIn.
            const minutesPlayed = lineup
                ? computeMinutesPlayed({
                    duration,
                    stoppageActive,
                    isStarter,
                    events: teamEvents,
                    playerId,
                })
                : 0;

            return { matchId, playerId, minutesPlayed, goals, assists, yellowCards, redCards, teamOwnerId: user.id };
        }).filter(s => s.minutesPlayed > 0 || s.goals > 0 || s.assists > 0 || s.yellowCards > 0 || s.redCards > 0);

        set({ stats: newStats });

        useStatsStore.getState().markStatsDirty(matchId);

        // Diff sui giocatori: scrive su Firestore solo chi ha cambiato almeno un valore.
        const prevByPlayer = new Map(previousStats.map((s) => [s.playerId, s]));
        const newByPlayer = new Map(newStats.map((s) => [s.playerId, s]));
        const changedStats: PlayerMatchStats[] = newStats.filter((stat) => {
            const prev = prevByPlayer.get(stat.playerId);
            if (!prev) return true;
            return (
                prev.minutesPlayed !== stat.minutesPlayed ||
                prev.goals !== stat.goals ||
                prev.assists !== stat.assists ||
                prev.yellowCards !== stat.yellowCards ||
                prev.redCards !== stat.redCards
            );
        });

        // Se un giocatore aveva statistiche non nulle e ora e' sceso a 0
        // (es. evento eliminato o formazione cambiata), azzeriamo il documento
        // su Firestore per evitare residui stantii.
        for (const prev of previousStats) {
            if (newByPlayer.has(prev.playerId)) continue;
            const hadNonZero =
                (prev.minutesPlayed ?? 0) > 0 ||
                (prev.goals ?? 0) > 0 ||
                (prev.assists ?? 0) > 0 ||
                (prev.yellowCards ?? 0) > 0 ||
                (prev.redCards ?? 0) > 0;
            if (!hadNonZero) continue;
            changedStats.push({
                matchId,
                playerId: prev.playerId,
                minutesPlayed: 0,
                goals: 0,
                assists: 0,
                yellowCards: 0,
                redCards: 0,
                teamOwnerId: user.id,
            });
        }

        if (changedStats.length > 0) {
            await Promise.all(
                changedStats.map(stat =>
                    statsRepository.upsert(matchId, match.seasonId, stat.playerId, stat, user.id)
                )
            );
        }
    },

    saveAllStats: async (newStats) => {
        const { matchId, match } = get();
        const user = useAuthStore.getState().user;
        if (!matchId || !match || !user) return;

        useStatsStore.getState().markStatsDirty(matchId);

        set({ stats: newStats });

        if (isOffline()) {
          for (const stat of newStats) {
            await enqueueMutation({
              collection: 'playerMatchStats',
              docId: stat.playerId,
              action: 'upsert',
              seasonId: match.seasonId,
              matchId,
              playerId: stat.playerId,
              payload: stat,
            });
          }
          return;
        }

        await Promise.all(
            newStats.map(stat =>
                statsRepository.upsert(matchId, match.seasonId, stat.playerId, stat, user.id)
            )
        );
    },

    addEvent: async (eventData) => {
        const { matchId, match, events: currentEvents } = get();
        const user = useAuthStore.getState().user;
        if (!matchId || !match || !user) return;

        useStatsStore.getState().markStatsDirty(matchId);

        const normalizedPayload: Omit<MatchEvent, 'id'> = {
            ...eventData,
            matchId,
            minute: typeof eventData.minute === 'number' ? eventData.minute : null,
        };

        const tempId = `temp-${Date.now()}-${tempCounter++}`;
        const newEvent: MatchEvent = { ...normalizedPayload, id: tempId };
        const updatedEvents = sortMatchEvents([...currentEvents, newEvent]);

        const nextResult = deriveResultFromEvents(currentEvents, updatedEvents, match.result);
        const addedTime = deriveAddedTime(updatedEvents);
        const matchPatch = buildMatchSyncPatch(nextResult, addedTime);
        const updatedMatch = { ...match, ...matchPatch };

        set({ events: updatedEvents, match: updatedMatch });
        useMatchesStore.getState().patchMatch(matchId, matchPatch);

        if (isOffline()) {
          await enqueueMutation({
            collection: 'matchEvents',
            docId: tempId,
            action: 'add',
            payload: { ...normalizedPayload, teamOwnerId: user.id },
            userId: user.id,
            seasonId: match.seasonId,
            matchId,
          });
          return;
        }

        try {
            const savedEvent = normalizeEvent(
                await eventRepository.add(normalizedPayload, match.seasonId, user.id)
            );
            set(state => ({
                events: sortMatchEvents(state.events.map(e => e.id === tempId ? savedEvent : e))
            }));
            const latestEvents = get().events;
            const latestMatch = get().match ?? updatedMatch;
            const finalResult = deriveResultFromEvents(currentEvents, latestEvents, latestMatch.result);
            const finalAddedTime = deriveAddedTime(latestEvents);
            const finalPatch = buildMatchSyncPatch(finalResult, finalAddedTime);
            set({ match: { ...latestMatch, ...finalPatch } });
            useMatchesStore.getState().patchMatch(matchId, finalPatch);
            await matchRepository.update(matchId, match.seasonId, finalPatch);
        } catch (e) {
            console.error("Errore nel salvataggio dell'evento:", e);
        }

        await get().syncAndPersistMinutes();
    },

    addEvents: async (eventsData) => {
        const { matchId, match, events: currentEvents } = get();
        const user = useAuthStore.getState().user;
        if (!matchId || !match || !user || eventsData.length === 0) return;

        useStatsStore.getState().markStatsDirty(matchId);

        const normalizedBatch: Omit<MatchEvent, 'id'>[] = eventsData.map((data) => ({
            ...data,
            matchId,
            minute: typeof data.minute === 'number' ? data.minute : null,
        }));

        const tempIds: string[] = [];
        const tempEvents: MatchEvent[] = normalizedBatch.map((data) => {
            const tempId = `temp-${Date.now()}-${tempCounter++}`;
            tempIds.push(tempId);
            return { ...data, id: tempId };
        });

        const optimisticEvents = sortMatchEvents([...currentEvents, ...tempEvents]);
        const optimisticResult = deriveResultFromEvents(currentEvents, optimisticEvents, match.result);
        const optimisticAddedTime = deriveAddedTime(optimisticEvents);
        const optimisticPatch = buildMatchSyncPatch(optimisticResult, optimisticAddedTime);
        const optimisticMatch = { ...match, ...optimisticPatch };

        set({ events: optimisticEvents, match: optimisticMatch });
        useMatchesStore.getState().patchMatch(matchId, optimisticPatch);

        if (isOffline()) {
            for (let i = 0; i < normalizedBatch.length; i++) {
                await enqueueMutation({
                    collection: 'matchEvents',
                    docId: tempIds[i],
                    action: 'add',
                    payload: { ...normalizedBatch[i], teamOwnerId: user.id },
                    userId: user.id,
                    seasonId: match.seasonId,
                    matchId,
                });
            }
            return;
        }

        try {
            const salvati = (
                await Promise.all(
                    normalizedBatch.map((data) =>
                        eventRepository.add(data, match.seasonId, user.id),
                    ),
                )
            ).map(normalizeEvent);

            set((state) => ({
                events: sortMatchEvents(
                    state.events.map((e) => {
                        const idx = tempIds.indexOf(e.id);
                        return idx >= 0 ? salvati[idx] : e;
                    }),
                ),
            }));

            const latestEvents = get().events;
            const latestMatch = get().match ?? optimisticMatch;
            const finalResult = deriveResultFromEvents(currentEvents, latestEvents, latestMatch.result);
            const finalAddedTime = deriveAddedTime(latestEvents);
            const finalPatch = buildMatchSyncPatch(finalResult, finalAddedTime);

            set({ match: { ...latestMatch, ...finalPatch } });
            useMatchesStore.getState().patchMatch(matchId, finalPatch);

            await matchRepository.update(matchId, match.seasonId, finalPatch);
        } catch (e) {
            console.error("Errore nel salvataggio degli eventi:", e);
        }

        await get().syncAndPersistMinutes();
    },

    updateEvent: async (eventId, eventData) => {
        const { matchId, match, events: currentEvents } = get();
        const user = useAuthStore.getState().user;
        if (!matchId || !match || !user) return;

        useStatsStore.getState().markStatsDirty(matchId);

        const normalizedUpdate: Partial<Omit<MatchEvent, 'id' | 'matchId'>> = {
            ...eventData,
            ...('minute' in eventData
                ? { minute: typeof eventData.minute === 'number' ? eventData.minute : null }
                : {}),
        };

        const updatedEvents = sortMatchEvents(
            currentEvents.map(e =>
                e.id === eventId ? normalizeEvent({ ...e, ...normalizedUpdate }) : e
            )
        );

        const nextResult = deriveResultFromEvents(currentEvents, updatedEvents, match.result);
        const addedTime = deriveAddedTime(updatedEvents);
        const matchPatch = buildMatchSyncPatch(nextResult, addedTime);
        const updatedMatch = { ...match, ...matchPatch };

        set({ events: updatedEvents, match: updatedMatch });
        useMatchesStore.getState().patchMatch(matchId, matchPatch);

        if (isOffline()) {
          await enqueueMutation({
            collection: 'matchEvents',
            docId: eventId,
            action: 'update',
            payload: normalizedUpdate,
            userId: user.id,
            seasonId: match.seasonId,
            matchId,
          });
          return;
        }

        try {
            await eventRepository.update(eventId, matchId, match.seasonId, normalizedUpdate);
            const latestEvents = get().events;
            const latestMatch = get().match ?? updatedMatch;
            const finalResult = deriveResultFromEvents(currentEvents, latestEvents, latestMatch.result);
            const finalAddedTime = deriveAddedTime(latestEvents);
            const finalPatch = buildMatchSyncPatch(finalResult, finalAddedTime);
            set({ match: { ...latestMatch, ...finalPatch } });
            useMatchesStore.getState().patchMatch(matchId, finalPatch);
            await matchRepository.update(matchId, match.seasonId, finalPatch);
        } catch (e) {
            console.error("Errore nell'aggiornamento dell'evento:", e);
        }
        await get().syncAndPersistMinutes();
    },

    deleteEvent: async (eventId) => {
        const { matchId, match, events: currentEvents } = get();
        const user = useAuthStore.getState().user;
        if (!matchId || !match || !user) return;

        useStatsStore.getState().markStatsDirty(matchId);

        const updatedEvents = currentEvents.filter(e => e.id !== eventId);
        const nextResult = deriveResultFromEvents(currentEvents, updatedEvents, match.result);
        const addedTime = deriveAddedTime(updatedEvents);
        const matchPatch = buildMatchSyncPatch(nextResult, addedTime);
        const updatedMatch = { ...match, ...matchPatch };

        set({ events: updatedEvents, match: updatedMatch });
        useMatchesStore.getState().patchMatch(matchId, matchPatch);

        if (isOffline()) {
          await enqueueMutation({
            collection: 'matchEvents',
            docId: eventId,
            action: 'delete',
            payload: {},
            userId: user.id,
            seasonId: match.seasonId,
            matchId,
          });
          return;
        }

        try {
            await eventRepository.delete(eventId, matchId, match.seasonId);
            const latestEvents = get().events;
            const latestMatch = get().match ?? updatedMatch;
            const finalResult = deriveResultFromEvents(currentEvents, latestEvents, latestMatch.result);
            const finalAddedTime = deriveAddedTime(latestEvents);
            const finalPatch = buildMatchSyncPatch(finalResult, finalAddedTime);
            set({ match: { ...latestMatch, ...finalPatch } });
            useMatchesStore.getState().patchMatch(matchId, finalPatch);
            await matchRepository.update(matchId, match.seasonId, finalPatch);
        } catch (e) {
            console.error("Errore nella cancellazione dell'evento:", e);
        }

        await get().syncAndPersistMinutes();
    },
    
    updateMatch: async (data) => {
        const { matchId, match } = get();
        if (!matchId || !match) return;

        useStatsStore.getState().markStatsDirty(matchId);

        let updates: Partial<Match> = { ...data };
        // Se la partita viene segnata come completata ma non c'è un risultato, lo inizializziamo a 0-0
        if (updates.status === 'completed' && !match.result && !updates.result) {
            updates.result = { home: 0, away: 0 };
        }

        const updatedMatch = { ...match, ...updates };
        set({ match: updatedMatch });
        useMatchesStore.getState().patchMatch(matchId, updates);

        if (isOffline()) {
            await enqueueMutation({
                collection: 'matches',
                docId: matchId,
                action: 'update',
                seasonId: match.seasonId,
                payload: updates,
            });
            return;
        }

        await matchRepository.update(matchId, match.seasonId, updates);
        
        if (updates.duration !== undefined || updates.addedTime !== undefined || updates.status === 'completed') {
            await get().syncAndPersistMinutes();
        }
    },

    saveLineup: async (lineupData) => {
        const { matchId, match } = get();
        const user = useAuthStore.getState().user;
        if (!matchId || !match || !user) return;

        // La dashboard mostra la leaderboard, che loadSummaryStats NON
        // ricalcola: ogni scrittura qui la rende stale fino a
        // /statistiche. Si marca il contesto sporco e si lascia il
        // refresh alla dashboard (refreshIfDirty). Viene fatto PRIMA
        // del ramo offline, che pure torna qui senza passare da
        // syncAndPersistMinutes.
        useStatsStore.getState().markStatsDirty(matchId);

        // Optimistic local update (works online and offline)
        set({ lineup: { ...lineupData, matchId } });

        if (isOffline()) {
          // Queue the mutation; it will be flushed when connectivity returns
          await enqueueMutation({
            collection: 'matchLineups',
            docId: matchId,
            action: 'update',
            payload: { ...lineupData, matchId },
            userId: user.id,
            seasonId: match.seasonId,
          });
          return;
        }

        await lineupRepository.save({ ...lineupData, matchId }, match.seasonId, user.id);
        await get().syncAndPersistMinutes();
    }
  }),
  {
    name: 'pitchman-match-detail',
    onRehydrateStorage: () => (state) => {
      if (state && Array.isArray(state.events)) {
        state.events = state.events.map(normalizeEvent);
      }
    },
  }
 )
);
