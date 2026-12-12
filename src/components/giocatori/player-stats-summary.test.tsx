import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";

import {
  PlayerStatsSummary,
  type PlayerDetailStats,
  type PlayerStatsBenchmarks,
} from "./player-stats-summary";

const baseStats: PlayerDetailStats = {
  appearances: 14,
  goals: 7,
  assists: 0,
  avgMinutes: 80,
  yellowCards: 2,
  redCards: 0,
  totalMinutes: 1121,
  wins: 9,
  losses: 3,
  draws: 2,
  cleanSheets: 0,
  goalsConcededOnPitch: 12,
  goalsScoredOnPitch: 24,
  starts: 13,
  subs: 1,
  bench: 2,
  notConvoked: 1,
  goalsPer90: 0.56,
  assistsPer90: 0,
  gaPer90: 0.56,
  minutesPerAppearance: 80,
  matchDuration: 80,
  trainingAttendanceRate: 85,
};

const baseBenchmarks: PlayerStatsBenchmarks = {
  completedMatches: 17,
  teamGoalsFor: 30,
  teamGoalsAgainst: 18,
  maxGoals: 9,
  maxAssists: 5,
  maxYellowCards: 4,
  maxRedCards: 1,
  maxGoalsPer90: 0.8,
  maxAssistsPer90: 0.5,
  maxGaPer90: 1.1,
};

describe("PlayerStatsSummary", () => {
  it("renders all 4 separate cards and all 18 stats with formatted values", () => {
    render(<PlayerStatsSummary stats={baseStats} benchmarks={baseBenchmarks} />);

    expect(screen.getByText("Riepilogo")).toBeInTheDocument();
    expect(screen.getByText("Attacco")).toBeInTheDocument();
    expect(
      screen.getByText("Gol fatti/subiti dalla squadra mentre in campo"),
    ).toBeInTheDocument();
    expect(screen.getByText("Disciplina e Allenamento")).toBeInTheDocument();
    expect(screen.queryByText("Attacco e Squadra")).not.toBeInTheDocument();

    expect(screen.getByText("Partite giocate")).toBeInTheDocument();
    expect(screen.getByText("14")).toBeInTheDocument();
    expect(screen.getByText("Titolare")).toBeInTheDocument();
    expect(screen.getByText("13")).toBeInTheDocument();
    expect(screen.getByText("Da subentrato")).toBeInTheDocument();
    expect(screen.getByText("In panchina")).toBeInTheDocument();
    expect(screen.getByText("Non convocato")).toBeInTheDocument();
    expect(screen.getByText("Minuti giocati")).toBeInTheDocument();
    expect(screen.getByText("1121'")).toBeInTheDocument();
    expect(screen.getByText("Minuti / Presenza")).toBeInTheDocument();
    expect(screen.getByText("80'")).toBeInTheDocument();

    expect(screen.getByText("Gol")).toBeInTheDocument();
    expect(screen.getByText("7")).toBeInTheDocument();
    expect(screen.getByText("Assist")).toBeInTheDocument();
    expect(screen.getByText("Un gol ogni...")).toBeInTheDocument();
    expect(screen.getByText("160")).toBeInTheDocument();
    expect(screen.getByText("Gol / 80'")).toBeInTheDocument();
    expect(screen.getByText("Assist / 80'")).toBeInTheDocument();
    expect(screen.getByText("G+A / 80'")).toBeInTheDocument();
    expect(screen.getByText("Gol fatti")).toBeInTheDocument();
    expect(screen.getByText("24")).toBeInTheDocument();
    expect(screen.getByText("Gol subiti")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();

    expect(screen.getByText("Ammonizioni")).toBeInTheDocument();
    expect(screen.getByText("Espulsioni")).toBeInTheDocument();
    expect(screen.getByText("Presenze allenamento")).toBeInTheDocument();
    expect(screen.getByText("85%")).toBeInTheDocument();
  });

  it("renders fallback dashes when goals is 0 and trainingAttendanceRate is null", () => {
    render(
      <PlayerStatsSummary
        stats={{
          ...baseStats,
          goals: 0,
          trainingAttendanceRate: null,
        }}
        benchmarks={baseBenchmarks}
      />,
    );

    const dashes = screen.getAllByText("---");
    expect(dashes).toHaveLength(2);
  });
});
