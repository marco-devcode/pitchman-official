import { matchRepository } from './match-repository';
import { getDocs, getDoc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

jest.mock('firebase/firestore', () => ({
  getFirestore: jest.fn(),
  collection: jest.fn(),
  doc: jest.fn(),
  setDoc: jest.fn(),
  getDocs: jest.fn(),
  getDoc: jest.fn(),
  updateDoc: jest.fn(),
  deleteDoc: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
}));

describe('matchRepository', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(matchRepository).toBeDefined();
    });

    it('getAll should call getDocs', async () => {
        (getDocs as jest.Mock).mockResolvedValueOnce({ docs: [] });
        const result = await matchRepository.getAll('test-user', 'test-season');
        expect(getDocs).toHaveBeenCalled();
        expect(result).toEqual([]);
    });

    it('getById should call getDoc', async () => {
        (getDoc as jest.Mock).mockResolvedValueOnce({ exists: () => true, data: () => ({ opponent: 'Team B' }), id: '1' });
        const result = await matchRepository.getById('1', 'test-season');
        expect(getDoc).toHaveBeenCalled();
        expect(result).toHaveProperty('opponent', 'Team B');
    });

    it('add should call setDoc', async () => {
        const matchData: any = { opponent: 'Team B', type: 'Campionato', date: new Date().toISOString(), userId: 'user-1', seasonId: 'season-1' };
        await matchRepository.add(matchData);
        expect(setDoc).toHaveBeenCalled();
    });

    it('update should strip nested undefined fields before calling updateDoc', async () => {
        (getDoc as jest.Mock).mockResolvedValueOnce({
            exists: () => true,
            id: 'M1',
            data: () => ({ opponent: 'Team B', date: '2026-01-01', result: { home: 1, away: 1 }, addedTime: {} }),
        });

        await matchRepository.update('M1', 'season-1', {
            result: { home: 1, away: 1 },
            addedTime: { '1TS': undefined, '2TS': undefined },
        });

        expect(updateDoc).toHaveBeenCalledTimes(1);
        const sentPayload = (updateDoc as jest.Mock).mock.calls[0][1];
        expect(sentPayload.result).toEqual({ home: 1, away: 1 });
        expect(sentPayload.addedTime).toEqual({});
        expect('1TS' in sentPayload.addedTime).toBe(false);
        expect('2TS' in sentPayload.addedTime).toBe(false);
    });
});
