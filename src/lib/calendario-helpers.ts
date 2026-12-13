import { addDays, format, isSameDay, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';
import type { Match, MatchType } from './types';

export type MatchOutcomeCode = 'V' | 'N' | 'P';

export interface RecentMatchItem {
  match: Match;
  outcome: MatchOutcomeCode;
}

export function getMatchOutcome(
  match: Pick<Match, 'resultType' | 'result' | 'isHome'>
): MatchOutcomeCode | null {
  if (match.resultType === 'W') return 'V';
  if (match.resultType === 'L') return 'P';
  if (match.resultType === 'D') return 'N';

  if (match.result) {
    const teamGoals = match.isHome ? match.result.home : match.result.away;
    const oppGoals = match.isHome ? match.result.away : match.result.home;
    if (teamGoals > oppGoals) return 'V';
    if (teamGoals < oppGoals) return 'P';
    return 'N';
  }

  return null;
}

export function getMatchRoundPrefix(type: MatchType): string {
  switch (type) {
    case 'Campionato':
      return 'G';
    case 'Torneo':
      return 'T';
    case 'Amichevole':
      return 'A';
    default: {
      const fallback = String(type ?? '').trim().charAt(0).toUpperCase();
      return fallback || 'G';
    }
  }
}

export function buildRoundLabelMap(sortedMatches: Match[]): Map<string, string> {
  const counts = new Map<MatchType, number>();
  const labels = new Map<string, string>();

  for (const match of sortedMatches) {
    const nextCount = (counts.get(match.type) ?? 0) + 1;
    counts.set(match.type, nextCount);
    labels.set(match.id, `${getMatchRoundPrefix(match.type)}${nextCount}`);
  }

  return labels;
}

export function getRecentCompletedMatches(
  sortedMatches: Match[],
  limit = 5
): RecentMatchItem[] {
  const completed = sortedMatches
    .filter((m) => m.status === 'completed' || !!m.result)
    .sort((a, b) => parseISO(b.date).getTime() - parseISO(a.date).getTime())
    .slice(0, limit)
    .reverse();

  return completed.map((match) => ({
    match,
    outcome: getMatchOutcome(match) ?? 'N',
  }));
}

export function formatNextMatchBadge(isoDate: string, now: Date = new Date()): string {
  const date = parseISO(isoDate);
  const shortDate = format(date, 'dd MMM', { locale: it });

  if (isSameDay(date, now)) {
    return `Oggi · ${shortDate}`;
  }
  if (isSameDay(date, addDays(now, 1))) {
    return `Domani · ${shortDate}`;
  }
  return shortDate;
}
