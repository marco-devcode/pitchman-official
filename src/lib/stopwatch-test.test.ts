import {
  commitHeatResults,
  deferFirstInQueue,
  formatNetCompact,
  formatSecondsResult,
  formatStopwatchClock,
  msToSecondsValue,
  pickNextUntimedPlayerIds,
  resolveFinalResults,
  selectActiveRunnersOrdered,
  selectFinishedRunnersRanked,
  selectStartedRunnersStable,
  sortPlayersAlphabetically,
  type StopwatchRecordedEntry,
  type StopwatchRunnerState,
} from './stopwatch-test';
import type { Player } from './types';

const makePlayer = (id: string, firstName: string, lastName: string): Player => ({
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
});

describe('stopwatch-test', () => {
  describe('sortPlayersAlphabetically', () => {
    it('sorts players alphabetically by surname then first name using Italian collation', () => {
      const players = [
        makePlayer('p1', 'Marco', 'Rossi'),
        makePlayer('p2', 'Andrea', 'Bianchi'),
        makePlayer('p3', 'Luca', 'Bianchi'),
        makePlayer('p4', 'Filippo', 'De Luca'),
        makePlayer('p5', 'Paolo', 'àlvarez'),
      ];
      const sorted = sortPlayersAlphabetically(players);
      expect(sorted.map((p) => `${p.lastName} ${p.firstName}`)).toEqual([
        'àlvarez Paolo',
        'Bianchi Andrea',
        'Bianchi Luca',
        'De Luca Filippo',
        'Rossi Marco',
      ]);
    });
  });

  describe('format helpers', () => {
    it('formats clock, compact net timer, and seconds result accurately', () => {
      expect(formatStopwatchClock(0)).toBe('00:00.00');
      expect(formatStopwatchClock(12345)).toBe('00:12.34');
      expect(formatStopwatchClock(65432)).toBe('01:05.43');
      expect(formatNetCompact(4520)).toBe('04.5s');
      expect(formatNetCompact(65432)).toBe('1:05.4');
      expect(formatSecondsResult(12346)).toBe('12.35s');
      expect(msToSecondsValue(12346)).toBe(12.35);
    });
  });

  describe('pickNextUntimedPlayerIds', () => {
    it('selects next untimed players in alphabetical order and falls back when all are timed', () => {
      const sorted = sortPlayersAlphabetically([
        makePlayer('p1', 'Marco', 'Rossi'),
        makePlayer('p2', 'Luca', 'Bianchi'),
        makePlayer('p3', 'Andrea', 'Conti'),
        makePlayer('p4', 'Davide', 'Moretti'),
      ]);
      const recorded: Record<string, StopwatchRecordedEntry> = {
        p2: { bestMs: 11000, lastMs: 11000, attempts: [11000] },
      };

      expect(pickNextUntimedPlayerIds(sorted, recorded, 2)).toEqual(['p3', 'p4']);

      const allRecorded: Record<string, StopwatchRecordedEntry> = {
        p1: { bestMs: 12000, lastMs: 12000, attempts: [12000] },
        p2: { bestMs: 11000, lastMs: 11000, attempts: [11000] },
        p3: { bestMs: 11500, lastMs: 11500, attempts: [11500] },
        p4: { bestMs: 11800, lastMs: 11800, attempts: [11800] },
      };
      expect(pickNextUntimedPlayerIds(sorted, allRecorded, 2)).toEqual(['p2', 'p3']);
    });
  });

  describe('commitHeatResults and resolveFinalResults', () => {
    it('tracks bestMs and lastMs across attempts and ignores unfinished runners', () => {
      const heat1: Record<string, StopwatchRunnerState> = {
        p1: { startedAtMs: 0, finishedMs: 12500 },
        p2: { startedAtMs: 5000, finishedMs: null },
      };
      const first = commitHeatResults({}, heat1);
      expect(first.addedCount).toBe(1);
      expect(first.nextRecorded.p1).toEqual({
        bestMs: 12500,
        lastMs: 12500,
        attempts: [12500],
      });

      const heat2: Record<string, StopwatchRunnerState> = {
        p1: { startedAtMs: 0, finishedMs: 13100 },
      };
      const second = commitHeatResults(first.nextRecorded, heat2);
      expect(second.nextRecorded.p1).toEqual({
        bestMs: 12500,
        lastMs: 13100,
        attempts: [12500, 13100],
      });
    });

    it('merges with existing test results using best or last rule', () => {
      const recorded: Record<string, StopwatchRecordedEntry> = {
        p1: { bestMs: 12000, lastMs: 12800, attempts: [12000, 12800] },
        p2: { bestMs: 11500, lastMs: 11500, attempts: [11500] },
      };
      const existing = [
        { playerId: 'p1', value: 12.2 },
        { playerId: 'p3', value: 13.0 },
      ];

      expect(resolveFinalResults(recorded, 'best', existing)).toEqual([
        { playerId: 'p1', value: 12 },
        { playerId: 'p3', value: 13 },
        { playerId: 'p2', value: 11.5 },
      ]);
      expect(resolveFinalResults(recorded, 'last', existing)).toEqual([
        { playerId: 'p1', value: 12.8 },
        { playerId: 'p3', value: 13 },
        { playerId: 'p2', value: 11.5 },
      ]);
    });
  });

  describe('queue and active/finished ordering', () => {
    it('orders active runners by earliest start and finished runners by fastest net time', () => {
      const runners: Record<string, StopwatchRunnerState> = {
        p1: { startedAtMs: 10000, finishedMs: null },
        p2: { startedAtMs: 0, finishedMs: null },
        p3: { startedAtMs: 5000, finishedMs: 14000 },
        p4: { startedAtMs: 15000, finishedMs: 11500 },
      };

      expect(selectActiveRunnersOrdered(runners).map((x) => x.playerId)).toEqual(['p2', 'p1']);
      expect(selectFinishedRunnersRanked(runners)).toEqual([
        { playerId: 'p4', finishedMs: 11500 },
        { playerId: 'p3', finishedMs: 14000 },
      ]);
    });

    it('keeps started runners pinned in stable positions even after finishing', () => {
      const simultaneous: Record<string, StopwatchRunnerState> = {
        p3: { startedAtMs: 0, finishedMs: null },
        p1: { startedAtMs: 0, finishedMs: 11200 },
        p2: { startedAtMs: 0, finishedMs: null },
      };
      expect(
        selectStartedRunnersStable(simultaneous, ['p1', 'p2', 'p3']).map((x) => x.playerId)
      ).toEqual(['p1', 'p2', 'p3']);

      const staggered: Record<string, StopwatchRunnerState> = {
        p1: { startedAtMs: 0, finishedMs: 12100 },
        p2: { startedAtMs: 5000, finishedMs: null },
        p3: { startedAtMs: 10000, finishedMs: 9900 },
      };
      expect(
        selectStartedRunnersStable(staggered, ['p1', 'p2', 'p3']).map((x) => x.playerId)
      ).toEqual(['p1', 'p2', 'p3']);
    });

    it('defers the first athlete in queue to the end immutably', () => {
      const q = ['p1', 'p2', 'p3'];
      expect(deferFirstInQueue(q)).toEqual(['p2', 'p3', 'p1']);
      expect(q).toEqual(['p1', 'p2', 'p3']);
      expect(deferFirstInQueue(['p1'])).toEqual(['p1']);
    });
  });
});
