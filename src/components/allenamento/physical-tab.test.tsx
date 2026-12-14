import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';

import { useTestsStore } from '@/store/useTestsStore';
import type { PhysicalTest } from '@/lib/types';
import {
  PhysicalTab,
  PhysicalTestTooltip,
  buildPhysicalTestGroups,
  type PhysicalChartColors,
} from './physical-tab';

jest.mock('next/navigation', () => ({
  useParams: () => ({ id: 'p1' }),
}));

jest.mock('recharts', () => {
  const actual = jest.requireActual<typeof import('recharts')>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  };
});

const mockColors: PhysicalChartColors = {
  isDark: true,
  primary: '#ACE504',
  primaryFill: 'rgba(172,229,4,0.15)',
  accent: '#005A71',
  accentFill: 'rgba(0,90,113,0.15)',
  gradient: '',
  grid: 'rgba(255,255,255,0.05)',
  tick: 'rgba(255,255,255,0.3)',
  tooltipBg: 'rgba(0,0,0,0.92)',
  tooltipBorder: 'rgba(172,229,4,0.3)',
  tooltipColor: '#fff',
  cursorFill: 'rgba(172,229,4,0.05)',
  muted: 'rgba(255,255,255,0.2)',
};

const sampleTests: PhysicalTest[] = [
  {
    id: 't1',
    name: '100 Metri Campo',
    type: 'velocita',
    unit: 'secondi_ascendente',
    date: '2026-09-01T10:00:00.000Z',
    seasonId: 's1',
    userId: 'u1',
    results: [
      { playerId: 'p1', value: 12.8 },
      { playerId: 'p2', value: 12.1 },
      { playerId: 'p3', value: 13.0 },
    ],
  },
  {
    id: 't2',
    name: '100 Metri Campo',
    type: 'velocita',
    unit: 'secondi_ascendente',
    date: '2026-10-02T06:38:46.713Z',
    seasonId: 's1',
    userId: 'u1',
    results: [
      { playerId: 'p1', value: 12.0 },
      { playerId: 'p2', value: 12.2 },
    ],
  },
  {
    id: 't3',
    name: 'Salto in Lungo',
    type: 'salto',
    unit: 'metri_discendente',
    date: '2026-10-05T10:00:00.000Z',
    seasonId: 's1',
    userId: 'u1',
    results: [
      { playerId: 'p1', value: 2.3 },
      { playerId: 'p2', value: 2.6 },
      { playerId: 'p3', value: 2.1 },
    ],
  },
];

beforeEach(() => {
  useTestsStore.setState({ tests: sampleTests });
});

describe('PhysicalTab', () => {
  it('computes accurate per-session team rank for ascending and descending units', () => {
    const groups = buildPhysicalTestGroups(sampleTests, 'p1');
    const sprint = groups.find((g) => g.testName === '100 Metri Campo');
    const jump = groups.find((g) => g.testName === 'Salto in Lungo');

    expect(sprint?.sessions).toEqual([
      { date: '2026-09-01T10:00:00.000Z', value: 12.8, rank: 2, total: 3 },
      { date: '2026-10-02T06:38:46.713Z', value: 12.0, rank: 1, total: 3 },
    ]);
    expect(jump?.sessions).toEqual([
      { date: '2026-10-05T10:00:00.000Z', value: 2.3, rank: 2, total: 3 },
    ]);
  });

  it('renders formatted date, result, and team rank in PhysicalTestTooltip without raw ISO', () => {
    render(
      <PhysicalTestTooltip
        active
        colors={mockColors}
        unit="secondi_ascendente"
        payload={[
          {
            payload: {
              date: '2026-10-02T06:38:46.713Z',
              value: 12.55,
              rank: 2,
              total: 3,
            },
          },
        ]}
      />,
    );

    expect(screen.queryByText(/T06:38:46/)).not.toBeInTheDocument();
    expect(screen.getByText(/02 ott 2026/i)).toBeInTheDocument();
    expect(screen.getByText('Risultato')).toBeInTheDocument();
    expect(screen.getByText('12.55s')).toBeInTheDocument();
    expect(screen.getByText('Posizione squadra')).toBeInTheDocument();
    expect(screen.getByText('2° su 3')).toBeInTheDocument();
  });

  it('renders test chart cards without raw unit suffixes and omits the Confronto squadra section below', () => {
    render(<PhysicalTab />);

    expect(screen.getByText('100 Metri Campo')).toBeInTheDocument();
    expect(screen.getByText('Salto in Lungo')).toBeInTheDocument();
    expect(screen.queryByText(/secondi_ascendente/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/metri_discendente/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Confronto squadra/i)).not.toBeInTheDocument();
  });
});
