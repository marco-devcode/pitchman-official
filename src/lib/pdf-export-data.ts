import { format, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';
import type {
  AdvancedStatsLeaderboard,
  Exercise,
  Match,
  Player,
  TrainingAttendance,
  TrainingSession,
  TrainingStatus,
} from '@/lib/types';
import { getPrimaryRole } from '@/lib/types';
import {
  getJerseyNumber,
  getPositionAcronym,
  getSubstituteNumber,
} from '@/lib/lineup-mapping';
import type { PlayerUsageCounts } from '@/lib/player-usage';
import type { FilterType } from '@/lib/aggregators/filter';
import { displayPlayerName } from '@/lib/utils';

export type PdfTrainingVariant = 'ridotta' | 'completa';

export function detectPdfImageFormat(
  dataUrl: string | undefined,
): 'PNG' | 'JPEG' | null {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  if (/^data:image\/png;base64,/i.test(dataUrl)) return 'PNG';
  if (/^data:image\/jpe?g;base64,/i.test(dataUrl)) return 'JPEG';
  return null;
}

export function fitImageInBox(
  imgW: number,
  imgH: number,
  boxW: number,
  boxH: number,
): { w: number; h: number; offsetX: number; offsetY: number } {
  if (imgW <= 0 || imgH <= 0 || boxW <= 0 || boxH <= 0) {
    return { w: Math.max(0, boxW), h: Math.max(0, boxH), offsetX: 0, offsetY: 0 };
  }
  const scale = Math.min(boxW / imgW, boxH / imgH);
  const w = Math.min(boxW, imgW * scale);
  const h = Math.min(boxH, imgH * scale);
  return {
    w,
    h,
    offsetX: Math.max(0, (boxW - w) / 2),
    offsetY: Math.max(0, (boxH - h) / 2),
  };
}

/**
 * Normalizza testo utente per il rendering WinAnsi / Latin-1 di jsPDF:
 * converte virgolette tipografiche e trattini lunghi in ASCII, rimuove emoji
 * e caratteri non supportati preservando accenti italiani e a capo.
 */
export function sanitizePdfText(input: string | undefined | null): string {
  if (!input) return '';
  const normalized = String(input)
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[\u2013\u2014\u2015\u2212]/g, '-')
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/\u2022/g, '-');

  // Mantiene tab, newline, ASCII stampabile e blocco Latin-1 (accenti italiani, grado, ecc.)
  let cleaned = '';
  for (let i = 0; i < normalized.length; i++) {
    const code = normalized.charCodeAt(i);
    if (code === 10 || (code >= 32 && code <= 126) || (code >= 160 && code <= 255)) {
      cleaned += normalized[i];
    }
  }

  return cleaned
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function buildPdfFilename(
  prefix: string,
  parts: Array<string | number | undefined | null>,
): string {
  const slugify = (val: string) =>
    val
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

  const segments = [prefix, ...parts]
    .filter((p) => p !== undefined && p !== null && String(p).trim() !== '')
    .map((p) => slugify(String(p)))
    .filter((s) => s.length > 0);

  const base = segments.length > 0 ? segments.join('-') : 'pitchman-report';
  return `${base.slice(0, 96)}.pdf`;
}

