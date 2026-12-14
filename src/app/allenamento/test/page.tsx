'use client';

import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useTestsStore } from '@/store/useTestsStore';
import { usePlayersStore } from '@/store/usePlayersStore';
import { useSeasonsStore } from '@/store/useSeasonsStore';
import { useAuthStore } from '@/store/useAuthStore';
import type { PhysicalTest } from '@/lib/types';
import { sortResults, formatValue, formatDate } from '@/lib/test-utils';
import { testRepository } from '@/lib/repositories/test-repository';
import { Plus, Activity, Users, Trophy, Save, ArrowLeft, Trash2, Edit3, Timer } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { PhysicalTestDialog } from '@/components/allenamento/physical-test-dialog';
import { TestChartsTab } from '@/components/allenamento/test-charts-tab';
import { TestStopwatchDialog } from '@/components/allenamento/test-stopwatch-dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

type FilterType = 'all' | 'velocita' | 'resistenza';

export default function PhysicalTestsPage() {
  const router = useRouter();
  const { tests, subscribe } = useTestsStore();
  const { players } = usePlayersStore();
  const { activeSeason } = useSeasonsStore();
  const { user } = useAuthStore();

  // Usiamo una ref per subscribe così non è mai una dipendenza instabile del useEffect
  const subscribeRef = useRef(subscribe);
  subscribeRef.current = subscribe;

  useEffect(() => {
    if (!user?.id || !activeSeason?.id) return;
    const unsub = subscribeRef.current(user.id, activeSeason.id);
    return () => { if (typeof unsub === 'function') unsub(); };
  }, [user?.id, activeSeason?.id]);

  const [filter, setFilter] = useState<FilterType>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedTest, setSelectedTest] = useState<PhysicalTest | null>(null);
  const [testToDelete, setTestToDelete] = useState<PhysicalTest | null>(null);
  const [view, setView] = useState<'list' | 'charts'>('list');
  const [stopwatchOpen, setStopwatchOpen] = useState(false);

  const getPlayerName = useCallback((id: string): string => {
    const p = players.find(pl => pl.id === id);
    return p ? `${p.lastName} ${p.firstName}` : '?';
  }, [players]);

  const filteredTests = useMemo(() => {
    return tests
      .filter(t => filter === 'all' || t.type === filter)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [tests, filter]);

  // Raggruppa per name: un'unica riga con badge "N set"
  const groupedTests = useMemo(() => {
    const map = new Map<string, {
      name: string;
      unit: string;
      type: string;
      sets: PhysicalTest[];
      lastTest: PhysicalTest;
    }>();

    for (const t of filteredTests) {
      const key = t.name.trim().toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          name: t.name,
          unit: t.unit,
          type: t.type,
          sets: [],
          lastTest: t,
        });
      }
      const entry = map.get(key)!;
      entry.sets.push(t);
      if (t.date > entry.lastTest.date) entry.lastTest = t;
    }

    // ordina sets di ciascun gruppo per data crescente (SET 1, SET 2, ...)
    for (const entry of map.values()) {
      entry.sets.sort((a, b) => a.date.localeCompare(b.date));
    }

    return Array.from(map.values()).sort((a, b) => b.lastTest.date.localeCompare(a.lastTest.date));
  }, [filteredTests]);

  const getTopResult = useCallback((test: PhysicalTest): { playerName: string; value: number } | null => {
    if (test.results.length === 0) return null;
    const sorted = sortResults(
      test.results.map(r => ({ playerId: r.playerId, value: r.value })),
      test.unit,
      getPlayerName
    );
    if (sorted.length === 0) return null;
    return { playerName: getPlayerName(sorted[0].playerId), value: sorted[0].value };
  }, [getPlayerName]);

  const handleTestCreated = useCallback((_id: string) => {
    setDialogOpen(false);
    setEditMode(false);
  }, []);

  const handleDeleteTest = async () => {
    if (!testToDelete || !user || !activeSeason) return;
    const testId = testToDelete.id;
    setTestToDelete(null);

    setTimeout(async () => {
      try {
        await testRepository.deleteTest(testId, activeSeason.id);
        // Forza pulizia pointer-events per bug Radix (come in rosa)
        document.body.style.pointerEvents = "";
      } catch (error) {
        console.error("Errore durante l'eliminazione del test:", error);
      }
    }, 200);
  };

  return (
    <div className="space-y-4 pb-24">
      <PageHeader title="Test Fisici">
        {editMode ? (
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setEditMode(false)}
              className="h-9 w-9 rounded-full bg-primary dark:bg-brand-green text-white dark:text-black shadow-sm hover:opacity-90 transition-all"
              title="Conferma"
            >
              <Save className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setEditMode(true)}
              className="h-9 w-9 rounded-full bg-primary/10 dark:bg-brand-green/10 text-primary dark:text-brand-green hover:bg-primary/20 dark:hover:bg-brand-green/20"
              title="Modifica"
            >
              <Edit3 className="h-4 w-4" />
            </Button>
            {/* Stile copiato dal bottone "Esercizi"/"Test" della pagina
                Allenamento: ghost, sfondo tenue, bordo, testo grigio che
                diventa verde all'hover e icona che scala. Prima usava lo stile
                pieno di default, che in questa schermata non esiste da
                nessun'altra parte e risultava un tasto diverso dal resto. */}
            <Button
              variant="ghost"
              onClick={() => setStopwatchOpen(true)}
              className="h-10 px-3 rounded-xl bg-muted/30 dark:bg-white/5 border border-border/50 dark:border-brand-green/10 hover:bg-muted dark:hover:bg-brand-green/10 flex items-center justify-center gap-2 group transition-all active:scale-95"
            >
              <Timer className="h-4 w-4 text-primary dark:text-brand-green group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-black uppercase tracking-tighter text-muted-foreground group-hover:text-foreground dark:group-hover:text-white transition-colors">
                Cronometro
              </span>
            </Button>
            <Button
              variant="ghost"
              onClick={() => { setSelectedTest(null); setDialogOpen(true); }}
              className="h-10 px-3 rounded-xl bg-muted/30 dark:bg-white/5 border border-border/50 dark:border-brand-green/10 hover:bg-muted dark:hover:bg-brand-green/10 flex items-center justify-center gap-2 group transition-all active:scale-95"
            >
              <Plus className="h-4 w-4 text-primary dark:text-brand-green group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-black uppercase tracking-tighter text-muted-foreground group-hover:text-foreground dark:group-hover:text-white transition-colors">
                Nuovo Test
              </span>
            </Button>
          </div>
        )}
      </PageHeader>

      {/* Selettore vista: Test / Grafici */}
      <div className="flex bg-muted/50 rounded-full p-0.5 w-fit">
        {(['list', 'charts'] as const).map(v => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={
              'px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest transition-all ' +
              (view === v
                ? 'bg-background dark:bg-black border border-primary dark:border-brand-green text-foreground'
                : 'text-muted-foreground dark:text-muted-foreground/50')
            }
          >
            {v === 'list' ? 'Test' : 'Grafici'}
          </button>
        ))}
      </div>

      {view === 'list' ? (
      <>
      {/* Filter — SEMPRE visibile (anche se la categoria selezionata è vuota) */}
      <div className="flex bg-muted/50 rounded-full p-0.5 w-fit">
        {(['all', 'velocita', 'resistenza'] as FilterType[]).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={
              'px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest transition-all ' +
              (filter === f
                ? 'bg-background dark:bg-black border border-primary dark:border-brand-green text-foreground'
                : 'text-muted-foreground dark:text-muted-foreground/50')
            }
          >
            {f === 'all' ? 'Tutti' : f === 'velocita' ? 'Velocità' : 'Resistenza'}
          </button>
        ))}
      </div>

      {filteredTests.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Activity className="h-12 text-muted-foreground/30 mb-4" />
          <p className="text-sm font-black uppercase text-muted-foreground/60">
            Nessun test registrato
          </p>
          <p className="text-[10px] font-bold uppercase mt-1 text-muted-foreground/40">
            Registra il primo test fisico della stagione
          </p>
          <Button
            onClick={() => { setSelectedTest(null); setDialogOpen(true); }}
            className="mt-6 h-11 text-[10px] font-black uppercase rounded-xl"
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Crea il tuo primo test
          </Button>
        </div>
      ) : (
        <>
          {/* Test cards: una riga per name con badge "N set" */}
          <div className="space-y-2.5">
            {groupedTests.map(group => {
              const topResult = getTopResult(group.lastTest);
              const setsCount = group.sets.length;
              return (
                <div
                  key={group.name}
                  className="rounded-2xl border border-border dark:border-brand-green/20 bg-muted/10 dark:bg-card/5 overflow-hidden transition-all"
                >
                  <button
                    type="button"
                    onClick={() => { if (!editMode) router.push(`/allenamento/test/${group.lastTest.id}`); }}
                    disabled={editMode}
                    className="w-full text-left disabled:cursor-default"
                  >
                    <div className="flex items-center gap-3 px-4 py-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold truncate">{group.name}</p>
                          {setsCount > 1 && (
                            <span className="shrink-0 text-[8px] font-black uppercase px-1.5 py-0.5 rounded-full bg-primary/15 dark:bg-brand-green/15 text-foreground dark:text-white border border-primary/30 dark:border-brand-green/30 tracking-widest">
                              {setsCount} set
                            </span>
                          )}
                        </div>
                        <p className="text-[9px] text-muted-foreground/50 uppercase mt-0.5">
                          {formatDate(group.lastTest.date)} · {group.type === 'velocita' ? 'Velocità' : group.type === 'resistenza' ? 'Resistenza' : group.type}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 text-[9px] font-black text-muted-foreground/50 shrink-0">
                        <Users className="h-3 w-3" />
                        {group.lastTest.results.length}
                      </div>
                    </div>

                    {topResult && (
                      <div className="flex items-center gap-2 px-4 pb-3">
                        <Trophy className="h-3 w-3 text-yellow-500 shrink-0" />
                        <span className="text-[9px] font-bold text-muted-foreground/70 truncate">
                          Migliore: <span className="text-yellow-500">{topResult.playerName}</span>
                        </span>
                        <span className="text-[10px] font-black text-foreground ml-auto shrink-0">
                          {formatValue(topResult.value, group.unit)}
                        </span>
                      </div>
                    )}
                  </button>

                  {editMode && (
                    <div className="flex items-center gap-2 px-4 py-2.5 border-t border-border dark:border-brand-green/10 bg-muted/20 dark:bg-card/10">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => { setSelectedTest(group.lastTest); setDialogOpen(true); }}
                        className="h-8 text-[9px] font-black uppercase rounded-lg text-foreground dark:text-white hover:bg-primary/10 dark:hover:bg-brand-green/10"
                      >
                        <Edit3 className="mr-1.5 h-3 w-3" /> Modifica
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setTestToDelete(group.lastTest)}
                        className="h-8 text-[9px] font-black uppercase rounded-lg text-red-500 hover:bg-red-500/10 ml-auto"
                      >
                        <Trash2 className="mr-1.5 h-3 w-3" /> Elimina
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      <PhysicalTestDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCreated={handleTestCreated}
        players={players}
        test={selectedTest}
      />

      <AlertDialog open={!!testToDelete} onOpenChange={(open) => !open && setTestToDelete(null)}>
        <AlertDialogContent className="max-w-[90vw] md:max-w-md rounded-3xl bg-card dark:bg-black border border-border dark:border-brand-green/30 text-foreground p-6 shadow-lg">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground dark:text-white font-black uppercase text-lg tracking-tight">Rimuovi Test</AlertDialogTitle>
            <AlertDialogDescription className="text-sm font-medium leading-relaxed text-muted-foreground">
              Vuoi eliminare definitivamente <strong className="text-foreground dark:text-white">{testToDelete?.name}</strong>?
              Questa azione è irreversibile.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row justify-end gap-3 mt-4">
            <AlertDialogCancel className="mt-0 text-[11px] font-bold uppercase rounded-xl flex-1 h-11 border-border dark:border-brand-green/30 text-foreground dark:text-white hover:bg-muted dark:hover:bg-black/40">
              Annulla
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteTest} className="bg-destructive hover:bg-destructive/90 text-[11px] text-destructive-foreground font-bold uppercase rounded-xl flex-1 h-11 border-none shadow-sm dark:shadow-[0_0_15px_rgba(248,113,113,0.3)]">
              Elimina
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      </>
      ) : (
        <TestChartsTab tests={tests} players={players} />
      )}
      <TestStopwatchDialog
        open={stopwatchOpen}
        onOpenChange={setStopwatchOpen}
        players={players}
        existingTests={tests}
        onSaved={(id) => {
          setStopwatchOpen(false);
          router.push(`/allenamento/test/${id}`);
        }}
      />
    </div>
  );
}
