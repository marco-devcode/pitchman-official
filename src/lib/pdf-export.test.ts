import {
  buildPdfFilename,
  detectPdfImageFormat,
  fitImageInBox,
  parseTrainingDurationMinutes,
  prepareFigcMatchSheetData,
  prepareTeamStatsPdfData,
  prepareTrainingPdfData,
  sanitizePdfText,
} from './pdf-export-data';
import type { Exercise, Match, Player, TrainingSession } from '@/lib/types';

function makePlayer(overrides: Partial<Player> & { id: string; name: string }): Player {
  const [firstName = overrides.name, ...rest] = overrides.name.split(' ');
  return {
    userId: 'u1',
    teamOwnerId: 'u1',
    teamId: 't1',
    seasonId: 's1',
    firstName,
    lastName: rest.join(' ') || 'Test',
    roles: ['DC'],
    stats: { appearances: 0, goals: 0, assists: 0, avgMinutes: 0 },
    ...overrides,
  };
}

function makeExercise(overrides: Partial<Exercise> & { id: string; name: string }): Exercise {
  return {
    userId: 'u1',
    ownerName: 'Mister',
    description: 'Descrizione esercizio',
    objectives: 'Possesso palla',
    focus: ['Tecnico'],
    visibility: 'private',
    media: [],
    playerCount: ['10+'],
    duration: "15'",
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

function makeMatch(overrides: Partial<Match> = {}): Match {
  return {
    id: 'm1',
    userId: 'u1',
    teamOwnerId: 'u1',
    teamId: 't1',
    seasonId: 's1',
    opponent: 'Bollate Calcio',
    date: '2026-10-18T15:00:00.000Z',
    isHome: true,
    type: 'Campionato',
    duration: 90,
    status: 'scheduled',
    round: 5,
    ...overrides,
  };
}

describe('pdf-export-data helpers', () => {
  it('sanitizePdfText normalizes quotes/dashes, strips emojis, keeps Italian accents', () => {
    const raw = '“Allenamento” — giovedì è più intenso ⚽️  \n\n\n  note’s';
    const result = sanitizePdfText(raw);
    expect(result).toBe('"Allenamento" - giovedì è più intenso\n\nnote\'s');
  });

  it('buildPdfFilename creates clean lowercase pdf slugs', () => {
    expect(buildPdfFilename('seduta', ['05', 'ridotta', '2026-10-12'])).toBe(
      'seduta-05-ridotta-2026-10-12.pdf',
    );
    expect(buildPdfFilename('distinta-figc', ['A.S.D. Città di Bollate', '2026-10-18'])).toBe(
      'distinta-figc-a-s-d-citta-di-bollate-2026-10-18.pdf',
    );
  });

  it('parseTrainingDurationMinutes handles minutes and set x duration formats', () => {
    expect(parseTrainingDurationMinutes('20')).toBe(20);
    expect(parseTrainingDurationMinutes("15'")).toBe(15);
    expect(parseTrainingDurationMinutes('25 min')).toBe(25);
    expect(parseTrainingDurationMinutes('3x5')).toBe(15);
    expect(parseTrainingDurationMinutes("2 x 10'")).toBe(20);
    expect(parseTrainingDurationMinutes('')).toBe(0);
    expect(parseTrainingDurationMinutes(undefined)).toBe(0);
  });

  it('prepareTrainingPdfData preserves exercise order, overrides duration, and tallies attendance', () => {
    const session: TrainingSession = {
      id: 'tr1',
      index: 4,
      date: '2026-10-12T18:00:00.000Z',
      seasonId: 's1',
      userId: 'u1',
    };
    const exercises = [
      makeExercise({ id: 'ex1', name: 'Rondo 4v2', duration: "10'" }),
      makeExercise({ id: 'ex2', name: 'Partita a tema', duration: "20'" }),
    ];
    const players = [
      makePlayer({ id: 'p1', name: 'Luca Bianchi', roles: ['POR'] }),
      makePlayer({ id: 'p2', name: 'Marco Rossi', roles: ['ATT'] }),
      makePlayer({ id: 'p3', name: 'Andrea Verdi', roles: ['DC'] }),
    ];

    const prepared = prepareTrainingPdfData({
      session,
      exercises,
      sessionExercises: [{ id: 'ex2', duration: '2x15' }, { id: 'ex1' }],
      players,
      attendance: [
        { playerId: 'p1', status: 'presente' },
        { playerId: 'p2', status: 'ritardo' },
        // p3 non presente -> default assente
      ],
      focus: 'Tattico',
      notes: 'Intensità alta',
      teamName: 'OSL Garbagnate',
      seasonName: '2026/27',
    });

    expect(prepared.sessionNumber).toBe('04');
    expect(prepared.exercises.map((e) => e.name)).toEqual(['Partita a tema', 'Rondo 4v2']);
    expect(prepared.exercises[0].durationMinutes).toBe(30);
    expect(prepared.exercises[1].durationMinutes).toBe(10);
    expect(prepared.totalDurationMinutes).toBe(40);
    expect(prepared.presentCount).toBe(1);
    expect(prepared.lateCount).toBe(1);
    expect(prepared.attendedCount).toBe(2);
    expect(prepared.absentCount).toBe(1);
    expect(prepared.totalPlayers).toBe(3);
    expect(prepared.lateNames).toHaveLength(1);
    expect(prepared.absentNames).toHaveLength(1);
  });

  it('prepareFigcMatchSheetData orders starters 1..11, bench 12..20, and handles home/away', () => {
    const players = [
      makePlayer({ id: 'gk', name: 'Mario Portiere', roles: ['POR'] }),
      makePlayer({ id: 'st', name: 'Luca Punta', roles: ['ATT'] }),
    ];
    // 4-3-3: index 0 -> jersey 1, index 9 -> jersey 9
    const starters = Array(11).fill('');
    starters[0] = 'gk';
    starters[9] = 'st';
    const substitutes = Array(9).fill('');
    substitutes[0] = 'st';

    const homeSheet = prepareFigcMatchSheetData({
      match: makeMatch({ isHome: true, opponent: 'Bollate Calcio', round: 3 }),
      starters,
      substitutes,
      formation: '4-3-3',
      allPlayers: players,
      teamName: 'OSL Garbagnate',
      seasonName: '2026/27',
    });

    expect(homeSheet.homeTeam).toBe('OSL Garbagnate');
    expect(homeSheet.awayTeam).toBe('Bollate Calcio');
    expect(homeSheet.competitionLabel).toBe('Campionato - Giornata 3');
    expect(homeSheet.startersRows).toHaveLength(11);
    expect(homeSheet.startersRows.map((r) => r.jerseyNumber)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
    ]);
    expect(homeSheet.startersRows[0].role).toBe('POR');
    expect(homeSheet.startersRows[0].isEmpty).toBe(false);
    expect(homeSheet.startersRows[8].isEmpty).toBe(false); // jersey 9
    expect(homeSheet.substituteRows).toHaveLength(9);
    expect(homeSheet.substituteRows.map((r) => r.jerseyNumber)).toEqual([
      12, 13, 14, 15, 16, 17, 18, 19, 20,
    ]);

    const awaySheet = prepareFigcMatchSheetData({
      match: makeMatch({ isHome: false, opponent: 'Sesto 2012' }),
      starters,
      substitutes,
      formation: '3-5-2',
      allPlayers: players,
      teamName: 'OSL Garbagnate',
    });

    expect(awaySheet.homeTeam).toBe('Sesto 2012');
    expect(awaySheet.awayTeam).toBe('OSL Garbagnate');
    expect(awaySheet.venueLabel).toBe('TRASFERTA');
  });

  it('prepareTeamStatsPdfData computes metrics safely including zero-match edge case', () => {
    const empty = prepareTeamStatsPdfData({
      teamName: 'OSL',
      seasonName: '2026/27',
      matchFilter: 'all',
      teamRecord: {
        wins: 0,
        draws: 0,
        losses: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        matchesPlayed: 0,
      },
      homeRecord: null,
      awayRecord: null,
      goalsIntervals: [],
      goalsConcededIntervals: [],
      playerLeaderboard: [],
      advancedLeaderboard: null,
    });

    expect(empty.overall.points).toBe(0);
    expect(empty.overall.pointsPerGameLabel).toBe('0.00');
    expect(empty.overall.winRatePctLabel).toBe('0%');
    expect(empty.filterLabel).toBe('Tutte le gare');

    const full = prepareTeamStatsPdfData({
      teamName: 'OSL',
      seasonName: '2026/27',
      matchFilter: 'Campionato',
      teamRecord: {
        wins: 6,
        draws: 2,
        losses: 2,
        goalsFor: 20,
        goalsAgainst: 11,
        matchesPlayed: 10,
      },
      homeRecord: {
        wins: 4,
        draws: 1,
        losses: 0,
        goalsFor: 12,
        goalsAgainst: 4,
        matchesPlayed: 5,
      },
      awayRecord: {
        wins: 2,
        draws: 1,
        losses: 2,
        goalsFor: 8,
        goalsAgainst: 7,
        matchesPlayed: 5,
      },
      goalsIntervals: [
        { name: '0-15', value: 3 },
        { name: '16-30', value: 5 },
      ],
      goalsConcededIntervals: [
        { name: '0-15', value: 1 },
        { name: '76-90', value: 2 },
      ],
      playerLeaderboard: [
        {
          playerId: 'p1',
          name: 'Rossi M.',
          stats: {
            appearances: 9,
            goals: 7,
            assists: 3,
            avgMinutes: 74.6,
            yellowCards: 2,
            redCards: 0,
          },
          usage: { appearances: 9, starts: 8, subAppearances: 1, bench: 1, notConvoked: 0 },
        },
      ],
      advancedLeaderboard: {
        generatedAt: '2026-10-20T00:00:00Z',
        seasonId: 's1',
        filters: { minStarterApps: 2, minPairMatches: 2 },
        bestCbPair: [
          {
            pairKey: 'p2-p3',
            playerIds: ['p2', 'p3'],
            matchesTogether: 4,
            goalsConceded: 3,
            goalsConcededPerMatch: 0.75,
          },
        ],
        bestCbTrio: [],
        bestGaPerStarter: [],
        decisiveGoalsLeaders: [
          { playerId: 'p1', decisiveGoals: 3, confidence: 'high' },
        ],
        lowestStarterLossRate: [],
      },
      playerNamesById: { p2: 'Verdi A.', p3: 'Neri L.' },
    });

    expect(full.overall.points).toBe(20);
    expect(full.overall.pointsPerGameLabel).toBe('2.00');
    expect(full.overall.goalDiffLabel).toBe('+9');
    expect(full.overall.winRatePctLabel).toBe('60%');
    expect(full.intervals).toEqual([
      { label: '0-15', goalsFor: 3, goalsAgainst: 1 },
      { label: '16-30', goalsFor: 5, goalsAgainst: 0 },
      { label: '76-90', goalsFor: 0, goalsAgainst: 2 },
    ]);
    expect(full.advancedHighlights).toHaveLength(2);
    expect(full.advancedHighlights[0].value).toBe('Verdi A. + Neri L.');
    expect(full.advancedHighlights[1].value).toBe('Rossi M.');
    expect(full.leaderboardRows[0].avgMinutes).toBe(75);
    expect(full.leaderboardRows[0].starts).toBe(8);
  });

  it('detectPdfImageFormat identifies PNG and JPEG data URLs and rejects others', () => {
    expect(detectPdfImageFormat('data:image/png;base64,iVBORw0KGgo=')).toBe('PNG');
    expect(detectPdfImageFormat('data:image/jpeg;base64,/9j/4AAQ')).toBe('JPEG');
    expect(detectPdfImageFormat('data:image/jpg;base64,/9j/4AAQ')).toBe('JPEG');
    expect(detectPdfImageFormat('data:image/webp;base64,UklGR')).toBeNull();
    expect(detectPdfImageFormat('https://example.com/logo.png')).toBeNull();
    expect(detectPdfImageFormat('')).toBeNull();
    expect(detectPdfImageFormat(undefined)).toBeNull();
  });

  it('fitImageInBox preserves aspect ratio and centers inside target box', () => {
    // Quadrata
    const sq = fitImageInBox(200, 200, 14, 14);
    expect(sq.w).toBeCloseTo(14);
    expect(sq.h).toBeCloseTo(14);
    expect(sq.offsetX).toBeCloseTo(0);
    expect(sq.offsetY).toBeCloseTo(0);

    // Orizzontale 2:1
    const wide = fitImageInBox(400, 200, 14, 14);
    expect(wide.w).toBeCloseTo(14);
    expect(wide.h).toBeCloseTo(7);
    expect(wide.offsetX).toBeCloseTo(0);
    expect(wide.offsetY).toBeCloseTo(3.5);

    // Verticale 1:2
    const tall = fitImageInBox(100, 200, 14, 14);
    expect(tall.w).toBeCloseTo(7);
    expect(tall.h).toBeCloseTo(14);
    expect(tall.offsetX).toBeCloseTo(3.5);
    expect(tall.offsetY).toBeCloseTo(0);

    // Dimensioni non valide
    expect(fitImageInBox(0, 100, 14, 14)).toEqual({
      w: 14,
      h: 14,
      offsetX: 0,
      offsetY: 0,
    });
  });
});
