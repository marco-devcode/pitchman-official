import {
  buildRoundLabelMap,
  formatNextMatchBadge,
  getMatchOutcome,
  getRecentCompletedMatches,
} from './calendario-helpers';
import type { Match } from './types';

function makeMatch(overrides: Partial<Match> = {}): Match {
  return {
    id: overrides.id ?? 'm1',
    userId: 'u1',
    teamOwnerId: 'u1',
    teamId: 't1',
    seasonId: 's1',
    opponent: overrides.opponent ?? 'Avversario',
    date: overrides.date ?? '2026-10-10T15:00:00.000Z',
    isHome: overrides.isHome ?? true,
    type: overrides.type ?? 'Campionato',
    duration: 90,
    status: overrides.status ?? 'completed',
    result: overrides.result,
    resultType: overrides.resultType,
    ...overrides,
  };
}

describe('calendario-helpers', () => {
  describe('getMatchOutcome', () => {
    it('prefers explicit resultType when present', () => {
      expect(getMatchOutcome({ resultType: 'W', isHome: true })).toBe('V');
      expect(getMatchOutcome({ resultType: 'D', isHome: true })).toBe('N');
      expect(getMatchOutcome({ resultType: 'L', isHome: false })).toBe('P');
    });

    it('derives outcome from result respecting home and away perspective', () => {
      expect(getMatchOutcome({ isHome: true, result: { home: 3, away: 1 } })).toBe('V');
      expect(getMatchOutcome({ isHome: true, result: { home: 1, away: 2 } })).toBe('P');
      expect(getMatchOutcome({ isHome: false, result: { home: 0, away: 1 } })).toBe('V');
      expect(getMatchOutcome({ isHome: false, result: { home: 2, away: 1 } })).toBe('P');
      expect(getMatchOutcome({ isHome: false, result: { home: 1, away: 1 } })).toBe('N');
    });

    it('returns null when neither resultType nor result is set', () => {
      expect(getMatchOutcome({ isHome: true })).toBeNull();
    });
  });

  describe('buildRoundLabelMap', () => {
    it('assigns independent sequential prefixes per match type', () => {
      const matches: Match[] = [
        makeMatch({ id: 'c1', type: 'Campionato', date: '2026-09-01' }),
        makeMatch({ id: 'a1', type: 'Amichevole', date: '2026-09-05' }),
        makeMatch({ id: 'c2', type: 'Campionato', date: '2026-09-12' }),
        makeMatch({ id: 't1', type: 'Torneo', date: '2026-09-18' }),
      ];

      const map = buildRoundLabelMap(matches);
      expect(map.get('c1')).toBe('G1');
      expect(map.get('c2')).toBe('G2');
      expect(map.get('a1')).toBe('A1');
      expect(map.get('t1')).toBe('T1');
    });
  });

  describe('getRecentCompletedMatches', () => {
    it('returns up to limit completed matches in oldest-to-newest order', () => {
      const matches: Match[] = [
        makeMatch({ id: 'm1', date: '2026-09-01', result: { home: 1, away: 0 } }),
        makeMatch({ id: 'm2', date: '2026-09-08', result: { home: 2, away: 2 } }),
        makeMatch({ id: 'm3', date: '2026-09-15', result: { home: 0, away: 1 } }),
        makeMatch({ id: 'm4', date: '2026-09-22', result: { home: 3, away: 0 } }),
        makeMatch({ id: 'm5', date: '2026-09-29', result: { home: 1, away: 2 } }),
        makeMatch({ id: 'm6', date: '2026-10-06', result: { home: 4, away: 0 } }),
        makeMatch({ id: 'm7', date: '2026-10-13', status: 'scheduled' }),
      ];

      const recent = getRecentCompletedMatches(matches, 5);
      expect(recent.map((r) => r.match.id)).toEqual(['m2', 'm3', 'm4', 'm5', 'm6']);
      expect(recent.map((r) => r.outcome)).toEqual(['N', 'P', 'V', 'P', 'V']);
    });
  });

  describe('formatNextMatchBadge', () => {
    it('formats today, tomorrow and future dates cleanly in Italian', () => {
      const now = new Date('2026-12-12T10:00:00.000Z');
      expect(formatNextMatchBadge('2026-12-12', now)).toBe('Oggi · 12 dic');
      expect(formatNextMatchBadge('2026-12-13', now)).toBe('Domani · 13 dic');
      expect(formatNextMatchBadge('2026-12-20', now)).toBe('20 dic');
    });
  });
});
