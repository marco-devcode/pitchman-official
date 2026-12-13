import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { Match } from '@/lib/types';

const mockPush = jest.fn();
const mockFetchSeasons = jest.fn().mockResolvedValue(undefined);
const mockFetchMatches = jest.fn().mockResolvedValue(undefined);
const mockAddMatch = jest.fn().mockResolvedValue(null);
const mockRemoveMatch = jest.fn().mockResolvedValue(undefined);
const mockRemoveAllMatches = jest.fn().mockResolvedValue(undefined);
const mockLoadSummaryStats = jest.fn();
const mockFetchSettings = jest.fn();

const MOCK_MATCHES: Match[] = [
  {
    id: 'm1',
    userId: 'u1',
    teamOwnerId: 'u1',
    teamId: 't1',
    seasonId: 's1',
    opponent: 'Lombardia Uno',
    date: '2026-09-13',
    isHome: true,
    type: 'Campionato',
    duration: 90,
    status: 'completed',
    result: { home: 3, away: 1 },
  },
  {
    id: 'm2',
    userId: 'u1',
    teamOwnerId: 'u1',
    teamId: 't1',
    seasonId: 's1',
    opponent: 'Cinisello',
    date: '2026-09-19',
    isHome: false,
    type: 'Campionato',
    duration: 90,
    status: 'completed',
    result: { home: 0, away: 1 },
  },
  {
    id: 'm3',
    userId: 'u1',
    teamOwnerId: 'u1',
    teamId: 't1',
    seasonId: 's1',
    opponent: 'Pro Novate',
    date: '2026-10-03',
    isHome: true,
    type: 'Amichevole',
    duration: 90,
    status: 'completed',
    result: { home: 2, away: 2 },
  },
  {
    id: 'm4',
    userId: 'u1',
    teamOwnerId: 'u1',
    teamId: 't1',
    seasonId: 's1',
    opponent: 'Sesto 2012',
    date: '2099-12-13',
    isHome: true,
    type: 'Campionato',
    duration: 90,
    status: 'scheduled',
  },
];

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock('next/dynamic', () => () => {
  return function MockDynamicComponent() {
    return null;
  };
});

jest.mock('@/components/auth/RoleGuard', () => ({
  RoleGuard: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('@/store/useAuthStore', () => ({
  useAuthStore: (selector: (s: unknown) => unknown) =>
    selector({ user: { id: 'u1', role: 'developer' }, isAuthenticated: true }),
}));

jest.mock('@/store/useSeasonsStore', () => {
  const state = {
    activeSeason: { id: 's1', name: '2026/27' },
    fetchAll: () => mockFetchSeasons(),
  };
  const hook = (selector: (s: typeof state) => unknown) => selector(state);
  hook.getState = () => state;
  return { useSeasonsStore: hook };
});

jest.mock('@/store/useMatchesStore', () => ({
  useMatchesStore: (selector: (s: unknown) => unknown) =>
    selector({
      matches: MOCK_MATCHES,
      fetchAll: mockFetchMatches,
      add: mockAddMatch,
      remove: mockRemoveMatch,
      removeAll: mockRemoveAllMatches,
      loading: false,
    }),
}));

jest.mock('@/store/useStatsStore', () => ({
  useStatsStore: (selector: (s: unknown) => unknown) =>
    selector({ loadSummaryStats: mockLoadSummaryStats }),
}));

jest.mock('@/store/useSettingsStore', () => ({
  useSettingsStore: (selector: (s: unknown) => unknown) =>
    selector({ statsDefaultFilter: 'all', fetchSettings: mockFetchSettings }),
}));

import CalendarioPage from './page';

describe('CalendarioPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders Ultimi Incontri label, single-row filters, and primary Partita CTA', async () => {
    render(<CalendarioPage />);

    expect(await screen.findByText('Ultimi Incontri')).toBeInTheDocument();
    expect(screen.queryByText(/Ultimi 5/i)).not.toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'Tutte' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Campionato' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Amichevole' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Partita/i })).toBeInTheDocument();
  });

  it('switches the integrated recent match row when clicking another outcome pill', async () => {
    render(<CalendarioPage />);

    const recentSection = (await screen.findByText('Ultimi Incontri')).closest('section');
    expect(recentSection).not.toBeNull();
    const scoped = within(recentSection as HTMLElement);

    // Defaults to most recent completed match (Pro Novate, 2 - 2)
    expect(scoped.getByText('Pro Novate')).toBeInTheDocument();
    expect(scoped.getByText('2 - 2')).toBeInTheDocument();

    // Clicking Cinisello pill switches to away win preserving [home] - [away] = 0 - 1
    fireEvent.click(scoped.getByRole('button', { name: 'V contro Cinisello' }));
    expect(scoped.getByText('Cinisello')).toBeInTheDocument();
    expect(scoped.getByText('0 - 1')).toBeInTheDocument();
  });

  it('renders hairline match list with round prefixes, non-inverted away score, and edit mode', async () => {
    render(<CalendarioPage />);

    expect(await screen.findByText('G1')).toBeInTheDocument();
    expect(screen.getByText('G2')).toBeInTheDocument();
    expect(screen.getByText('A1')).toBeInTheDocument();
    expect(screen.getByText('Prog.')).toBeInTheDocument();
    expect(screen.getByText('0 - 1')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Modifica/i }));
    const deleteBtn = screen.getByRole('button', { name: 'Rimuovi Lombardia Uno' });
    fireEvent.click(deleteBtn);

    expect(screen.queryByRole('button', { name: 'Rimuovi Lombardia Uno' })).not.toBeInTheDocument();
    expect(screen.getByText('3 Gare')).toBeInTheDocument();
  });
});
