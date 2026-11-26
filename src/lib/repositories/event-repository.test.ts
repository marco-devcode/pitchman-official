import { eventRepository } from './event-repository';
import { addDoc, getDocs } from 'firebase/firestore';

jest.mock('firebase/firestore', () => ({
  getFirestore: jest.fn(),
  collection: jest.fn(),
  doc: jest.fn(),
  addDoc: jest.fn(),
  getDocs: jest.fn(),
  updateDoc: jest.fn(),
  deleteDoc: jest.fn(),
  query: jest.fn(),
}));

describe('eventRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('add preserves minute: null for untimed events while stripping undefined fields', async () => {
    (addDoc as jest.Mock).mockResolvedValueOnce({ id: 'EV1' });

    const saved = await eventRepository.add(
      {
        matchId: 'M1',
        type: 'goal',
        team: 'home',
        minute: null,
        period: '1T',
        playerName: 'Rossi',
        notes: undefined,
      },
      'S1',
      'U1',
    );

    expect(addDoc).toHaveBeenCalledTimes(1);
    const persistedPayload = (addDoc as jest.Mock).mock.calls[0][1];
    expect(persistedPayload.minute).toBeNull();
    expect('notes' in persistedPayload).toBe(false);
    expect(saved.id).toBe('EV1');
    expect(saved.minute).toBeNull();
  });

  it('getForMatch normalizes missing minute (legacy untimed docs) to null', async () => {
    (getDocs as jest.Mock).mockResolvedValueOnce({
      docs: [
        {
          id: 'EV_LEGACY',
          data: () => ({
            matchId: 'M1',
            type: 'goal',
            team: 'home',
            period: '1T',
            playerName: 'Rossi',
          }),
        },
        {
          id: 'EV_TIMED',
          data: () => ({
            matchId: 'M1',
            type: 'goal',
            team: 'away',
            period: '1T',
            minute: 23,
            playerName: 'Avversario',
          }),
        },
      ],
    });

    const events = await eventRepository.getForMatch('M1', 'S1', 'U1');
    const legacy = events.find((e) => e.id === 'EV_LEGACY');
    const timed = events.find((e) => e.id === 'EV_TIMED');
    expect(legacy?.minute).toBeNull();
    expect(timed?.minute).toBe(23);
  });
});
