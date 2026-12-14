import {
  buildCsv,
  buildCsvFilename,
  buildMatchesCsv,
  buildPhysicalTestsCsv,
  buildPlayersCsv,
  buildTrainingsCsv,
  formatCsvCell,
  UTF8_BOM,
} from './csv-export';
import type { Match, PhysicalTest, Player, TrainingSession } from './types';
import type { SeasonDataContext } from './repositories/aggregation-repository';

const makePlayer = (
  id: string,
  firstName: string,
  lastName: string,
  roles: Player['roles'],
  injuries?: Player['injuries']
): Player => ({
  id,
  userId: 'secret-uid-123',
  teamOwnerId: 'secret-owner-999',
  teamId: 'secret-team-1',
  seasonId: 'secret-season-1',
  name: `${firstName} ${lastName}`,
  firstName,
  lastName,
  roles,
  stats: { appearances: 0, goals: 0, assists: 0, avgMinutes: 0 },
  injuries,
});

describe('csv-export', () => {
  describe('formatCsvCell and buildCsv', () => {
    it('formats Italian decimals, quotes delimiters, flattens newlines, and neutralizes formulas', () => {
      expect(formatCsvCell(null)).toBe('');
      expect(formatCsvCell(undefined)).toBe('');
      expect(formatCsvCell(12)).toBe('12');
      expect(formatCsvCell(12.55)).toBe('12,55');
      expect(formatCsvCell('Nota; con "virgolette"')).toBe('"Nota; con ""virgolette"""');
      expect(formatCsvCell('Riga 1\nRiga 2')).toBe('Riga 1 | Riga 2');
      expect(formatCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
      expect(formatCsvCell('@cmd')).toBe("'@cmd");
      expect(formatCsvCell('+5')).toBe('+5');
    });

    it('emits UTF-8 BOM, semicolon delimiter, and CRLF line endings', () => {
      const csv = buildCsv(['Col1', 'Col2'], [['A', 1.5]]);
      expect(csv.startsWith(UTF8_BOM)).toBe(true);
      expect(csv.slice(1)).toBe('Col1;Col2\r\nA;1,5');
    });

    it('builds clean slugified filenames', () => {
      const name = buildCsvFilename('rosa', 'Stagione 2026/27 - Èlite', new Date('2026-12-14T10:00:00Z'));
      expect(name).toBe('pitchman_rosa_stagione-2026-27-elite_2026-12-14.csv');
    });
  });

  describe('buildPlayersCsv', () => {
    it('outputs readable stats sorted by role category without internal IDs', () => {
      const players = [
        makePlayer('p-att', 'Marco', 'Rossi', ['ATT']),
        makePlayer('p-por', 'Luca', 'Bianchi', ['POR'], [
          { id: 'inj1', startDate: '2026-12-10', endDate: '2026-12-20' },
        ]),
      ];
      const matches: Match[] = [
        {
          id: 'm1',
          userId: 'u1',
          teamOwnerId: 'u1',
          teamId: 's1',
          seasonId: 's1',
          opponent: 'Cinisello',
          date: '2026-12-06',
          isHome: true,
          type: 'Campionato',
          duration: 90,
          result: { home: 2, away: 0 },
          resultType: 'W',
          status: 'completed',
        },
      ];
      const detailedContext: SeasonDataContext = {
        matches,
        players,
        matchesDetails: {
          m1: {
            lineup: { matchId: 'm1', starters: ['p-por', 'p-att'], substitutes: [], formation: '4-3-3' },
            events: [
              { id: 'e1', matchId: 'm1', type: 'goal', team: 'home', playerId: 'p-att', minute: 35, period: '1T' },
            ],
            stats: [
              { matchId: 'm1', playerId: 'p-por', minutesPlayed: 90, goals: 0, assists: 0, yellowCards: 0, redCards: 0 },
              { matchId: 'm1', playerId: 'p-att', minutesPlayed: 75, goals: 1, assists: 0, yellowCards: 1, redCards: 0 },
            ],
          },
        },
      };
      const sessions: TrainingSession[] = [
        {
          id: 't1',
          index: 1,
          date: '2026-12-02',
          seasonId: 's1',
          userId: 'u1',
          attendances: [
            { playerId: 'p-por', status: 'assente' },
            { playerId: 'p-att', status: 'presente' },
          ],
        },
        {
          id: 't2',
          index: 2,
          date: '2026-12-04',
          seasonId: 's1',
          userId: 'u1',
          attendances: [
            { playerId: 'p-por', status: 'presente' },
            { playerId: 'p-att', status: 'ritardo' },
          ],
        },
      ];

      const csv = buildPlayersCsv({
        players,
        detailedContext,
        sessions,
        now: new Date('2026-12-14T12:00:00Z'),
      });

      expect(csv).not.toContain('secret-uid-123');
      expect(csv).not.toContain('secret-owner-999');
      expect(csv).not.toContain('[object Object]');

      const lines = csv.slice(1).split('\r\n');
      expect(lines[0]).toContain('Cognome;Nome;Ruolo Principale;');
      // POR before ATT
      expect(lines[1]).toContain('Bianchi;Luca;POR;');
      expect(lines[1]).toContain('50%');
      expect(lines[1]).toContain('Infortunato fino al 20/12/2026');
      expect(lines[2]).toContain('Rossi;Marco;ATT;');
      expect(lines[2]).toContain('100%');
      expect(lines[2]).toContain('Disponibile');
    });
  });

  describe('buildMatchesCsv', () => {
    it('exports chronological matches with readable outcomes, safe score format, formation, and scorers', () => {
      const players = [makePlayer('p1', 'Marco', 'Rossi', ['ATT'])];
      const matches: Match[] = [
        {
          id: 'm2',
          userId: 'u1',
          teamOwnerId: 'u1',
          teamId: 's1',
          seasonId: 's1',
          opponent: 'Sesto 2012',
          date: '2026-12-20',
          isHome: false,
          type: 'Campionato',
          duration: 90,
          status: 'scheduled',
        },
        {
          id: 'm1',
          userId: 'u1',
          teamOwnerId: 'u1',
          teamId: 's1',
          seasonId: 's1',
          opponent: 'Lombardia Uno',
          date: '2026-12-06',
          isHome: true,
          type: 'Campionato',
          duration: 90,
          result: { home: 3, away: 1 },
          resultType: 'W',
          status: 'completed',
          notes: 'Ottima gara\nPressing alto',
        },
      ];
      const detailedContext: SeasonDataContext = {
        matches,
        players,
        matchesDetails: {
          m1: {
            lineup: { matchId: 'm1', starters: ['p1'], substitutes: [], formation: '4-3-3' },
            events: [
              { id: 'e1', matchId: 'm1', type: 'goal', team: 'home', playerId: 'p1', minute: 12, period: '1T' },
              { id: 'e2', matchId: 'm1', type: 'own_goal', team: 'away', minute: 40, period: '1T' },
            ],
            stats: [],
          },
        },
      };

      const csv = buildMatchesCsv({ matches, detailedContext, players });
      const lines = csv.slice(1).split('\r\n');
      expect(lines[1]).toContain('G1;06/12/2026;Campionato;Casa;Lombardia Uno;Conclusa;Vittoria;3;1;2;3 - 1;90;4-3-3;');
      expect(lines[1]).toContain("Rossi (12'), Autogol (40')");
      expect(lines[1]).toContain('Ottima gara | Pressing alto');
      expect(lines[2]).toContain('G2;20/12/2026;Campionato;Trasferta;Sesto 2012;Programmata;-;;;;-;90;-;;');
    });
  });

  describe('buildTrainingsCsv', () => {
    it('exports attendance counts and percentages cleanly', () => {
      const sessions: TrainingSession[] = [
        {
          id: 't1',
          index: 3,
          date: '2026-12-10',
          focus: 'Pressing alto',
          exercises: [{ id: 'ex1' }, { id: 'ex2' }],
          seasonId: 's1',
          userId: 'u1',
          attendances: [
            { playerId: 'p1', status: 'presente' },
            { playerId: 'p2', status: 'ritardo' },
            { playerId: 'p3', status: 'assente' },
          ],
        },
      ];
      const csv = buildTrainingsCsv({ sessions, totalPlayers: 4 });
      const lines = csv.slice(1).split('\r\n');
      expect(lines[1]).toBe('#3;10/12/2026;Pressing alto;2;1;1;1;50%;');
    });
  });

  describe('buildPhysicalTestsCsv', () => {
    it('ranks ascending/descending units and strips raw unit suffixes', () => {
      const players = [
        makePlayer('p1', 'Marco', 'Rossi', ['ATT']),
        makePlayer('p2', 'Luca', 'Bianchi', ['DC']),
      ];
      const tests: PhysicalTest[] = [
        {
          id: 'test-1',
          name: '100m Sprint',
          type: 'velocita',
          unit: 'secondi_ascendente',
          date: '2026-10-01',
          seasonId: 's1',
          userId: 'u1',
          results: [
            { playerId: 'p1', value: 12.8 },
            { playerId: 'p2', value: 12.15 },
          ],
        },
        {
          id: 'test-2',
          name: 'Salto in Lungo',
          type: 'salto',
          unit: 'metri_discendente',
          date: '2026-10-02',
          seasonId: 's1',
          userId: 'u1',
          results: [
            { playerId: 'p1', value: 2.4 },
            { playerId: 'p2', value: 2.75 },
          ],
        },
      ];

      const csv = buildPhysicalTestsCsv({ tests, players });
      expect(csv).not.toContain('secondi_ascendente');
      expect(csv).not.toContain('metri_discendente');

      const lines = csv.slice(1).split('\r\n');
      // 100m Sprint: Bianchi (12.15) is 1st
      expect(lines[1]).toBe('100m Sprint;Velocità;SET 1;01/10/2026;1;Bianchi;Luca;12.15s;12,15;Secondi');
      expect(lines[2]).toBe('100m Sprint;Velocità;SET 1;01/10/2026;2;Rossi;Marco;12.80s;12,8;Secondi');
      // Salto in Lungo: Bianchi (2.75) is 1st
      expect(lines[3]).toBe('Salto in Lungo;salto;SET 1;02/10/2026;1;Bianchi;Luca;2.75m;2,75;Metri');
      expect(lines[4]).toBe('Salto in Lungo;salto;SET 1;02/10/2026;2;Rossi;Marco;2.4m;2,4;Metri');
    });
  });
});
