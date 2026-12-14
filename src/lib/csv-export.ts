import { format, isValid, parseISO } from 'date-fns';
import type {
  Match,
  PhysicalTest,
  Player,
  RoleCategory,
  TrainingSession,
} from './types';
import { getPrimaryRole, getRoleCategory, ROLE_CATEGORY_LABELS } from './types';
import {
  aggregationRepository,
  type SeasonDataContext,
} from './repositories/aggregation-repository';
import { buildRoundLabelMap, getMatchOutcome } from './calendario-helpers';
import { activeInjury } from './player-utils';
import { baseUnit, formatValue, sortResults } from './test-utils';

export type CsvExportScope = 'all' | 'players' | 'matches' | 'trainings' | 'tests';
export type CsvCellValue = string | number | null | undefined;

export interface CsvFilePayload {
  filename: string;
  content: string;
  label: string;
  rowCount: number;
}

export const CSV_DELIMITER = ';';
export const UTF8_BOM = '\uFEFF';

const ROLE_ORDER: Record<RoleCategory, number> = {
  POR: 0,
  DIF: 1,
  CEN: 2,
  ATT: 3,
};

function sanitizeFormulaInjection(text: string): string {
  if (!text) return text;
  const first = text.charAt(0);
  if (first === '=' || first === '@' || first === '\t' || first === '\r') {
    return `'${text}`;
  }
  if ((first === '+' || first === '-') && text.length > 1) {
    const second = text.charAt(1);
    if (!/\d/.test(second) && second !== ' ') {
      return `'${text}`;
    }
  }
  return text;
}

export function formatCsvCell(value: CsvCellValue): string {
  if (value === null || value === undefined) return '';

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return '';
    if (Number.isInteger(value)) return String(value);
    return String(value).replace('.', ',');
  }

  const normalized = sanitizeFormulaInjection(
    value.replace(/\r?\n+/g, ' | ').trim()
  );

  if (
    normalized.includes(CSV_DELIMITER) ||
    normalized.includes('"') ||
    normalized.includes('\n') ||
    normalized.includes('\r')
  ) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }

  return normalized;
}

export function buildCsv(headers: string[], rows: CsvCellValue[][]): string {
  if (rows.length === 0) return '';
  const lines = [
    headers.map((h) => formatCsvCell(h)).join(CSV_DELIMITER),
    ...rows.map((row) => row.map((cell) => formatCsvCell(cell)).join(CSV_DELIMITER)),
  ];
  return `${UTF8_BOM}${lines.join('\r\n')}`;
}

export function slugifyFilenamePart(raw: string): string {
  const cleaned = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'stagione';
}

export function buildCsvFilename(
  section: 'rosa' | 'partite' | 'allenamenti' | 'test_fisici',
  seasonName: string,
  now: Date = new Date()
): string {
  const datePart = format(now, 'yyyy-MM-dd');
  return `pitchman_${section}_${slugifyFilenamePart(seasonName)}_${datePart}.csv`;
}

export function formatItalianDate(iso: string | undefined): string {
  if (!iso) return '';
  const parsed = parseISO(iso);
  if (!isValid(parsed)) {
    const fallback = new Date(iso);
    if (Number.isNaN(fallback.getTime())) return '';
    return format(fallback, 'dd/MM/yyyy');
  }
  return format(parsed, 'dd/MM/yyyy');
}

function getPlayerLastName(player: Pick<Player, 'name' | 'lastName'>): string {
  const last = player.lastName?.trim();
  if (last) return last;
  const parts = String(player.name ?? '').trim().split(/\s+/).filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] : '';
}

function getPlayerFirstName(player: Pick<Player, 'name' | 'firstName' | 'lastName'>): string {
  const first = player.firstName?.trim();
  if (first) return first;
  const parts = String(player.name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length > 1) return parts.slice(0, -1).join(' ');
  return '';
}

function formatTestCategory(raw: string): string {
  if (raw === 'velocita') return 'Velocità';
  if (raw === 'resistenza') return 'Resistenza';
  return raw;
}

function formatTestUnitLabel(unit: string): string {
  const base = baseUnit(unit);
  if (base === 'secondi') return 'Secondi';
  if (base === 'metri') return 'Metri';
  return 'Altro';
}

