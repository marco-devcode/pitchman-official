import {
  differenceInCalendarDays,
  endOfWeek,
  isValid,
  isWithinInterval,
  parseISO,
  startOfDay,
  startOfWeek,
} from 'date-fns';
import type {
  AdvancedStatsLeaderboard,
  InjuryPeriod,
  Player,
  TrainingSession,
} from './types';
import type { TeamStatsRecord } from './repositories/aggregation-repository';
import type { RecentMatchItem } from './calendario-helpers';
import { activeInjury } from './player-utils';

export interface WeeklyTrainingAttendance {
  sessionsRecorded: number;
  fullAttendanceCount: number;
  totalPlayers: number;
  avgAttendancePct: number;
  avgPresentCount: number;
  hasData: boolean;
}

export interface ActiveInjuryEntry {
  player: Player;
  injury: InjuryPeriod;
  daysRemaining: number;
}

export interface SquadAvailability {
  total: number;
  available: number;
  injured: ActiveInjuryEntry[];
  injuredNamesSummary: string;
}

export interface RecordSummary {
  points: number;
  ppg: string;
  winRatePct: number;
  goalDiff: number;
  winPct: number;
  drawPct: number;
  lossPct: number;
}

export type TeamInsightKind = 'injury' | 'discipline' | 'training' | 'defense';

export interface TeamInsightItem {
  id: string;
  kind: TeamInsightKind;
  title: string;
  description: string;
  href: string;
}

export interface DisciplinePlayerEntry {
  playerId: string;
  name: string;
  firstName?: string;
  lastName?: string;
  stats: {
    yellowCards: number;
    redCards: number;
  };
}

export function getShortSurname(player: Pick<Player, 'name' | 'lastName'>): string {
  const last = player.lastName?.trim();
  if (last) return last;
  const parts = String(player.name ?? '').trim().split(/\s+/).filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] : 'Atleta';
}

export function formatShortPlayerName(player: {
  name: string;
  firstName?: string;
  lastName?: string;
}): string {
  const first = player.firstName?.trim();
  const last = player.lastName?.trim();
  if (first && last) {
    return `${first.charAt(0).toUpperCase()}. ${last}`;
  }
  return player.name?.trim() || 'Atleta';
}

export function computeWeeklyTrainingAttendance(
  sessions: TrainingSession[],
  players: Player[],
  now: Date = new Date()
): WeeklyTrainingAttendance {
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

  const recordedSessions = sessions.filter((s) => {
    if (!s.attendances || s.attendances.length === 0) return false;
    const parsed = parseISO(s.date);
    if (!isValid(parsed)) return false;
    return isWithinInterval(parsed, { start: weekStart, end: weekEnd });
  });

  const totalPlayers = players.length;
  const sessionsRecorded = recordedSessions.length;

  if (sessionsRecorded === 0 || totalPlayers === 0) {
    return {
      sessionsRecorded,
      fullAttendanceCount: 0,
      totalPlayers,
      avgAttendancePct: 0,
      avgPresentCount: 0,
      hasData: false,
    };
  }

  let totalPresentAcrossSessions = 0;
  const sessionPresenceMaps = recordedSessions.map((session) => {
    const presentIds = new Set<string>();
    for (const att of session.attendances ?? []) {
      if (att.status === 'presente' || att.status === 'ritardo') {
        presentIds.add(att.playerId);
      }
    }
    return presentIds;
  });

  let fullAttendanceCount = 0;
  for (const player of players) {
    let attendedCount = 0;
    for (const presentSet of sessionPresenceMaps) {
      if (presentSet.has(player.id)) {
        attendedCount += 1;
        totalPresentAcrossSessions += 1;
      }
    }
    if (attendedCount === sessionsRecorded) {
      fullAttendanceCount += 1;
    }
  }

  const avgPresentCount = Math.round(totalPresentAcrossSessions / sessionsRecorded);
  const avgAttendancePct = Math.round(
    (totalPresentAcrossSessions / (sessionsRecorded * totalPlayers)) * 100
  );

  return {
    sessionsRecorded,
    fullAttendanceCount,
    totalPlayers,
    avgAttendancePct,
    avgPresentCount,
    hasData: true,
  };
}

export function computeSquadAvailability(
  players: Player[],
  now: Date = new Date()
): SquadAvailability {
  const today = startOfDay(now);
  const injured: ActiveInjuryEntry[] = [];

  for (const player of players) {
    const injury = activeInjury(player, now);
    if (!injury) continue;
    const endParsed = parseISO(injury.endDate);
    const daysRemaining = isValid(endParsed)
      ? Math.max(0, differenceInCalendarDays(endParsed, today))
      : 0;
    injured.push({ player, injury, daysRemaining });
  }

  injured.sort((a, b) => a.daysRemaining - b.daysRemaining);

  const total = players.length;
  const available = Math.max(0, total - injured.length);

  let injuredNamesSummary = '';
  if (injured.length > 0) {
    const visible = injured.slice(0, 2).map((entry) => getShortSurname(entry.player));
    const remaining = injured.length - visible.length;
    injuredNamesSummary = remaining > 0 ? `${visible.join(', ')} +${remaining}` : visible.join(', ');
  }

  return {
    total,
    available,
    injured,
    injuredNamesSummary,
  };
}

