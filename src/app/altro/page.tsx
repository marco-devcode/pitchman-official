"use client";

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { authHeaders } from "@/lib/api-client";
import { StaffPanel } from "@/components/season/staff-panel";
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Download, Moon, Sun, Plus, CheckCircle2, History, AlertTriangle, RefreshCw, User, Trash2, Clock, Loader2, Bell, Shield, ChevronRight, Shirt, Share2, Copy, Pencil, BarChart3, FileText, Upload } from 'lucide-react';
import { processTeamLogoFile } from '@/lib/team-logo';
import { PiTrafficCone } from "react-icons/pi";
import { useToast } from '@/hooks/use-toast';
import { playerRepository } from '@/lib/repositories/player-repository';
import { matchRepository } from '@/lib/repositories/match-repository';
import { trainingRepository } from '@/lib/repositories/training-repository';
import { testRepository } from '@/lib/repositories/test-repository';
import {
  buildCsvFilename,
  buildMatchesCsv,
  buildPhysicalTestsCsv,
  buildPlayersCsv,
  buildTrainingsCsv,
  type CsvExportScope,
} from '@/lib/csv-export';
import { GiSoccerBall } from "react-icons/gi";
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeColorDialog } from '@/components/theme/theme-color-panel';
import { AccountProfileDialog } from '@/components/altro/account-profile-dialog';
import { NotificationsSettingsDialog } from '@/components/altro/notifications-settings-dialog';
import { PrivacyDataDialog } from '@/components/altro/privacy-data-dialog';
import { useSeasonsStore } from '@/store/useSeasonsStore';
import { useMatchesStore } from '@/store/useMatchesStore';
import { usePlayersStore } from '@/store/usePlayersStore';
import { useStatsStore } from '@/store/useStatsStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { MATCH_FILTERS, type FilterType } from '@/lib/aggregators/filter';
import { parseError } from '@/lib/error-utils';
import { useRouter } from 'next/navigation';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export default function AltroPage() {
  const [isAddingSeason, setIsAddingSeason] = useState(false);
  const [isDeletingSeason, setIsDeletingSeason] = useState(false);
  const [exportingScope, setExportingScope] = useState<CsvExportScope | null>(null);
  const isExporting = exportingScope !== null;
  const [isResetting, setIsResetting] = useState(false);
  const [newSeasonName, setNewSeasonName] = useState('');
  const [seasonToDelete, setSeasonToDelete] = useState<{ id: string, name: string } | null>(null);
  const [seasonToRename, setSeasonToRename] = useState<{ id: string, name: string } | null>(null);
  const [renamedName, setRenamedName] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);

  // Dialog states
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isSquadraOpen, setIsSquadraOpen] = useState(false);

  // Dialog "Condividi stagione": il codice mostrato qui e' un INVITO creato dal
  // server, non l'id della stagione. Prima si copiava `season.id`, che funzionava
  // perche' le regole permettevano a chiunque conoscesse l'id di scriversi in
  // `sharedWith`. Con le regole v2 l'id non e' piu' un biglietto d'ingresso: chi
  // lo inserisce riceve "codice non valido", e sembra che il codice sia sbagliato
  // quando invece e' il meccanismo che e' cambiato.
  const [shareCode, setShareCode] = useState<string | null>(null);
  const [shareScadenza, setShareScadenza] = useState<string | null>(null);
  const [shareBusy, setShareBusy] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [isColorsOpen, setIsColorsOpen] = useState(false);
  const [isNotificheOpen, setIsNotificheOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [isJoinDialogOpen, setIsJoinDialogOpen] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [seasonToShare, setSeasonToShare] = useState<any>(null);
  const [isJoining, setIsJoining] = useState(false);

  const { toast } = useToast();
  const router = useRouter();
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const seasons = useSeasonsStore((s) => s.seasons);
  const activeSeason = useSeasonsStore((s) => s.activeSeason);
  const fetchSeasons = useSeasonsStore((s) => s.fetchAll);
  const addSeason = useSeasonsStore((s) => s.addSeason);
  const setActiveSeason = useSeasonsStore((s) => s.setActiveSeason);
  const removeSeason = useSeasonsStore((s) => s.removeSeason);
  const renameSeason = useSeasonsStore((s) => s.renameSeason);
  const joinSeason = useSeasonsStore((s) => s.joinSeason);
  const defaultDuration = useSettingsStore((s) => s.defaultDuration);
  const setDefaultDuration = useSettingsStore((s) => s.setDefaultDuration);
  const sessionsPerWeek = useSettingsStore((s) => s.sessionsPerWeek);
  const setSessionsPerWeek = useSettingsStore((s) => s.setSessionsPerWeek);
  const trainingDays = useSettingsStore((s) => s.trainingDays);
  const setTrainingDays = useSettingsStore((s) => s.setTrainingDays);
  const autoSetPresenceOnGenerate = useSettingsStore((s) => s.autoSetPresenceOnGenerate);
  const setAutoSetPresenceOnGenerate = useSettingsStore((s) => s.setAutoSetPresenceOnGenerate);
  const teamName = useSettingsStore((s) => s.teamName);
  const setTeamName = useSettingsStore((s) => s.setTeamName);
  const teamLogo = useSettingsStore((s) => s.teamLogo);
  const saveSettings = useSettingsStore((s) => s.saveSettings);
  const fetchSettings = useSettingsStore((s) => s.fetchSettings);
  const matchNotificationEnabled = useSettingsStore((s) => s.matchNotificationEnabled);
  const matchNotificationTime = useSettingsStore((s) => s.matchNotificationTime);
  const trainingNotificationEnabled = useSettingsStore((s) => s.trainingNotificationEnabled);
  const trainingNotificationTime = useSettingsStore((s) => s.trainingNotificationTime);
  const statsDefaultFilter = useSettingsStore((s) => s.statsDefaultFilter);
  const setStatsDefaultFilter = useSettingsStore((s) => s.setStatsDefaultFilter);
  const applyDefaultFilter = useStatsStore((s) => s.applyDefaultFilter);

  const [localTeamName, setLocalTeamName] = useState('');
  const [localTeamLogo, setLocalTeamLogo] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [localDefaultDuration, setLocalDefaultDuration] = useState(90);
  const [localTrainingDays, setLocalTrainingDays] = useState<number[]>([]);
  const [localAutoSetPresenceOnGenerate, setLocalAutoSetPresenceOnGenerate] = useState(false);
  const [localMatchNotificationEnabled, setLocalMatchNotificationEnabled] = useState(false);
  const [localMatchNotificationTime, setLocalMatchNotificationTime] = useState('20:00');
  const [localTrainingNotificationEnabled, setLocalTrainingNotificationEnabled] = useState(false);
  const [localTrainingNotificationTime, setLocalTrainingNotificationTime] = useState('20:00');
  const [localStatsDefaultFilter, setLocalStatsDefaultFilter] = useState<FilterType>('all');

  useEffect(() => {
    if (isSquadraOpen) {
      setLocalTeamName(teamName);
      setLocalTeamLogo(teamLogo ?? '');
      setLocalDefaultDuration(defaultDuration);
      setLocalTrainingDays(trainingDays);
      setLocalAutoSetPresenceOnGenerate(autoSetPresenceOnGenerate);
      setLocalStatsDefaultFilter(statsDefaultFilter ?? 'all');
    }
  }, [isSquadraOpen, teamName, teamLogo, defaultDuration, trainingDays, autoSetPresenceOnGenerate, statsDefaultFilter]);

  useEffect(() => {
    if (isNotificheOpen) {
      setLocalMatchNotificationEnabled(matchNotificationEnabled || false);
      setLocalMatchNotificationTime(matchNotificationTime || '20:00');
      setLocalTrainingNotificationEnabled(trainingNotificationEnabled || false);
      setLocalTrainingNotificationTime(trainingNotificationTime || '20:00');
    }
  }, [isNotificheOpen, matchNotificationEnabled, matchNotificationTime, trainingNotificationEnabled, trainingNotificationTime]);

  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const handleSaveSettings = async () => {
    if (!user) return;
    setStatsDefaultFilter(localStatsDefaultFilter);
    await saveSettings(user.id, {
      teamName: localTeamName,
      teamLogo: localTeamLogo,
      defaultDuration: localDefaultDuration,
      trainingDays: localTrainingDays,
      sessionsPerWeek: localTrainingDays.length,
      autoSetPresenceOnGenerate: localAutoSetPresenceOnGenerate,
      statsDefaultFilter: localStatsDefaultFilter
    });
    // La preferenza appena salvata deve avere effetto subito, senza ricaricare la pagina
    applyDefaultFilter();
    setIsSquadraOpen(false);
    toast({ title: "Impostazioni Salvate", description: "Le modifiche alla squadra sono state applicate." });
  };

  const handleSaveNotifications = async () => {
    if (!user) return;
    await saveSettings(user.id, {
      matchNotificationEnabled: localMatchNotificationEnabled,
      matchNotificationTime: localMatchNotificationTime,
      trainingNotificationEnabled: localTrainingNotificationEnabled,
      trainingNotificationTime: localTrainingNotificationTime
    });
    setIsNotificheOpen(false);
    toast({ title: "Notifiche Salvate", description: "Le preferenze di notifica sono state applicate." });
  };
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    fetchSeasons();
    if (user) {
      fetchSettings(user.id);
    }
  }, [fetchSeasons, user, fetchSettings]);

  const handleAddSeason = async () => {
    if (!newSeasonName.trim() || isAddingSeason) return;
    setIsAddingSeason(true);
    try {
      // Normalize: trim and check for duplicates client-side too
      const normalizedName = newSeasonName.trim();
      const duplicate = seasons.find(s => s.name.toLowerCase() === normalizedName.toLowerCase());
      if (duplicate) {
        toast({ title: "Stagione esistente", description: `La stagione "${normalizedName}" esiste già. Selezionala dall'elenco.` });
        setIsAddingSeason(false);
        return;
      }
      const newSeason = await addSeason(normalizedName);
      setNewSeasonName('');
      // Attiva la nuova stagione e redirect alla home
      if (newSeason?.id) {
        await setActiveSeason(newSeason.id);
        router.push('/');
      }
    } catch (error) {
      toast({ variant: "destructive", title: "Errore", description: "Impossibile creare la stagione." });
    } finally {
      setIsAddingSeason(false);
    }
  };

  const handleRenameSeason = async () => {
    if (!seasonToRename || !renamedName.trim()) return;
    setIsRenaming(true);
    try {
      await renameSeason(seasonToRename.id, renamedName.trim());
      setSeasonToRename(null);
      setRenamedName('');
      toast({ title: "Stagione Rinomata", description: "Il nome è stato aggiornato correttamente." });
    } catch (e) {
      toast({ variant: "destructive", title: "Errore", description: "Impossibile rinominare la stagione." });
    } finally {
      setIsRenaming(false);
    }
  };

  const handleSwitchSeason = async (id: string) => {
    const previousActiveId = activeSeason?.id;
    try {
      await setActiveSeason(id);
      // Redirect to home to "restart" the app with new active season
      router.push('/');
    } catch (err) {
      // Rollback on failure: re-activate previous season in store
      if (previousActiveId) {
        const sortedSeasons = seasons.map(s => ({ ...s, isActive: s.id === previousActiveId }));
        const prevActive = sortedSeasons.find(s => s.id === previousActiveId) || null;
        useSeasonsStore.setState({ seasons: sortedSeasons, activeSeason: prevActive });
      }
      toast({ variant: "destructive", title: "Errore", description: "Impossibile cambiare stagione." });
    }
  };

  const handleJoinSeason = async () => {
    if (!joinCode.trim()) return;
    setIsJoining(true);
    try {
      await joinSeason(joinCode.trim());
      toast({ title: "Stagione Unita!", description: "Ora puoi collaborare su questa stagione." });
      setJoinCode('');
      setIsJoinDialogOpen(false);
    } catch (error: any) {
      // error.message grezzo mostrava "Missing or insufficient permissions."
      // Passa da parseError: il messaggio e' gia' in italiano e diagnostico,
      // e vuol sapere QUALE problema e', non solo che qualcosa e' fallito.
      console.error("[join] errore:", error);
      const parsed = parseError(error);
      toast({ variant: "destructive", title: "Errore", description: parsed.message });
    } finally {
      setIsJoining(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copiato!", description: "Codice stagione copiato negli appunti." });
  };


  /**
   * Crea un codice invito per la stagione da condividere.
   *
   * Un codice per volta, una persona per codice, sette giorni. Non si riusa
   * l'id della stagione perche' l'id non e' revocabile: chi lo ha puo' usarlo
   * finche' la stagione esiste. Un invito si puo' revocare, e questo e' il punto.
   */
  const creaCodiceInvito = async (seasonId: string) => {
    setShareBusy(true);
    setShareError(null);
    try {
      const res = await fetch(`/api/seasons/${encodeURIComponent(seasonId)}/invites`, {
        method: 'POST',
        headers: await authHeaders(),
        body: JSON.stringify({ role: 'staff' }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setShareError(body?.error?.message ?? 'Non riesco a creare il codice.');
        return;
      }
      setShareCode(body.code);
      setShareScadenza(body.expiresAt ?? null);
    } catch (e) {
      setShareError(e instanceof Error ? e.message : 'Errore di rete.');
    } finally {
      setShareBusy(false);
    }
  };

  const handleDeleteSeason = async () => {
    if (!seasonToDelete) return;
    const id = seasonToDelete.id;
    const name = seasonToDelete.name;
    // Close both dialogs immediately
    setSeasonToDelete(null);
    setIsSquadraOpen(false);
    setIsDeletingSeason(true);
    try {
      await removeSeason(id);
      toast({ title: "Stagione Eliminata", description: `La stagione "${name}" è stata eliminata.` });
      // Redirect to home to "restart" the app with fresh state
      router.push('/');
    } catch (err: any) {
      toast({ variant: "destructive", title: "Errore", description: err?.message || "Impossibile eliminare la stagione." });
    } finally {
      setIsDeletingSeason(false);
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const downloadCSV = (csvString: string, filename: string) => {
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleExport = async (scope: CsvExportScope = 'all') => {
    if (!user || !activeSeason) {
      toast({
        variant: "destructive",
        title: "Nessuna stagione attiva",
        description: "Seleziona una stagione prima di esportare.",
      });
      return;
    }

    setExportingScope(scope);
    try {
      const needDetailed = scope === 'all' || scope === 'players' || scope === 'matches';
      const needTrainings = scope === 'all' || scope === 'players' || scope === 'trainings';
      const needTests = scope === 'all' || scope === 'tests';

      if (needDetailed) {
        await useStatsStore.getState().loadDetailedStats(activeSeason.id);
      }

      const detailedContext = useStatsStore.getState().loadedSeasonId === activeSeason.id
        ? useStatsStore.getState().detailedContext
        : null;

      const [players, matches, sessions, tests] = await Promise.all([
        scope === 'trainings' || scope === 'players' || scope === 'matches' || scope === 'tests' || scope === 'all'
          ? (detailedContext?.players?.length
              ? Promise.resolve(detailedContext.players)
              : playerRepository.getAll(user.id, activeSeason.id))
          : Promise.resolve([]),
        scope === 'all' || scope === 'matches'
          ? (detailedContext?.matches?.length
              ? Promise.resolve(detailedContext.matches)
              : matchRepository.getAll(user.id, activeSeason.id))
          : Promise.resolve([]),
        needTrainings ? trainingRepository.getAll(activeSeason.id) : Promise.resolve([]),
        needTests ? testRepository.getTestsBySeason(activeSeason.id) : Promise.resolve([]),
      ]);

      const files: Array<{ filename: string; content: string; label: string }> = [];

      if (scope === 'all' || scope === 'players') {
        const csv = buildPlayersCsv({ players, detailedContext, sessions });
        if (csv) {
          files.push({
            filename: buildCsvFilename('rosa', activeSeason.name),
            content: csv,
            label: 'Rosa & Stats',
          });
        }
      }

      if (scope === 'all' || scope === 'matches') {
        const csv = buildMatchesCsv({ matches, detailedContext, players });
        if (csv) {
          files.push({
            filename: buildCsvFilename('partite', activeSeason.name),
            content: csv,
            label: 'Partite',
          });
        }
      }

      if (scope === 'all' || scope === 'trainings') {
        const csv = buildTrainingsCsv({ sessions, totalPlayers: players.length });
        if (csv) {
          files.push({
            filename: buildCsvFilename('allenamenti', activeSeason.name),
            content: csv,
            label: 'Allenamenti',
          });
        }
      }

      if (scope === 'all' || scope === 'tests') {
        const csv = buildPhysicalTestsCsv({ tests, players });
        if (csv) {
          files.push({
            filename: buildCsvFilename('test_fisici', activeSeason.name),
            content: csv,
            label: 'Test Fisici',
          });
        }
      }

      if (files.length === 0) {
        toast({
          title: "Nessun dato da esportare",
          description: "Non ci sono ancora dati registrati per questa sezione.",
        });
        return;
      }

      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        downloadCSV(file.content, file.filename);
        if (i < files.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 250));
        }
      }

      toast({
        title: "Esportazione completata",
        description:
          files.length === 1
            ? `Scaricato ${files[0].label} (pronto per Excel e Google Sheets).`
            : `Scaricati ${files.length} file CSV (${files.map((f) => f.label).join(', ')}).`,
      });
    } catch (error) {
      console.error("CSV export error:", error);
      toast({ variant: "destructive", title: "Esportazione fallita" });
    } finally {
      setExportingScope(null);
    }
  };

  const handleResetSeason = async () => {
    if (!user || !activeSeason) return;
    setIsResetting(true);
    try {
      const players = await playerRepository.getAll(user.id, activeSeason.id);
      const matches = await matchRepository.getAll(user.id, activeSeason.id);

      const deletePromises = [
        ...players.map(p => playerRepository.delete(p.id, activeSeason.id)),
        ...matches.map(m => matchRepository.delete(m.id, activeSeason.id))
      ];

      await Promise.all(deletePromises);

      await Promise.all([
        useMatchesStore.getState().fetchAll(activeSeason.id),
        usePlayersStore.getState().fetchAll(activeSeason.id),
        useStatsStore.getState().loadSummaryStats(activeSeason.id)
      ]);

      toast({
        title: "Stagione Resettata",
        description: `Tutti i dati della stagione ${activeSeason.name} sono stati eliminati.`
      });
      setIsPrivacyOpen(false);
    } catch (e) {
      console.error("Reset error:", e);
      toast({ variant: "destructive", title: "Errore nel reset dei dati" });
    } finally {
      setIsResetting(false);
    }
  };

  if (!mounted) return null;

  const activeSeasonLabel = activeSeason?.name || 'Nessuna stagione';
  const notificationsOn = Boolean(matchNotificationEnabled || trainingNotificationEnabled);
  const notificationsDetail =
    matchNotificationEnabled && trainingNotificationEnabled
      ? 'Partite & Allenamenti'
      : matchNotificationEnabled
        ? 'Solo Partite'
        : trainingNotificationEnabled
          ? 'Solo Allenamenti'
          : 'Spente';

  return (
    <div className="pb-24 pt-2 space-y-4 bg-background">
      <div className="flex items-center justify-between gap-2 px-1">
        <h1 className="text-lg font-black text-foreground uppercase tracking-tight">Impostazioni</h1>
        <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-primary/10 dark:bg-brand-green/15 border border-primary/40 dark:border-brand-green/50 text-foreground dark:text-white truncate max-w-[180px]">
          {activeSeasonLabel}
        </span>
      </div>

      {/* Sezione 1: Squadra & Stagione */}
      <section className="space-y-1.5">
        <h2 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">
          Squadra &amp; Stagione
        </h2>
        <div className="bg-card dark:bg-black/60 border border-border dark:border-white/10 rounded-2xl overflow-hidden divide-y divide-border/70 dark:divide-white/[0.06] shadow-sm">
          <div
            onClick={() => setIsSquadraOpen(true)}
            className="flex items-center gap-3 px-3.5 py-3 cursor-pointer hover:bg-muted/50 dark:hover:bg-white/[0.04] transition-colors group"
          >
            <div className="w-9 h-9 rounded-xl bg-primary/10 dark:bg-brand-green/10 flex items-center justify-center shrink-0">
              <Shirt className="h-4 w-4 text-primary dark:text-brand-green" />
            </div>
            <div className="flex flex-col flex-1 min-w-0">
              <span className="text-foreground dark:text-white font-black text-xs sm:text-sm tracking-tight uppercase truncate">
                Gestione Squadra
              </span>
              <span className="text-muted-foreground text-[10px] font-semibold truncate">
                Archivio stagioni e parametri gara
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="hidden sm:inline-flex text-[10px] font-bold px-2 py-0.5 rounded-md bg-muted dark:bg-white/10 text-foreground dark:text-white max-w-[120px] truncate">
                {activeSeasonLabel}
              </span>
              <span className="text-[10px] font-black tabular-nums px-2 py-0.5 rounded-md bg-primary/10 dark:bg-brand-green/15 border border-primary/40 dark:border-brand-green/50 text-foreground dark:text-white">
                {defaultDuration}&apos;
              </span>
              <ChevronRight className="h-4 w-4 text-muted-foreground/50 group-hover:translate-x-0.5 transition-transform shrink-0" />
            </div>
          </div>
        </div>
      </section>

      {/* Sezione 2: Preferenze App */}
      <section className="space-y-1.5">
        <h2 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">
          Preferenze App
        </h2>
        <div className="bg-card dark:bg-black/60 border border-border dark:border-white/10 rounded-2xl overflow-hidden divide-y divide-border/70 dark:divide-white/[0.06] shadow-sm">
          {/* Notifiche */}
          <div
            onClick={() => setIsNotificheOpen(true)}
            className="flex items-center gap-3 px-3.5 py-3 cursor-pointer hover:bg-muted/50 dark:hover:bg-white/[0.04] transition-colors group"
          >
            <div className="w-9 h-9 rounded-xl bg-primary/10 dark:bg-brand-green/10 flex items-center justify-center shrink-0">
              <Bell className="h-4 w-4 text-primary dark:text-brand-green" />
            </div>
            <div className="flex flex-col flex-1 min-w-0">
              <span className="text-foreground dark:text-white font-black text-xs sm:text-sm tracking-tight uppercase truncate">
                Notifiche
              </span>
              <span className="text-muted-foreground text-[10px] font-semibold truncate">
                {notificationsDetail}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span
                className={cn(
                  "inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-md",
                  notificationsOn
                    ? "bg-[hsl(var(--win-deep)/0.14)] dark:bg-[hsl(var(--win)/0.16)] text-[hsl(var(--win-deep))] dark:text-[hsl(var(--win))]"
                    : "bg-muted dark:bg-white/10 text-muted-foreground"
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    notificationsOn
                      ? "bg-[hsl(var(--win-deep))] dark:bg-[hsl(var(--win))]"
                      : "bg-muted-foreground/50"
                  )}
                />
                {notificationsOn ? 'Attive' : 'Spente'}
              </span>
              <ChevronRight className="h-4 w-4 text-muted-foreground/50 group-hover:translate-x-0.5 transition-transform shrink-0" />
            </div>
          </div>

          {/* Tema: tre stati separati (Chiaro, Scuro, scegli) */}
          <div className="flex items-center gap-3 px-3.5 py-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 dark:bg-brand-green/10 flex items-center justify-center shrink-0">
              {theme === 'dark'
                ? <Moon className="h-4 w-4 text-primary dark:text-brand-green" />
                : <Sun className="h-4 w-4 text-primary dark:text-brand-green" />}
            </div>
            <div className="flex flex-col flex-1 min-w-0">
              <span className="text-foreground dark:text-white font-black text-xs sm:text-sm tracking-tight uppercase truncate">
                Tema
              </span>
              <span className="text-muted-foreground text-[10px] font-semibold truncate">
                {theme === 'dark' ? 'Scuro' : 'Chiaro'}
              </span>
            </div>
            <div className="bg-muted/80 dark:bg-white/[0.06] rounded-full flex items-center p-1 border border-border dark:border-white/10 shrink-0">
              <button
                type="button"
                aria-label="Tema chiaro"
                aria-pressed={theme !== 'dark'}
                onClick={() => theme !== 'dark' && toggleTheme()}
                className={cn(
                  "p-1.5 rounded-full flex items-center justify-center cursor-pointer transition-all",
                  theme !== 'dark' ? "bg-background text-foreground shadow-sm" : "text-foreground/50 hover:text-foreground/80"
                )}
              >
                <Sun className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Tema scuro"
                aria-pressed={theme === 'dark'}
                onClick={() => theme === 'dark' && toggleTheme()}
                className={cn(
                  "p-1.5 rounded-full flex items-center justify-center cursor-pointer transition-all",
                  theme === 'dark' ? "bg-black border border-brand-green text-white shadow-theme" : "text-foreground/50 hover:text-foreground/80"
                )}
              >
                <Moon className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsColorsOpen(true)}
                className="px-2.5 py-1 rounded-full flex items-center justify-center cursor-pointer
                           text-[10px] font-black uppercase tracking-wider transition-all
                           border-theme text-theme bg-theme-fill-soft hover:bg-theme-fill
                           shadow-theme active:scale-95 ml-0.5"
                style={{ borderWidth: 1.5 }}
              >
                scegli
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Sezione 3: Account & Sicurezza */}
      <section className="space-y-1.5">
        <h2 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">
          Account &amp; Sicurezza
        </h2>
        <div className="bg-card dark:bg-black/60 border border-border dark:border-white/10 rounded-2xl overflow-hidden divide-y divide-border/70 dark:divide-white/[0.06] shadow-sm">
          {/* Profilo Allenatore */}
          <div
            onClick={() => setIsAccountOpen(true)}
            className="flex items-center gap-3 px-3.5 py-3 cursor-pointer hover:bg-muted/50 dark:hover:bg-white/[0.04] transition-colors group"
          >
            <div className="w-9 h-9 rounded-xl bg-primary/10 dark:bg-brand-green/10 flex items-center justify-center shrink-0">
              <User className="h-4 w-4 text-primary dark:text-brand-green" />
            </div>
            <div className="flex flex-col flex-1 min-w-0">
              <span className="text-foreground dark:text-white font-black text-xs sm:text-sm tracking-tight uppercase truncate">
                Profilo Allenatore
              </span>
              <span className="text-muted-foreground text-[10px] font-semibold truncate">
                {user?.username || user?.email || 'Dettagli account'}
              </span>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground/50 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </div>

          {/* Privacy & Sicurezza */}
          <div
            onClick={() => setIsPrivacyOpen(true)}
            className="flex items-center gap-3 px-3.5 py-3 cursor-pointer hover:bg-muted/50 dark:hover:bg-white/[0.04] transition-colors group"
          >
            <div className="w-9 h-9 rounded-xl bg-primary/10 dark:bg-brand-green/10 flex items-center justify-center shrink-0">
              <Shield className="h-4 w-4 text-primary dark:text-brand-green" />
            </div>
            <div className="flex flex-col flex-1 min-w-0">
              <span className="text-foreground dark:text-white font-black text-xs sm:text-sm tracking-tight uppercase truncate">
                Privacy &amp; Sicurezza
              </span>
              <span className="text-muted-foreground text-[10px] font-semibold truncate">
                Esportazione CSV, permessi e reset
              </span>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground/50 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </div>
        </div>
      </section>

      {/* DIALOGS */}

      {/* Account Dialog */}
      <AccountProfileDialog
        open={isAccountOpen}
        onOpenChange={setIsAccountOpen}
        user={user}
        onLogout={handleLogout}
      />

      {/* Gestione Squadra Dialog */}
      <ThemeColorDialog open={isColorsOpen} onOpenChange={setIsColorsOpen} />

      <Dialog open={isSquadraOpen} onOpenChange={setIsSquadraOpen}>
        <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-[95vw] sm:max-w-lg rounded-3xl bg-background border border-border dark:bg-black dark:border-brand-green/30 shadow-xl dark:shadow-theme text-foreground max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-black text-foreground">Gestione Squadra</DialogTitle>
            <DialogDescription className="text-muted-foreground">Configura archivio stagioni e frequenza allenamento.</DialogDescription>
          </DialogHeader>

          <div className="space-y-6 pt-4">
            {/* Nome Squadra */}
            <div className="space-y-3">
              <h3 className="text-sm font-black uppercase tracking-widest text-foreground">Nome Squadra</h3>
              <Input
                placeholder="Es: PitchMan FC"
                value={localTeamName}
                onChange={(e) => setLocalTeamName(e.target.value)}
                className="font-bold uppercase text-xs bg-background dark:bg-black border border-border dark:border-brand-green/30 focus-visible:ring-1 focus-visible:ring-primary dark:focus-visible:ring-brand-green h-12 rounded-xl text-foreground"
              />
            </div>

            {/* Stemma Squadra */}
            <div className="space-y-3">
              <h3 className="text-sm font-black uppercase tracking-widest text-foreground">Stemma Squadra</h3>
              <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-muted/30 dark:bg-card/20 border border-border dark:border-brand-green/20">
                <div
                  className={cn(
                    "h-14 w-14 shrink-0 rounded-2xl border flex items-center justify-center overflow-hidden",
                    localTeamLogo
                      ? "bg-white border-border p-1"
                      : "bg-muted dark:bg-black/40 border-border dark:border-brand-green/20"
                  )}
                >
                  {localTeamLogo ? (
                    <img
                      src={localTeamLogo}
                      alt="Stemma squadra"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <Shield className="h-6 w-6 text-primary dark:text-brand-green opacity-70" />
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-2">
                  <p className="text-[10px] text-muted-foreground font-medium leading-tight">
                    Appare nell&apos;intestazione della Distinta Gara FIGC e nei PDF esportati.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        setUploadingLogo(true);
                        try {
                          const dataUrl = await processTeamLogoFile(file);
                          setLocalTeamLogo(dataUrl);
                          toast({
                            title: "Logo caricato",
                            description: "Premi Salva Modifiche per confermare.",
                          });
                        } catch (err) {
                          toast({
                            variant: "destructive",
                            title: "Errore caricamento logo",
                            description: (err as Error)?.message || "Immagine non valida.",
                          });
                        } finally {
                          setUploadingLogo(false);
                        }
                      }}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={uploadingLogo}
                      onClick={() => logoInputRef.current?.click()}
                      className="h-8 px-3 rounded-xl text-[10px] font-black uppercase tracking-wider border-primary/40 dark:border-brand-green/40 text-foreground dark:text-white gap-1.5"
                    >
                      {uploadingLogo ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-primary dark:text-brand-green" />
                      ) : (
                        <Upload className="h-3.5 w-3.5 text-primary dark:text-brand-green" />
                      )}
                      {localTeamLogo ? 'Cambia' : 'Carica Logo'}
                    </Button>
                    {localTeamLogo && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setLocalTeamLogo('')}
                        className="h-8 px-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider text-rose-500 hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5 mr-1" />
                        Rimuovi
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Allenamenti / Gare */}
            <div className="space-y-3">
              <h3 className="text-sm font-black uppercase tracking-widest text-foreground">Preferenze</h3>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-muted/30 dark:bg-card/20 hover:bg-muted/50 dark:hover:bg-card/30 border border-border dark:border-transparent">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-primary dark:text-brand-green" />
                  <Label className="text-sm font-bold">Durata Partite</Label>
                </div>
                <Select value={localDefaultDuration.toString()} onValueChange={(v) => setLocalDefaultDuration(parseInt(v))}>
                  <SelectTrigger className="w-32 h-9 text-xs font-bold uppercase bg-background dark:bg-black border border-border dark:border-brand-green/30 focus:ring-1 focus:ring-primary dark:focus:ring-brand-green">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border dark:border-white/10 text-foreground">
                    <SelectItem value="70">70 min</SelectItem>
                    <SelectItem value="80">80 min</SelectItem>
                    <SelectItem value="90">90 min</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-3 p-3 rounded-2xl bg-muted/30 dark:bg-card/20 hover:bg-muted/50 dark:hover:bg-card/30 border border-border dark:border-transparent">
                <div className="flex items-center gap-2">
                  <PiTrafficCone className="w-4 h-4 text-primary dark:text-brand-green" />
                  <Label className="text-sm font-bold">Giorni di Allenamento</Label>
                </div>
                <div className="flex justify-between gap-1 mt-1">
                  {[
                    { label: 'L', value: 1 },
                    { label: 'M', value: 2 },
                    { label: 'M', value: 3 },
                    { label: 'G', value: 4 },
                    { label: 'V', value: 5 },
                    { label: 'S', value: 6 },
                    { label: 'D', value: 0 },
                  ].map((day) => {
                    const isSelected = localTrainingDays?.includes(day.value);
                    return (
                      <button
                        key={day.value}
                        onClick={() => {
                          const newDays = isSelected
                            ? localTrainingDays.filter(d => d !== day.value)
                            : [...(localTrainingDays || []), day.value];
                          setLocalTrainingDays(newDays);
                        }}
                        className={cn(
                          "w-10 h-10 rounded-xl flex items-center justify-center font-black transition-all",
                          isSelected
                            ? "bg-primary dark:bg-black border border-primary dark:border-brand-green text-white shadow-md dark:shadow-theme scale-110"
                            : "bg-muted dark:bg-black/20 text-muted-foreground hover:bg-muted-foreground/10 dark:hover:bg-black/40"
                        )}
                      >
                        {day.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-3 p-3 rounded-2xl bg-muted/30 dark:bg-card/20 hover:bg-muted/50 dark:hover:bg-card/30 border border-border dark:border-transparent">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-primary dark:text-brand-green" />
                    <Label className="text-sm font-bold">Auto-Compila Presenze</Label>
                  </div>
                  <Switch
                    checked={localAutoSetPresenceOnGenerate}
                    onCheckedChange={setLocalAutoSetPresenceOnGenerate}
                    className="data-[state=checked]:bg-primary dark:data-[state=checked]:bg-brand-green"
                  />
                </div>
                <p className="text-[10px] text-muted-foreground dark:text-muted-foreground/60 font-medium">Marcare tutti come presenti alla creazione automatica degli allenamenti.</p>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-muted/30 dark:bg-card/20 hover:bg-muted/50 dark:hover:bg-card/30 border border-border dark:border-transparent">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-primary dark:text-brand-green" />
                  <Label className="text-sm font-bold">Statistiche su</Label>
                </div>
                <Select value={localStatsDefaultFilter} onValueChange={(v) => setLocalStatsDefaultFilter(v as FilterType)}>
                  <SelectTrigger className="w-40 h-9 text-xs font-bold uppercase bg-background dark:bg-black border border-border dark:border-brand-green/30 focus:ring-1 focus:ring-primary dark:focus:ring-brand-green">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border dark:border-white/10 text-foreground">
                    {MATCH_FILTERS.map(f => (
                      <SelectItem key={f} value={f} className="text-xs font-bold uppercase">
                        {f === 'all' ? 'Totale' : f}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <p className="text-[10px] text-muted-foreground dark:text-muted-foreground/60 font-medium -mt-2">Tab predefinita per Bomber, Assistman, Fedelissimo e per le statistiche del giocatore. Le amichevoli non finiscono nel campionato.</p>
            </div>

            <Button 
                onClick={handleSaveSettings}
                className="w-full bg-primary dark:bg-black border border-primary dark:border-brand-green text-white hover:opacity-90 dark:hover:bg-brand-green/10 h-12 rounded-2xl font-black uppercase shadow-lg dark:shadow-theme-strong"
            >
                Salva Modifiche
            </Button>

            {/* Stagioni */}
            <div className="space-y-3">
              <h3 className="text-sm font-black uppercase tracking-widest text-foreground dark:text-white">Archivio Stagioni</h3>

              <div className="flex gap-2">
                <Button onClick={() => setIsJoinDialogOpen(true)} className="flex-1 bg-background dark:bg-black border border-border dark:border-brand-green/30 text-foreground dark:text-white hover:bg-muted dark:hover:bg-black/60 shadow-sm transition-all h-10 rounded-xl font-black uppercase text-[10px]">
                  <Plus className="h-3.5 w-3.5 mr-1" /> Partecipa con Codice
                </Button>
              </div>

              <div className="flex gap-2">
                <Input
                  placeholder="Es: 2025/26"
                  value={newSeasonName}
                  onChange={(e) => setNewSeasonName(e.target.value)}
                  className="font-bold uppercase text-xs bg-background dark:bg-black border border-border dark:border-brand-green/30 focus-visible:ring-1 focus-visible:ring-primary dark:focus-visible:ring-brand-green h-10 rounded-xl text-foreground"
                />
                <Button onClick={handleAddSeason} disabled={isAddingSeason} className="bg-primary dark:bg-black border border-primary dark:border-brand-green text-white hover:opacity-90 dark:hover:bg-black/80 shadow-md dark:shadow-theme transition-all h-10 rounded-xl font-black uppercase">
                  {isAddingSeason ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Plus className="h-4 w-4 mr-1 text-white dark:text-brand-green" />} Crea
                </Button>
              </div>

              <div className="space-y-2 max-h-[30vh] overflow-y-auto pr-1">
                {seasons.map((s) => (
                  <div
                    key={s.id}
                    className={cn(
                      "flex items-center justify-between p-3 rounded-2xl border transition-all",
                      s.isActive ? "bg-background dark:bg-black border-primary dark:border-brand-green shadow-md dark:shadow-theme" : "bg-muted/30 dark:bg-card/20 border-transparent cursor-pointer hover:bg-muted/50 dark:hover:bg-card/50"
                    )}
                    onClick={() => !s.isActive && handleSwitchSeason(s.id)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex flex-col">
                        <span className={cn("text-sm font-black uppercase tracking-tight", s.isActive ? "text-primary dark:text-white" : "text-foreground")}>
                          Stagione {s.name}
                        </span>
                      </div>
                      {s.isActive && (
                        <Badge className="text-[9px] bg-primary dark:bg-black border border-primary dark:border-brand-green text-white shadow-sm dark:shadow-theme font-black uppercase py-0.5 px-2">Attiva</Badge>
                      )}
                      {s.ownerId !== user?.id && (
                        <Badge variant="outline" className="text-[8px] border-blue-500/50 text-blue-500 font-black uppercase py-0.5 px-1.5 ml-1">Invitato</Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {s.ownerId === user?.id && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-primary dark:text-brand-green hover:bg-primary/10 dark:hover:bg-brand-green/10"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSeasonToRename({ id: s.id, name: s.name });
                              setRenamedName(s.name);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-primary dark:text-brand-green hover:bg-primary/10 dark:hover:bg-brand-green/10"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSeasonToShare(s);
                            }}
                          >
                            <Share2 className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                      {!s.isActive && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-foreground/40 hover:text-destructive hover:bg-destructive/10"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsSquadraOpen(false);
                            setSeasonToDelete({ id: s.id, name: s.name });
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Staff della stagione attiva.
                Il join passa da `POST /api/invites/redeem`, che richiede un
                documento in `invites`: nessun client puo' crearlo, quindi senza
                questo pannello non esiste modo di far entrare qualcuno. */}
            {activeSeason && (
              <div className="space-y-3 border-t border-divider pt-4">
                <h3 className="text-sm font-black uppercase tracking-widest text-foreground dark:text-white">
                  Staff — {activeSeason.name}
                </h3>
                <StaffPanel seasonId={activeSeason.id} />
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Notifiche Dialog */}
      <NotificationsSettingsDialog
        open={isNotificheOpen}
        onOpenChange={setIsNotificheOpen}
        matchEnabled={localMatchNotificationEnabled}
        onMatchEnabledChange={setLocalMatchNotificationEnabled}
        matchTime={localMatchNotificationTime}
        onMatchTimeChange={setLocalMatchNotificationTime}
        trainingEnabled={localTrainingNotificationEnabled}
        onTrainingEnabledChange={setLocalTrainingNotificationEnabled}
        trainingTime={localTrainingNotificationTime}
        onTrainingTimeChange={setLocalTrainingNotificationTime}
        onSave={handleSaveNotifications}
      />

      {/* Privacy & Sicurezza Dialog */}
      <PrivacyDataDialog
        open={isPrivacyOpen}
        onOpenChange={setIsPrivacyOpen}
        activeSeason={activeSeason}
        isExporting={isExporting}
        exportingScope={exportingScope}
        onExport={handleExport}
        isResetting={isResetting}
        onResetSeason={handleResetSeason}
      />

      {/* Join Season Dialog */}
      <Dialog open={isJoinDialogOpen} onOpenChange={setIsJoinDialogOpen}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-3xl bg-background border border-border dark:bg-black dark:border-brand-green/30 shadow-xl dark:shadow-theme text-foreground">
          <DialogHeader>
            <DialogTitle className="text-xl font-black text-foreground uppercase tracking-tight">Partecipa a una Stagione</DialogTitle>
            <DialogDescription className="text-xs font-bold text-muted-foreground uppercase">Inserisci il codice condiviso dal tuo collega Mister.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <Input
              placeholder="Es: S-K9B2A"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              className="font-black text-center text-lg h-14 tracking-widest bg-muted/30 dark:bg-black border-2 border-border dark:border-brand-green/20 focus-visible:ring-brand-green rounded-2xl"
            />
            <Button
              onClick={handleJoinSeason}
              disabled={isJoining || !joinCode}
              className="w-full rounded-2xl font-black uppercase h-12 bg-primary dark:bg-black border border-primary dark:border-brand-green text-white shadow-lg dark:shadow-theme-strong"
            >
              {isJoining ? <Loader2 className="h-5 w-5 animate-spin" /> : "Unisciti alla Squadra"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Share Season Dialog */}
      <Dialog
        open={!!seasonToShare}
        onOpenChange={(open) => {
          if (!open) {
            setSeasonToShare(null);
            setShareCode(null);
            setShareScadenza(null);
            setShareError(null);
          }
        }}
      >
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-3xl bg-background border border-border dark:bg-black dark:border-brand-green/30 shadow-xl dark:shadow-theme text-foreground text-center">
          <DialogHeader>
            <DialogTitle className="text-xl font-black text-foreground uppercase tracking-tight mx-auto">Condividi Stagione</DialogTitle>
          </DialogHeader>
          <div className="space-y-6 py-4">
             {shareError && (
               <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive">
                 {shareError}
               </p>
             )}

             {shareCode ? (
               <>
                 <div className="p-6 rounded-3xl bg-muted/30 dark:bg-brand-green/5 border border-dashed border-primary/30 dark:border-brand-green/40">
                    <p className="text-[10px] font-black uppercase text-muted-foreground mb-2">Codice d'invito</p>
                    <h2 className="text-3xl font-black tracking-widest text-foreground dark:text-white mb-4">{shareCode}</h2>
                    <Button
                      onClick={() => copyToClipboard(shareCode)}
                      variant="outline"
                      className="rounded-xl font-black uppercase text-xs h-10 border-primary/30 dark:border-brand-green/30 text-foreground dark:text-white hover:bg-primary/10 dark:hover:bg-brand-green/10"
                    >
                      <Copy className="h-3.5 w-3.5 mr-2" /> Copia Codice
                    </Button>
                    {shareScadenza && (
                      <p className="mt-3 text-[10px] font-bold text-muted-foreground">
                        Scade il {new Date(shareScadenza).toLocaleDateString('it-IT')}
                      </p>
                    )}
                 </div>
                 <p className="text-[10px] font-bold text-muted-foreground leading-relaxed px-4">
                   Serve per UNA persona. Chi lo usa potrà vedere tutti i dati di questa
                   stagione. Puoi revocarlo in qualsiasi momento dalla sezione Staff.
                 </p>
               </>
             ) : (
               <>
                 <p className="text-sm text-muted-foreground px-2">
                   Per condividere la squadra serve un codice che val per una persona.
                   Ogni codice si può revocare.
                 </p>
                 <Button
                   onClick={() => creaCodiceInvito(seasonToShare!.id)}
                   disabled={shareBusy}
                   className="w-full h-11 rounded-xl font-black uppercase text-xs bg-primary dark:bg-black text-white border border-primary dark:border-brand-green hover:opacity-90"
                 >
                   {shareBusy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Copy className="h-3.5 w-3.5 mr-2" />}
                   Crea codice invito
                 </Button>
                 <p className="text-[10px] font-bold text-muted-foreground leading-relaxed px-4">
                   Il codice della stagione non funziona più per entrare: chi lo possiede
                   deve usare questo.
                 </p>
               </>
             )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Season Deletion Confirmation — OUTSIDE the Dialog */}
      <AlertDialog open={!!seasonToDelete} onOpenChange={(open) => { if (!open && !isDeletingSeason) setSeasonToDelete(null); }}>
        <AlertDialogContent className="rounded-3xl bg-background border border-border dark:bg-black dark:border-brand-green/30 shadow-2xl dark:shadow-theme text-foreground max-w-[90vw]">
          <AlertDialogHeader>
            <AlertDialogTitle className="uppercase font-black text-destructive">Elimina Stagione?</AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground font-bold">
              Questa azione cancellerà DEFINITIVAMENTE la stagione <strong>{seasonToDelete?.name}</strong> e tutti i relativi dati.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row gap-2 mt-4">
            <AlertDialogCancel className="flex-1 mt-0 rounded-xl font-bold text-xs bg-card/40 hover:bg-card/50 text-foreground border-none" disabled={isDeletingSeason}>Annulla</AlertDialogCancel>
            <Button onClick={handleDeleteSeason} disabled={isDeletingSeason} className="flex-1 bg-destructive hover:bg-destructive/90 rounded-xl font-bold text-xs uppercase border-none text-white">
              {isDeletingSeason ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : "Elimina"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Season Rename Dialog */}
      <Dialog open={!!seasonToRename} onOpenChange={(open) => !open && setSeasonToRename(null)}>
        <DialogContent className="max-w-[90vw] sm:max-w-md rounded-3xl bg-background border border-border dark:bg-black dark:border-brand-green/30 shadow-xl dark:shadow-theme text-foreground">
          <DialogHeader>
            <DialogTitle className="text-xl font-black text-foreground uppercase tracking-tight">Rinomina Stagione</DialogTitle>
            <DialogDescription className="text-xs font-bold text-muted-foreground uppercase">Inserisci il nuovo nome per la stagione.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <Input
              placeholder="Es: 2025/26"
              value={renamedName}
              onChange={(e) => setRenamedName(e.target.value)}
              className="font-black text-lg h-12 bg-muted/30 dark:bg-black border-border dark:border-brand-green/20 focus-visible:ring-brand-green rounded-2xl"
            />
            <div className="flex gap-2">
              <Button
                variant="ghost"
                onClick={() => setSeasonToRename(null)}
                className="flex-1 rounded-xl font-black uppercase text-xs h-12 text-foreground/60 hover:bg-muted"
              >
                Annulla
              </Button>
              <Button
                onClick={handleRenameSeason}
                disabled={isRenaming || !renamedName.trim()}
                className="flex-1 rounded-xl font-black uppercase h-12 bg-primary dark:bg-black border border-primary dark:border-brand-green text-white shadow-lg dark:shadow-theme-strong"
              >
                {isRenaming ? <Loader2 className="h-5 w-5 animate-spin" /> : "Salva Nome"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}