export function parseTrainingDurationMinutes(dur: string | undefined): number {
  if (!dur) return 0;
  const clean = dur.toLowerCase().replace(/['min]/g, '').trim();
  if (!clean) return 0;
  if (clean.includes('x')) {
    const parts = clean.split('x');
    const sets = parseFloat(parts[0]) || 0;
    const mins = parseFloat(parts[1]) || 0;
    return Math.round(sets * mins);
  }
  return Math.round(parseFloat(clean) || 0);
}

function safeFormatDate(dateStr: string | undefined, pattern: string): string {
  if (!dateStr) return '-';
  try {
    const parsed = dateStr.includes('T') ? parseISO(dateStr) : new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return sanitizePdfText(dateStr) || '-';
    return format(parsed, pattern, { locale: it });
  } catch {
    return sanitizePdfText(dateStr) || '-';
  }
}

function safeIsoDateSlug(dateStr: string | undefined): string {
  if (!dateStr) return '';
  try {
    const parsed = dateStr.includes('T') ? parseISO(dateStr) : new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return '';
    return format(parsed, 'yyyy-MM-dd');
  } catch {
    return '';
  }
}

// ── Training Session PDF ──────────────────────────────────────

export interface TrainingPdfParams {
  session: TrainingSession;
  exercises: Exercise[];
  sessionExercises: { id: string; duration?: string }[];
  players: Player[];
  attendance: TrainingAttendance[];
  focus: string;
  notes: string;
  teamName?: string;
  teamLogo?: string;
  seasonName?: string;
}

export interface PreparedTrainingExerciseRow {
  order: number;
  name: string;
  focusLabel: string;
  durationLabel: string;
  durationMinutes: number;
  playerCountLabel: string;
  objectives: string;
  description: string;
}

export interface PreparedTrainingAttendanceRow {
  playerId: string;
  name: string;
  role: string;
  status: TrainingStatus;
  statusLabel: string;
}

export interface PreparedTrainingPdf {
  sessionNumber: string;
  dateLabel: string;
  dateSlug: string;
  teamName: string;
  seasonName: string;
  focus: string;
  notes: string;
  totalDurationMinutes: number;
  exerciseCount: number;
  exercises: PreparedTrainingExerciseRow[];
  attendanceRows: PreparedTrainingAttendanceRow[];
  presentCount: number;
  lateCount: number;
  attendedCount: number;
  absentCount: number;
  totalPlayers: number;
  absentNames: string[];
  lateNames: string[];
}

const ATTENDANCE_STATUS_LABEL: Record<TrainingStatus, string> = {
  presente: 'Presente',
  ritardo: 'Ritardo',
  assente: 'Assente',
};

export function prepareTrainingPdfData(
  params: TrainingPdfParams,
): PreparedTrainingPdf {
  const {
    session,
    exercises,
    sessionExercises,
    players,
    attendance,
    focus,
    notes,
    teamName,
    seasonName,
  } = params;

  const exerciseById = new Map(exercises.map((ex) => [ex.id, ex]));
  const preparedExercises: PreparedTrainingExerciseRow[] = [];
  let totalDurationMinutes = 0;

  sessionExercises.forEach((entry) => {
    const ex = exerciseById.get(entry.id);
    if (!ex) return;
    const rawDuration = entry.duration?.trim() || ex.duration?.trim() || '';
    const durationMinutes = parseTrainingDurationMinutes(rawDuration);
    totalDurationMinutes += durationMinutes;

    const focusLabel = ex.focus?.length
      ? sanitizePdfText(ex.focus.join(', '))
      : '-';
    const playerCountLabel = ex.playerCount?.length
      ? sanitizePdfText(ex.playerCount.join(', '))
      : '-';

    preparedExercises.push({
      order: preparedExercises.length + 1,
      name: sanitizePdfText(ex.name) || 'Esercitazione',
      focusLabel,
      durationLabel: rawDuration ? sanitizePdfText(rawDuration) : '-',
      durationMinutes,
      playerCountLabel,
      objectives: sanitizePdfText(ex.objectives),
      description: sanitizePdfText(ex.description),
    });
  });

  const attendanceByPlayer = new Map(
    attendance.map((a) => [a.playerId, a.status]),
  );

  const attendanceRows: PreparedTrainingAttendanceRow[] = players
    .map((player) => {
      const status: TrainingStatus =
        attendanceByPlayer.get(player.id) ?? 'assente';
      return {
        playerId: player.id,
        name: sanitizePdfText(displayPlayerName(player)) || 'Atleta',
        role: sanitizePdfText(getPrimaryRole(player)),
        status,
        statusLabel: ATTENDANCE_STATUS_LABEL[status],
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'it'));

  const presentCount = attendanceRows.filter((r) => r.status === 'presente').length;
  const lateCount = attendanceRows.filter((r) => r.status === 'ritardo').length;
  const absentCount = attendanceRows.filter((r) => r.status === 'assente').length;

  return {
    sessionNumber: String(session.index).padStart(2, '0'),
    dateLabel: safeFormatDate(session.date, 'dd MMM yyyy'),
    dateSlug: safeIsoDateSlug(session.date),
    teamName: sanitizePdfText(teamName) || 'Squadra',
    seasonName: sanitizePdfText(seasonName),
    focus: sanitizePdfText(focus) || 'Non specificato',
    notes: sanitizePdfText(notes),
    totalDurationMinutes,
    exerciseCount: preparedExercises.length,
    exercises: preparedExercises,
    attendanceRows,
    presentCount,
    lateCount,
    attendedCount: presentCount + lateCount,
    absentCount,
    totalPlayers: attendanceRows.length,
    absentNames: attendanceRows
      .filter((r) => r.status === 'assente')
      .map((r) => r.name),
    lateNames: attendanceRows
      .filter((r) => r.status === 'ritardo')
      .map((r) => r.name),
  };
}

// ── Distinta Gara Standard FIGC PDF ───────────────────────────

export interface FigcMatchSheetParams {
  match: Match;
  starters: string[];
  substitutes: string[];
  formation: string;
  allPlayers: Player[];
  teamName?: string;
  teamLogo?: string;
  seasonName?: string;
}

export interface PreparedFigcRow {
  jerseyNumber: number;
  fullName: string;
  role: string;
  isEmpty: boolean;
}

export interface PreparedFigcMatchSheet {
  teamName: string;
  seasonName: string;
  homeTeam: string;
  awayTeam: string;
  dateLabel: string;
  dateSlug: string;
  competitionLabel: string;
  formation: string;
  opponent: string;
  venueLabel: string;
  startersRows: PreparedFigcRow[];
  substituteRows: PreparedFigcRow[];
}

export function prepareFigcMatchSheetData(
  params: FigcMatchSheetParams,
): PreparedFigcMatchSheet {
  const {
    match,
    starters,
    substitutes,
    formation,
    allPlayers,
    teamName,
    seasonName,
  } = params;

  const cleanTeamName = sanitizePdfText(teamName) || 'La Mia Squadra';
  const cleanOpponent = sanitizePdfText(match.opponent) || 'Avversario';
  const playerById = new Map(allPlayers.map((p) => [p.id, p]));

  const startersRows: PreparedFigcRow[] = Array.from({ length: 11 }, (_, idx) => {
    const playerId = starters[idx] || '';
    const player = playerId ? playerById.get(playerId) : undefined;
    const jerseyNumber = getJerseyNumber(formation, idx);
    const slotRole = getPositionAcronym(formation, idx);
    return {
      jerseyNumber,
      fullName: player ? sanitizePdfText(displayPlayerName(player)) : '',
      role: sanitizePdfText(player ? getPrimaryRole(player) : slotRole),
      isEmpty: !player,
    };
  }).sort((a, b) => a.jerseyNumber - b.jerseyNumber);

  const substituteRows: PreparedFigcRow[] = Array.from({ length: 9 }, (_, idx) => {
    const playerId = substitutes[idx] || '';
    const player = playerId ? playerById.get(playerId) : undefined;
    return {
      jerseyNumber: getSubstituteNumber(idx),
      fullName: player ? sanitizePdfText(displayPlayerName(player)) : '',
      role: player ? sanitizePdfText(getPrimaryRole(player)) : '',
      isEmpty: !player,
    };
  });

  const roundPart =
    typeof match.round === 'number' && match.round > 0
      ? ` - Giornata ${match.round}`
      : '';

  return {
    teamName: cleanTeamName,
    seasonName: sanitizePdfText(seasonName),
    homeTeam: match.isHome ? cleanTeamName : cleanOpponent,
    awayTeam: match.isHome ? cleanOpponent : cleanTeamName,
    dateLabel: safeFormatDate(match.date, 'dd/MM/yyyy'),
    dateSlug: safeIsoDateSlug(match.date),
    competitionLabel: sanitizePdfText(`${match.type}${roundPart}`),
    formation: sanitizePdfText(formation) || '4-4-2',
    opponent: cleanOpponent,
    venueLabel: match.isHome ? 'CASA' : 'TRASFERTA',
    startersRows,
    substituteRows,
  };
}

// ── Team Statistics PDF ───────────────────────────────────────

export interface PdfTeamRecord {
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  matchesPlayed: number;
}

export interface PdfLeaderboardRow {
  playerId: string;
  name: string;
  stats: {
    appearances: number;
    goals: number;
    assists: number;
    avgMinutes: number;
    yellowCards: number;
    redCards: number;
  };
  usage?: PlayerUsageCounts;
}

export interface TeamStatsPdfParams {
  teamName?: string;
  teamLogo?: string;
  seasonName?: string;
  matchFilter: FilterType;
  teamRecord: PdfTeamRecord;
  homeRecord: PdfTeamRecord | null;
  awayRecord: PdfTeamRecord | null;
  goalsIntervals: Array<{ name: string; value: number }>;
  goalsConcededIntervals: Array<{ name: string; value: number }>;
  playerLeaderboard: PdfLeaderboardRow[];
  advancedLeaderboard: AdvancedStatsLeaderboard | null;
  playerNamesById?: Record<string, string>;
}

export interface PreparedRecordSummary {
  label: string;
  matchesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  goalDiffLabel: string;
  points: number;
  pointsPerGameLabel: string;
  winRatePctLabel: string;
  goalsForPerGameLabel: string;
  goalsAgainstPerGameLabel: string;
}

export interface PreparedIntervalRow {
  label: string;
  goalsFor: number;
  goalsAgainst: number;
}

export interface PreparedAdvancedHighlight {
  title: string;
  value: string;
  detail: string;
}

export interface PreparedStatsLeaderboardRow {
  rank: number;
  name: string;
  appearances: number;
  starts: number;
  subs: number;
  bench: number;
  avgMinutes: number;
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
}

export interface PreparedTeamStatsPdf {
  teamName: string;
  seasonName: string;
  filterLabel: string;
  filterSlug: string;
  overall: PreparedRecordSummary;
  home: PreparedRecordSummary | null;
  away: PreparedRecordSummary | null;
  intervals: PreparedIntervalRow[];
  advancedHighlights: PreparedAdvancedHighlight[];
  leaderboardRows: PreparedStatsLeaderboardRow[];
}

const MATCH_FILTER_LABELS: Record<FilterType, string> = {
  all: 'Tutte le gare',
  Campionato: 'Campionato',
  Torneo: 'Torneo',
  Amichevole: 'Amichevoli',
};

function summarizeRecord(label: string, rec: PdfTeamRecord): PreparedRecordSummary {
  const mp = Math.max(0, rec.matchesPlayed || 0);
  const wins = rec.wins || 0;
  const draws = rec.draws || 0;
  const losses = rec.losses || 0;
  const gf = rec.goalsFor || 0;
  const ga = rec.goalsAgainst || 0;
  const goalDiff = gf - ga;
  const points = wins * 3 + draws;

  return {
    label,
    matchesPlayed: mp,
    wins,
    draws,
    losses,
    goalsFor: gf,
    goalsAgainst: ga,
    goalDiff,
    goalDiffLabel: goalDiff > 0 ? `+${goalDiff}` : String(goalDiff),
    points,
    pointsPerGameLabel: mp > 0 ? (points / mp).toFixed(2) : '0.00',
    winRatePctLabel: mp > 0 ? `${Math.round((wins / mp) * 100)}%` : '0%',
    goalsForPerGameLabel: mp > 0 ? (gf / mp).toFixed(2) : '0.00',
    goalsAgainstPerGameLabel: mp > 0 ? (ga / mp).toFixed(2) : '0.00',
  };
}

export function prepareTeamStatsPdfData(
  params: TeamStatsPdfParams,
): PreparedTeamStatsPdf {
  const {
    teamName,
    seasonName,
    matchFilter,
    teamRecord,
    homeRecord,
    awayRecord,
    goalsIntervals,
    goalsConcededIntervals,
    playerLeaderboard,
    advancedLeaderboard,
    playerNamesById,
  } = params;

  const filterLabel = MATCH_FILTER_LABELS[matchFilter] || 'Tutte le gare';

  // Allinea fasce gol fatti e gol subiti mantenendo l'ordine originale
  const intervalMap = new Map<string, PreparedIntervalRow>();
  goalsIntervals.forEach((item) => {
    const key = sanitizePdfText(item.name);
    if (!key) return;
    intervalMap.set(key, {
      label: key,
      goalsFor: item.value || 0,
      goalsAgainst: 0,
    });
  });
  goalsConcededIntervals.forEach((item) => {
    const key = sanitizePdfText(item.name);
    if (!key) return;
    const existing = intervalMap.get(key);
    if (existing) {
      existing.goalsAgainst = item.value || 0;
    } else {
      intervalMap.set(key, {
        label: key,
        goalsFor: 0,
        goalsAgainst: item.value || 0,
      });
    }
  });

  const nameMap = new Map<string, string>();
  playerLeaderboard.forEach((row) => {
    nameMap.set(row.playerId, sanitizePdfText(row.name) || 'Atleta');
  });
  if (playerNamesById) {
    Object.entries(playerNamesById).forEach(([id, name]) => {
      if (name && name.trim()) {
        nameMap.set(id, sanitizePdfText(name));
      }
    });
  }
  const resolveName = (id: string) => nameMap.get(id) || 'Atleta';

  const advancedHighlights: PreparedAdvancedHighlight[] = [];
  if (advancedLeaderboard) {
    const topPair = advancedLeaderboard.bestCbPair[0];
    if (topPair) {
      advancedHighlights.push({
        title: 'Miglior Coppia Difensiva',
        value: topPair.playerIds.map(resolveName).join(' + '),
        detail: `${topPair.goalsConcededPerMatch.toFixed(2)} GS/gara (${topPair.matchesTogether} gare, ${topPair.goalsConceded} GS)`,
      });
    }
    const topTrio = advancedLeaderboard.bestCbTrio[0];
    if (topTrio) {
      advancedHighlights.push({
        title: 'Miglior Trio Difensivo',
        value: topTrio.playerIds.map(resolveName).join(' + '),
        detail: `${topTrio.goalsConcededPerMatch.toFixed(2)} GS/gara (${topTrio.matchesTogether} gare, ${topTrio.goalsConceded} GS)`,
      });
    }
    const topGa = advancedLeaderboard.bestGaPerStarter[0];
    if (topGa) {
      advancedHighlights.push({
        title: 'Incisivita G+A da Titolare',
        value: resolveName(topGa.playerId),
        detail: `${topGa.gaPerStarter.toFixed(2)}/gara (${topGa.goals}G, ${topGa.assists}A in ${topGa.starterApps} tit.)`,
      });
    }
    const topDecisive = advancedLeaderboard.decisiveGoalsLeaders[0];
    if (topDecisive) {
      advancedHighlights.push({
        title: 'Leader Gol Decisivi',
        value: resolveName(topDecisive.playerId),
        detail: `${topDecisive.decisiveGoals} gol decisivi`,
      });
    }
    const lowestLoss = advancedLeaderboard.lowestStarterLossRate[0];
    if (lowestLoss) {
      advancedHighlights.push({
        title: 'Minor % Sconfitte (Titolare)',
        value: resolveName(lowestLoss.playerId),
        detail: `${Math.round(lowestLoss.lossRate * 100)}% (${lowestLoss.starterLosses} sconfitte in ${lowestLoss.starterApps} tit.)`,
      });
    }
  }

  const leaderboardRows: PreparedStatsLeaderboardRow[] = playerLeaderboard.map(
    (row, idx) => ({
      rank: idx + 1,
      name: sanitizePdfText(row.name) || 'Atleta',
      appearances: row.stats.appearances || 0,
      starts: row.usage?.starts ?? 0,
      subs: row.usage?.subAppearances ?? 0,
      bench: row.usage?.bench ?? 0,
      avgMinutes: Math.round(row.stats.avgMinutes || 0),
      goals: row.stats.goals || 0,
      assists: row.stats.assists || 0,
      yellowCards: row.stats.yellowCards || 0,
      redCards: row.stats.redCards || 0,
    }),
  );

  return {
    teamName: sanitizePdfText(teamName) || 'Squadra',
    seasonName: sanitizePdfText(seasonName),
    filterLabel,
    filterSlug: matchFilter === 'all' ? 'tutte' : matchFilter.toLowerCase(),
    overall: summarizeRecord('Totale', teamRecord),
    home: homeRecord ? summarizeRecord('Casa', homeRecord) : null,
    away: awayRecord ? summarizeRecord('Trasferta', awayRecord) : null,
    intervals: Array.from(intervalMap.values()),
    advancedHighlights,
    leaderboardRows,
  };
}
