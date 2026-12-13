import "@testing-library/jest-dom";
import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";

import { useStatsStore } from "@/store/useStatsStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import {
  SquadUsageChart,
  computeUsageThresholds,
  getUsageTier,
} from "./squad-usage-chart";

jest.mock("recharts", () => {
  const actual = jest.requireActual<typeof import("recharts")>("recharts");
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
    ScatterChart: ({ children }: { children: ReactNode }) => (
      <div data-testid="scatter-chart">{children}</div>
    ),
    Scatter: () => null,
    XAxis: () => null,
    YAxis: () => null,
    CartesianGrid: () => null,
    Tooltip: () => null,
    ReferenceArea: () => null,
    ReferenceLine: ({ label }: { label?: { value?: string } }) => (
      <div data-testid="threshold-line">{label?.value}</div>
    ),
  };
});

describe("squad-usage-chart helpers", () => {
  it("computes 30%, 50% and 70% thresholds from playable minutes", () => {
    expect(computeUsageThresholds(900)).toEqual({ t30: 270, t50: 450, t70: 630 });
    expect(computeUsageThresholds(0)).toEqual({ t30: 0, t50: 0, t70: 0 });
  });

  it("classifies player usage tiers cleanly at boundary percentages", () => {
    expect(getUsageTier(70)).toBe("core");
    expect(getUsageTier(85)).toBe("core");
    expect(getUsageTier(50)).toBe("high");
    expect(getUsageTier(69)).toBe("high");
    expect(getUsageTier(30)).toBe("mid");
    expect(getUsageTier(49)).toBe("mid");
    expect(getUsageTier(29)).toBe("low");
  });
});

describe("SquadUsageChart", () => {
  beforeEach(() => {
    useSettingsStore.setState({ defaultDuration: 90 });
    useStatsStore.setState({
      playerLeaderboard: [],
      teamRecord: null,
      detailedContext: null,
      matchFilter: "all",
    });
  });

  it("renders empty state when no players have appearances", () => {
    render(<SquadUsageChart />);
    expect(screen.getByText(/Nessun dato disponibile/i)).toBeInTheDocument();
    expect(screen.queryByTestId("scatter-chart")).not.toBeInTheDocument();
  });

  it("renders scatter matrix with 30%, 50% and 70% dashed threshold labels", () => {
    useStatsStore.setState({
      teamRecord: {
        wins: 6,
        draws: 2,
        losses: 2,
        goalsFor: 20,
        goalsAgainst: 10,
        matchesPlayed: 10,
      },
      playerLeaderboard: [
        {
          playerId: "p1",
          name: "Rossi Mario",
          lastName: "Rossi",
          stats: { appearances: 10, goals: 5, assists: 2, avgMinutes: 80, yellowCards: 1, redCards: 0 },
        },
        {
          playerId: "p2",
          name: "Bianchi Luca",
          lastName: "Bianchi",
          stats: { appearances: 5, goals: 1, assists: 0, avgMinutes: 40, yellowCards: 0, redCards: 0 },
        },
      ],
    });

    render(<SquadUsageChart />);

    expect(screen.getByText("Matrice Utilizzo Rosa")).toBeInTheDocument();
    expect(screen.getByText(/2 giocatori · 900' disponibili/i)).toBeInTheDocument();

    const lines = screen.getAllByTestId("threshold-line").map((el) => el.textContent);
    expect(lines).toEqual(["30% (270')", "50% (450')", "70% (630')"]);
  });
});