export function computeRecordSummary(
  record: Pick<TeamStatsRecord, 'wins' | 'draws' | 'losses' | 'goalsFor' | 'goalsAgainst' | 'matchesPlayed'>
): RecordSummary {
  const total = record.matchesPlayed;
  const points = record.wins * 3 + record.draws;
  const ppg = total > 0 ? (points / total).toFixed(2) : '0.00';
  const winRatePct = total > 0 ? Math.round((record.wins / total) * 100) : 0;
  const goalDiff = record.goalsFor - record.goalsAgainst;

  return {
    points,
    ppg,
    winRatePct,
    goalDiff,
    winPct: total > 0 ? (record.wins / total) * 100 : 0,
    drawPct: total > 0 ? (record.draws / total) * 100 : 0,
    lossPct: total > 0 ? (record.losses / total) * 100 : 0,
  };
}

export function computeFormStreakLabel(recent: RecentMatchItem[]): string {
  if (recent.length === 0) return 'Nessuna gara';

  const latest = recent[recent.length - 1].outcome;

  let winStreak = 0;
  for (let i = recent.length - 1; i >= 0 && recent[i].outcome === 'V'; i -= 1) {
    winStreak += 1;
  }
  if (winStreak >= 2) return `Serie: ${winStreak}V`;

  let lossStreak = 0;
  for (let i = recent.length - 1; i >= 0 && recent[i].outcome === 'P'; i -= 1) {
    lossStreak += 1;
  }
  if (lossStreak >= 2) return `Serie: ${lossStreak}P`;

  let unbeaten = 0;
  for (let i = recent.length - 1; i >= 0 && (recent[i].outcome === 'V' || recent[i].outcome === 'N'); i -= 1) {
    unbeaten += 1;
  }
  if (unbeaten >= 2) return `Imbattuti ${unbeaten}`;

  if (latest === 'V') return 'Ultima: Vittoria';
  if (latest === 'P') return 'Ultima: Sconfitta';
  return 'Ultima: Pareggio';
}

export function formatCompactRecordLine(record: TeamStatsRecord | null | undefined): string {
  if (!record || record.matchesPlayed === 0) return 'Nessuna gara';
  return `${record.wins}V ${record.draws}N ${record.losses}P · ${record.goalsFor}-${record.goalsAgainst}`;
}

export function buildTeamInsights(params: {
  availability: SquadAvailability;
  weeklyAttendance: WeeklyTrainingAttendance;
  playerLeaderboard: DisciplinePlayerEntry[];
  advancedLeaderboard: AdvancedStatsLeaderboard | null;
  players: Player[];
}): TeamInsightItem[] {
  const { availability, weeklyAttendance, playerLeaderboard, advancedLeaderboard, players } = params;
  const insights: TeamInsightItem[] = [];

  if (availability.injured.length > 0) {
    const parts = availability.injured.slice(0, 2).map((entry) => {
      const surname = getShortSurname(entry.player);
      if (entry.daysRemaining === 0) return `${surname} rientra oggi`;
      if (entry.daysRemaining === 1) return `${surname} rientra domani`;
      return `${surname} rientra tra ${entry.daysRemaining} gg`;
    });
    const extra = availability.injured.length > 2 ? ` (+${availability.injured.length - 2})` : '';
    insights.push({
      id: 'injury',
      kind: 'injury',
      title: 'Infermeria',
      description: `${parts.join(' · ')}${extra}`,
      href: '/membri',
    });
  }

  const flaggedDiscipline = playerLeaderboard
    .filter((entry) => entry.stats.yellowCards >= 2 || entry.stats.redCards >= 1)
    .sort((a, b) => {
      if (b.stats.redCards !== a.stats.redCards) return b.stats.redCards - a.stats.redCards;
      return b.stats.yellowCards - a.stats.yellowCards;
    })
    .slice(0, 2);

  if (flaggedDiscipline.length > 0) {
    const labels = flaggedDiscipline.map((entry) => {
      const surname = getShortSurname({ name: entry.name, lastName: entry.lastName ?? '' });
      const cards: string[] = [];
      if (entry.stats.yellowCards > 0) cards.push(`${entry.stats.yellowCards}G`);
      if (entry.stats.redCards > 0) cards.push(`${entry.stats.redCards}R`);
      return `${surname} (${cards.join('/')})`;
    });
    insights.push({
      id: 'discipline',
      kind: 'discipline',
      title: 'Disciplina',
      description: `Cartellini: ${labels.join(', ')}`,
      href: '/statistiche',
    });
  }

  if (weeklyAttendance.hasData) {
    insights.push({
      id: 'training',
      kind: 'training',
      title: 'Allenamenti',
      description: `Presenza media settimana: ${weeklyAttendance.avgAttendancePct}% (${weeklyAttendance.avgPresentCount}/${weeklyAttendance.totalPlayers} atleti)`,
      href: '/allenamento',
    });
  }

  const bestPair = advancedLeaderboard?.bestCbPair?.[0];
  if (bestPair && bestPair.playerIds.length >= 2) {
    const playerMap = new Map(players.map((p) => [p.id, p]));
    const p1 = playerMap.get(bestPair.playerIds[0]);
    const p2 = playerMap.get(bestPair.playerIds[1]);
    const n1 = p1 ? getShortSurname(p1) : 'DC';
    const n2 = p2 ? getShortSurname(p2) : 'DC';
    insights.push({
      id: 'defense',
      kind: 'defense',
      title: 'Coppia Difensiva',
      description: `${n1} + ${n2}: ${bestPair.goalsConcededPerMatch.toFixed(2)} GS/gara in ${bestPair.matchesTogether} gare`,
      href: '/statistiche',
    });
  }

  return insights;
}
