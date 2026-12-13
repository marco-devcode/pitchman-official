import {
  buildTeamInsights,
  computeFormStreakLabel,
  computeRecordSummary,
  computeSquadAvailability,
  computeWeeklyTrainingAttendance,
  formatCompactRecordLine,
  formatShortPlayerName,
} from './dashboard-helpers';
import type { AdvancedStatsLeaderboard, Match, Player, TrainingSession } from './types';
import type { RecentMatchItem } from './calendario-helpers';

const makePlayer = (id: string, firstName: string, lastName: string, injuries?: Player['injuries']): Player => ({
  id,
  userId: 'u1',
  teamOwnerId: 'u1',
  teamId: 's1',
  seasonId: 's1',
  name: `${firstName} ${lastName}`,
  firstName,
  lastName,
  roles: ['CDC'],
  stats: { appearances: 0, goals: 0, assists: 0, avgMinutes: 0 },
  injuries,
});

const makeSession = (
  id: string,
  date: string,
  attendances: TrainingSession['attendances']
): TrainingSession => ({
  id,
  index: 1,
  date,
  seasonId: 's1',
  userId: 'u1',
  attendances,
});

describe('dashboard-helpers', () => {
  describe('formatShortPlayerName', () => {
    it('formats firstName and lastName as initial + surname', () => {
      expect(formatShortPlayerName({ name: 'Marco Rossi', firstName: 'Marco', lastName: 'Rossi' })).toBe('M. Rossi');
      expect(formatShortPlayerName({ name: 'Solo Nome' })).toBe('Solo Nome');
    });
  });

  describe('computeWeeklyTrainingAttendance', () => {
    const refDate = new Date('2026-12-16T12:00:00Z'); // Wednesday
    const players = [
      makePlayer('p1', 'Marco', 'Rossi'),
      makePlayer('p2', 'Luca', 'Bianchi'),
      makePlayer('p3', 'Andrea', 'Conti'),
    ];

    it('returns hasData false when no recorded sessions fall in the current week', () => {
      const sessions = [
        makeSession('t-prev', '2026-12-13', [{ playerId: 'p1', status: 'presente' }]), // previous Sunday
        makeSession('t-empty', '2026-12-15', []),
      ];
      const result = computeWeeklyTrainingAttendance(sessions, players, refDate);
      expect(result.hasData).toBe(false);
      expect(result.sessionsRecorded).toBe(0);
      expect(result.fullAttendanceCount).toBe(0);
    });

    it('counts presente and ritardo across recorded sessions in the Mon-Sun week', () => {
      const sessions = [
        makeSession('t1', '2026-12-14', [
          { playerId: 'p1', status: 'presente' },
          { playerId: 'p2', status: 'ritardo' },
          { playerId: 'p3', status: 'assente' },
        ]),
        makeSession('t2', '2026-12-16', [
          { playerId: 'p1', status: 'presente' },
          { playerId: 'p2', status: 'assente' },
          { playerId: 'p3', status: 'presente' },
        ]),
        // Outside current week
        makeSession('t3', '2026-12-10', [
          { playerId: 'p1', status: 'assente' },
        ]),
      ];

      const result = computeWeeklyTrainingAttendance(sessions, players, refDate);
      expect(result.hasData).toBe(true);
      expect(result.sessionsRecorded).toBe(2);
      expect(result.fullAttendanceCount).toBe(1); // only p1 attended both
      expect(result.totalPlayers).toBe(3);
      expect(result.avgPresentCount).toBe(2);
      expect(result.avgAttendancePct).toBe(67);
    });
  });

  describe('computeSquadAvailability', () => {
    const refDate = new Date('2026-12-13T12:00:00Z');

    it('handles zero active injuries cleanly', () => {
      const players = [
        makePlayer('p1', 'Marco', 'Rossi', [{ id: 'i1', startDate: '2026-11-01', endDate: '2026-11-10' }]),
        makePlayer('p2', 'Luca', 'Bianchi'),
      ];
      const result = computeSquadAvailability(players, refDate);
      expect(result.total).toBe(2);
      expect(result.available).toBe(2);
      expect(result.injured).toHaveLength(0);
      expect(result.injuredNamesSummary).toBe('');
    });

    it('sorts active injuries by soonest return and summarizes up to 2 surnames', () => {
      const players = [
        makePlayer('p1', 'Marco', 'Rossi', [{ id: 'i1', startDate: '2026-12-01', endDate: '2026-12-20' }]),
        makePlayer('p2', 'Luca', 'Ferri', [{ id: 'i2', startDate: '2026-12-10', endDate: '2026-12-15' }]),
        makePlayer('p3', 'Giacomo', 'Esposito', [{ id: 'i3', startDate: '2026-12-05', endDate: '2026-12-17' }]),
        makePlayer('p4', 'Andrea', 'Conti'),
      ];
      const result = computeSquadAvailability(players, refDate);
      expect(result.total).toBe(4);
      expect(result.available).toBe(1);
      expect(result.injured.map((i) => i.player.lastName)).toEqual(['Ferri', 'Esposito', 'Rossi']);
      expect(result.injured[0].daysRemaining).toBe(2);
      expect(result.injuredNamesSummary).toBe('Ferri, Esposito +1');
    });
  });

  describe('computeRecordSummary and streak labels', () => {
    it('computes points, ppg, winRatePct, goalDiff, and bar percentages', () => {
      const summary = computeRecordSummary({
        wins: 9,
        draws: 2,
        losses: 3,
        goalsFor: 29,
        goalsAgainst: 14,
        matchesPlayed: 14,
      });
      expect(summary.points).toBe(29);
      expect(summary.ppg).toBe('2.07');
      expect(summary.winRatePct).toBe(64);
      expect(summary.goalDiff).toBe(15);
    });

    it('formats streak labels and compact record lines', () => {
      const baseMatch = {} as Match;
      const makeItems = (outcomes: Array<'V' | 'N' | 'P'>): RecentMatchItem[] =>
        outcomes.map((outcome) => ({ match: baseMatch, outcome }));

      expect(computeFormStreakLabel([])).toBe('Nessuna gara');
      expect(computeFormStreakLabel(makeItems(['N', 'V', 'V']))).toBe('Serie: 2V');
      expect(computeFormStreakLabel(makeItems(['V', 'P', 'P', 'P']))).toBe('Serie: 3P');
      expect(computeFormStreakLabel(makeItems(['P', 'V', 'N']))).toBe('Imbattuti 2');
      expect(computeFormStreakLabel(makeItems(['V']))).toBe('Ultima: Vittoria');
      expect(formatCompactRecordLine(null)).toBe('Nessuna gara');
      expect(
        formatCompactRecordLine({ wins: 5, draws: 1, losses: 1, goalsFor: 17, goalsAgainst: 6, matchesPlayed: 7 })
      ).toBe('5V 1N 1P · 17-6');
    });
  });

  describe('buildTeamInsights', () => {
    it('builds all 4 insights when data is present', () => {
      const players = [
        makePlayer('p1', 'Marco', 'Rossi'),
        makePlayer('p2', 'Luca', 'Ferri', [{ id: 'i1', startDate: '2026-12-10', endDate: '2026-12-17' }]),
        makePlayer('p3', 'Andrea', 'Conti'),
        makePlayer('p4', 'Filippo', 'De Luca'),
      ];
      const refDate = new Date('2026-12-13T12:00:00Z');
      const availability = computeSquadAvailability(players, refDate);
      const weeklyAttendance = {
        sessionsRecorded: 2,
        fullAttendanceCount: 3,
        totalPlayers: 4,
        avgAttendancePct: 88,
        avgPresentCount: 4,
        hasData: true,
      };
      const advancedLeaderboard: AdvancedStatsLeaderboard = {
        generatedAt: '2026-12-13T12:00:00Z',
        seasonId: 's1',
        filters: { minStarterApps: 1, minPairMatches: 2 },
        bestCbPair: [
          {
            pairKey: 'p3_p4',
            playerIds: ['p3', 'p4'],
            matchesTogether: 7,
            goalsConceded: 4,
            goalsConcededPerMatch: 0.57,
          },
        ],
        bestCbTrio: [],
        bestGaPerStarter: [],
        decisiveGoalsLeaders: [],
        lowestStarterLossRate: [],
      };

      const insights = buildTeamInsights({
        availability,
        weeklyAttendance,
        playerLeaderboard: [
          { playerId: 'p1', name: 'Marco Rossi', lastName: 'Rossi', stats: { yellowCards: 3, redCards: 0 } },
        ],
        advancedLeaderboard,
        players,
      });

      expect(insights.map((i) => i.kind)).toEqual(['injury', 'discipline', 'training', 'defense']);
      expect(insights[0].description).toContain('Ferri rientra tra 4 gg');
      expect(insights[1].description).toContain('Rossi (3G)');
      expect(insights[2].description).toContain('88%');
      expect(insights[3].description).toContain('Conti + De Luca: 0.57 GS/gara');
    });

    it('omits insights cleanly when no signals exist', () => {
      const insights = buildTeamInsights({
        availability: { total: 0, available: 0, injured: [], injuredNamesSummary: '' },
        weeklyAttendance: {
          sessionsRecorded: 0,
          fullAttendanceCount: 0,
          totalPlayers: 0,
          avgAttendancePct: 0,
          avgPresentCount: 0,
          hasData: false,
        },
        playerLeaderboard: [],
        advancedLeaderboard: null,
        players: [],
      });
      expect(insights).toEqual([]);
    });
  });
});