export function buildPlayersCsv(params: {
  players: Player[];
  detailedContext?: SeasonDataContext | null;
  sessions?: TrainingSession[];
  now?: Date;
}): string {
  const { players, detailedContext, sessions = [], now = new Date() } = params;
  if (players.length === 0) return '';

  const aggregatedMap = new Map<
    string,
    {
      appearances: number;
      goals: number;
      assists: number;
      avgMinutes: number;
      yellowCards: number;
      redCards: number;
      starter: number;
      subIn: number;
      bench: number;
      notCalledUp: number;
    }
  >();

  const totalMinutesMap = new Map<string, number>();

  if (detailedContext) {
    const aggregated = aggregationRepository.getPlayersAggregatedStatsFromContext(detailedContext);
    for (const row of aggregated) {
      aggregatedMap.set(row.playerId, {
        appearances: row.stats.appearances,
        goals: row.stats.goals,
        assists: row.stats.assists,
        avgMinutes: row.stats.avgMinutes,
        yellowCards: row.stats.yellowCards,
        redCards: row.stats.redCards,
        starter: row.usage?.starts ?? 0,
        subIn: row.usage?.subAppearances ?? 0,
        bench: row.usage?.bench ?? 0,
        notCalledUp: row.usage?.notConvoked ?? 0,
      });
    }

    for (const details of Object.values(detailedContext.matchesDetails)) {
      for (const stat of details.stats ?? []) {
        const prev = totalMinutesMap.get(stat.playerId) ?? 0;
        totalMinutesMap.set(stat.playerId, prev + Number(stat.minutesPlayed ?? 0));
      }
    }
  }

  const trainingMap = new Map<string, { present: number; late: number; absent: number }>();
  for (const session of sessions) {
    if (!session.attendances || session.attendances.length === 0) continue;
    for (const att of session.attendances) {
      const entry = trainingMap.get(att.playerId) ?? { present: 0, late: 0, absent: 0 };
      if (att.status === 'presente') entry.present += 1;
      else if (att.status === 'ritardo') entry.late += 1;
      else if (att.status === 'assente') entry.absent += 1;
      trainingMap.set(att.playerId, entry);
    }
  }

  const sortedPlayers = [...players].sort((a, b) => {
    const catA = ROLE_ORDER[getRoleCategory(getPrimaryRole(a))] ?? 99;
    const catB = ROLE_ORDER[getRoleCategory(getPrimaryRole(b))] ?? 99;
    if (catA !== catB) return catA - catB;
    const lastCmp = getPlayerLastName(a).localeCompare(getPlayerLastName(b), 'it');
    if (lastCmp !== 0) return lastCmp;
    return getPlayerFirstName(a).localeCompare(getPlayerFirstName(b), 'it');
  });

  const headers = [
    'Cognome',
    'Nome',
    'Ruolo Principale',
    'Altri Ruoli',
    'Reparto',
    'Presenze',
    'Titolare',
    'Subentrato',
    'Panchina',
    'Non Convocato',
    'Minuti Totali',
    'Minuti Medi',
    'Gol',
    'Assist',
    'Ammonizioni',
    'Espulsioni',
    'Allenamenti Presente',
    'Allenamenti Ritardo',
    'Allenamenti Assente',
    '% Presenza Allenamenti',
    'Stato',
  ];

  const rows: CsvCellValue[][] = sortedPlayers.map((player) => {
    const primaryRole = getPrimaryRole(player);
    const category = getRoleCategory(primaryRole);
    const otherRoles =
      player.roles && player.roles.length > 1
        ? player.roles.slice(1).join(', ')
        : player.secondaryRoles && player.secondaryRoles.length > 0
          ? player.secondaryRoles.join(', ')
          : '';

    const agg = aggregatedMap.get(player.id);
    const appearances = agg ? agg.appearances : (player.stats?.appearances ?? 0);
    const goals = agg ? agg.goals : (player.stats?.goals ?? 0);
    const assists = agg ? agg.assists : (player.stats?.assists ?? 0);
    const avgMinutes = agg ? agg.avgMinutes : (player.stats?.avgMinutes ?? 0);
    const yellowCards = agg ? agg.yellowCards : (player.stats?.yellowCards ?? 0);
    const redCards = agg ? agg.redCards : (player.stats?.redCards ?? 0);
    const totalMinutes = detailedContext
      ? (totalMinutesMap.get(player.id) ?? 0)
      : Math.round(avgMinutes * appearances);

    const tr = trainingMap.get(player.id) ?? { present: 0, late: 0, absent: 0 };
    const recorded = tr.present + tr.late + tr.absent;
    const attendancePct =
      recorded > 0 ? `${Math.round(((tr.present + tr.late) / recorded) * 100)}%` : '-';

    const injury = activeInjury(player, now);
    const status = injury
      ? `Infortunato fino al ${formatItalianDate(injury.endDate)}`
      : 'Disponibile';

    return [
      getPlayerLastName(player),
      getPlayerFirstName(player),
      primaryRole,
      otherRoles,
      ROLE_CATEGORY_LABELS[category],
      appearances,
      agg ? agg.starter : '',
      agg ? agg.subIn : '',
      agg ? agg.bench : '',
      agg ? agg.notCalledUp : '',
      totalMinutes,
      Math.round(avgMinutes),
      goals,
      assists,
      yellowCards,
      redCards,
      tr.present,
      tr.late,
      tr.absent,
      attendancePct,
      status,
    ];
  });

  return buildCsv(headers, rows);
}

