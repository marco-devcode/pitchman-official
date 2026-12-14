import {
  computeElapsedMs,
  computeEventMinute,
  formatMatchClock,
  useLiveTimerStore,
} from './useLiveTimerStore';

describe('useLiveTimerStore', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-14T15:00:00.000Z'));
    useLiveTimerStore.getState().clearSession();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('pure helpers', () => {
    it('computes elapsed milliseconds while paused and running', () => {
      expect(computeElapsedMs({ isRunning: false, elapsedMs: 12000, startedAt: null }, 50000)).toBe(12000);
      expect(computeElapsedMs({ isRunning: true, elapsedMs: 5000, startedAt: 10000 }, 17500)).toBe(12500);
    });

    it('computes 1-based event minutes matching football convention', () => {
      expect(computeEventMinute(0)).toBe(1);
      expect(computeEventMinute(10_000)).toBe(1);
      expect(computeEventMinute(60_000)).toBe(1);
      expect(computeEventMinute(61_000)).toBe(2);
      expect(computeEventMinute(45 * 60_000 + 30_000)).toBe(46);
    });

    it('formats match clock as MM:SS', () => {
      expect(formatMatchClock(0)).toBe('00:00');
      expect(formatMatchClock(65_000)).toBe('01:05');
      expect(formatMatchClock(45 * 60_000 + 12_000)).toBe('45:12');
    });
  });

  describe('store actions', () => {
    it('resets stale state when switching to a different match via ensureMatch', () => {
      const store = useLiveTimerStore.getState();
      store.toggle('m1', 's1');
      jest.advanceTimersByTime(15_000);
      store.switchPeriod('m1', '2T', 's1');
      store.ensureMatch('m1', 's1');
      expect(useLiveTimerStore.getState().period).toBe('2T');

      store.ensureMatch('m2', 's2');
      const next = useLiveTimerStore.getState();
      expect(next.matchId).toBe('m2');
      expect(next.seasonId).toBe('s2');
      expect(next.period).toBe('1T');
      expect(next.elapsedMs).toBe(0);
      expect(next.isRunning).toBe(false);
    });

    it('starts, pauses, and resumes accumulating time accurately via toggle', () => {
      const store = useLiveTimerStore.getState();
      store.toggle('m1', 's1');
      expect(useLiveTimerStore.getState().isRunning).toBe(true);

      jest.advanceTimersByTime(12_000);
      store.toggle('m1', 's1');
      expect(useLiveTimerStore.getState().isRunning).toBe(false);
      expect(useLiveTimerStore.getState().elapsedMs).toBe(12_000);

      jest.advanceTimersByTime(5_000); // paused: should not advance
      store.toggle('m1', 's1');
      jest.advanceTimersByTime(8_000);
      store.toggle('m1', 's1');
      expect(useLiveTimerStore.getState().elapsedMs).toBe(20_000);
    });

    it('adjusts seconds clamped to zero both while paused and running', () => {
      const store = useLiveTimerStore.getState();
      store.ensureMatch('m1', 's1');
      store.adjustSeconds('m1', 120, 's1');
      expect(useLiveTimerStore.getState().elapsedMs).toBe(120_000);

      store.adjustSeconds('m1', -300, 's1');
      expect(useLiveTimerStore.getState().elapsedMs).toBe(0);

      store.toggle('m1', 's1');
      jest.advanceTimersByTime(10_000);
      store.adjustSeconds('m1', 60, 's1');
      expect(useLiveTimerStore.getState().isRunning).toBe(true);
      expect(useLiveTimerStore.getState().elapsedMs).toBe(70_000);
    });

    it('resets elapsed time and pauses on switchPeriod and resetPeriod', () => {
      const store = useLiveTimerStore.getState();
      store.toggle('m1', 's1');
      jest.advanceTimersByTime(30_000);

      store.switchPeriod('m1', '2T', 's1');
      expect(useLiveTimerStore.getState().period).toBe('2T');
      expect(useLiveTimerStore.getState().elapsedMs).toBe(0);
      expect(useLiveTimerStore.getState().isRunning).toBe(false);

      store.toggle('m1', 's1');
      jest.advanceTimersByTime(15_000);
      store.resetPeriod('m1', 's1');
      expect(useLiveTimerStore.getState().period).toBe('2T');
      expect(useLiveTimerStore.getState().elapsedMs).toBe(0);
      expect(useLiveTimerStore.getState().isRunning).toBe(false);
    });
  });
});