export function buildMatchesCsv(params: {
  matches: Match[];
  detailedContext?: SeasonDataContext | null;
  players?: Player[];
}): string {
  const { matches, detailedContext, players = [] } = params;
  if (matches.length === 0) return '';

  const sorted = [...matches].sort(
    (a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime()
  );
  const roundLabelMap = buildRoundLabelMap(sorted);
  const playerSurnameMap = new Map(players.map((p) => [p.id, getPlayerLastName(p)]));

  const headers = [
    'Giornata',
    'Data',
    'Competizione',
    'Sede',
    'Avversario',
    'Stato',
    'Esito',
    'Gol Fatti',
    'Gol Subiti',
    'Differenza Reti',
    'Punteggio',
    'Durata (min)',
    'Modulo',
    'Marcatori',
    'Note',
  ];

  const rows: CsvCellValue[][] = sorted.map((match) => {
    const isPlayed = match.status === 'completed' || !!match.result;
    const statusLabel = isPlayed
      ? 'Conclusa'
      : match.status === 'canceled'
        ? 'Annullata'
        : 'Programmata';

    const teamGoals = isPlayed
      ? match.isHome
        ? Number(match.result?.home ?? 0)
        : Number(match.result?.away ?? 0)
      : null;
    const oppGoals = isPlayed
      ? match.isHome
        ? Number(match.result?.away ?? 0)
        : Number(match.result?.home ?? 0)
      : null;

    const outcomeCode = isPlayed ? getMatchOutcome(match) : null;
    const outcomeLabel =
      outcomeCode === 'V'
        ? 'Vittoria'
        : outcomeCode === 'N'
          ? 'Pareggio'
          : outcomeCode === 'P'
            ? 'Sconfitta'
            : '-';

    const scoreText =
      isPlayed && teamGoals !== null && oppGoals !== null
        ? `${teamGoals} - ${oppGoals}`
        : '-';
    const diff =
      isPlayed && teamGoals !== null && oppGoals !== null
        ? teamGoals - oppGoals
        : '';

    const details = detailedContext?.matchesDetails?.[match.id];
    const formation = details?.lineup?.formation ?? '-';

    let scorers = '';
    if (details?.events && details.events.length > 0) {
      const ourTeam = match.isHome ? 'home' : 'away';
      const oppTeam = match.isHome ? 'away' : 'home';
      scorers = details.events
        .filter(
          (e) =>
            (e.type === 'goal' && e.team === ourTeam) ||
            (e.type === 'own_goal' && e.team === oppTeam)
        )
        .map((e) => {
          if (e.type === 'own_goal') {
            return e.minute !== null ? `Autogol (${e.minute}')` : 'Autogol';
          }
          const byId = e.playerId ? playerSurnameMap.get(e.playerId) : '';
          const scorer = byId || e.playerName || 'Gol';
          return e.minute !== null ? `${scorer} (${e.minute}')` : scorer;
        })
        .join(', ');
    }

    return [
      roundLabelMap.get(match.id) ?? '',
      formatItalianDate(match.date),
      match.type,
      match.isHome ? 'Casa' : 'Trasferta',
      match.opponent,
      statusLabel,
      outcomeLabel,
      teamGoals ?? '',
      oppGoals ?? '',
      diff,
      scoreText,
      match.duration ?? '',
      formation,
      scorers,
      match.notes ?? '',
    ];
  });

  return buildCsv(headers, rows);
}

export function buildTrainingsCsv(params: {
  sessions: TrainingSession[];
  totalPlayers: number;
}): string {
  const { sessions, totalPlayers } = params;
  if (sessions.length === 0) return '';

  const sorted = [...sessions].sort((a, b) => {
    const cmp = a.date.localeCompare(b.date);
    if (cmp !== 0) return cmp;
    return (a.index ?? 0) - (b.index ?? 0);
  });

  const headers = [
    'Seduta',
    'Data',
    'Focus',
    'Esercizi',
    'Presenti',
    'Ritardi',
    'Assenti',
    '% Presenza',
    'Note',
  ];

  const rows: CsvCellValue[][] = sorted.map((session) => {
    const exercisesCount =
      (session.exercises?.length ?? 0) || (session.exerciseIds?.length ?? 0);

    let present = 0;
    let late = 0;
    let absent = 0;
    for (const att of session.attendances ?? []) {
      if (att.status === 'presente') present += 1;
      else if (att.status === 'ritardo') late += 1;
      else if (att.status === 'assente') absent += 1;
    }

    const recorded = present + late + absent;
    const denom = Math.max(totalPlayers, recorded);
    const pct =
      recorded > 0 && denom > 0
        ? `${Math.round(((present + late) / denom) * 100)}%`
        : '-';

    return [
      session.index ? `#${session.index}` : '',
      formatItalianDate(session.date),
      session.focus ?? '',
      exercisesCount,
      recorded > 0 ? present : '',
      recorded > 0 ? late : '',
      recorded > 0 ? absent : '',
      pct,
      session.notes ?? '',
    ];
  });

  return buildCsv(headers, rows);
}

export function buildPhysicalTestsCsv(params: {
  tests: PhysicalTest[];
  players: Player[];
}): string {
  const { tests, players } = params;
  if (tests.length === 0) return '';

  const playerMap = new Map(players.map((p) => [p.id, p]));
  const getPlayerLabel = (id: string) => {
    const p = playerMap.get(id);
    return p ? `${getPlayerLastName(p)} ${getPlayerFirstName(p)}`.trim() : id;
  };

  // Assign chronological SET N per test name
  const grouped = new Map<string, PhysicalTest[]>();
  for (const t of tests) {
    const key = t.name.trim().toLowerCase();
    const list = grouped.get(key) ?? [];
    list.push(t);
    grouped.set(key, list);
  }

  const setNumberMap = new Map<string, number>();
  for (const list of grouped.values()) {
    list.sort((a, b) => a.date.localeCompare(b.date));
    list.forEach((t, idx) => setNumberMap.set(t.id, idx + 1));
  }

  const sortedTests = [...tests].sort((a, b) => {
    const nameCmp = a.name.localeCompare(b.name, 'it');
    if (nameCmp !== 0) return nameCmp;
    return a.date.localeCompare(b.date);
  });

  const headers = [
    'Test',
    'Categoria',
    'Set',
    'Data',
    'Posizione',
    'Cognome',
    'Nome',
    'Risultato',
    'Valore',
    'Unità',
  ];

  const rows: CsvCellValue[][] = [];
  for (const test of sortedTests) {
    if (!test.results || test.results.length === 0) continue;
    const ranked = sortResults(test.results, test.unit, getPlayerLabel);
    const setNum = setNumberMap.get(test.id) ?? 1;
    const category = formatTestCategory(test.type);
    const unitLabel = formatTestUnitLabel(test.unit);
    const dateLabel = formatItalianDate(test.date);

    ranked.forEach((entry, idx) => {
      const player = playerMap.get(entry.playerId);
      rows.push([
        test.name,
        category,
        `SET ${setNum}`,
        dateLabel,
        idx + 1,
        player ? getPlayerLastName(player) : entry.playerName,
        player ? getPlayerFirstName(player) : '',
        formatValue(entry.value, test.unit),
        Number(entry.value.toFixed(2)),
        unitLabel,
      ]);
    });
  }

  return buildCsv(headers, rows);
}
