import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";

import type { Match } from "@/lib/types";
import { MatchHeatmap, type MatchRecord } from "./match-heatmap";

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeAll(() => {
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = ResizeObserverMock as typeof ResizeObserver;
  }
});

function buildMatch(overrides: Partial<Match> & Pick<Match, "id" | "opponent" | "date">): Match {
  return {
    userId: "u1",
    teamOwnerId: "u1",
    teamId: "t1",
    seasonId: "s1",
    isHome: true,
    type: "Campionato",
    duration: 90,
    status: "completed",
    result: { home: 3, away: 1 },
    ...overrides,
  };
}

const sampleRecords: MatchRecord[] = [
  {
    match: buildMatch({ id: "m1", opponent: "Bollate", date: "2026-09-05" }),
    status: "titolare",
    minutesPlayed: 90,
  },
  {
    match: buildMatch({ id: "m2", opponent: "Seregno", date: "2026-09-12" }),
    status: "entrato",
    minutesPlayed: 25,
  },
  {
    match: buildMatch({ id: "m3", opponent: "Legnano", date: "2026-09-19" }),
    status: "inutilizzato",
    minutesPlayed: 0,
  },
  {
    match: buildMatch({ id: "m4", opponent: "Varese", date: "2026-09-26" }),
    status: "non_convocato",
    minutesPlayed: 0,
  },
];

describe("MatchHeatmap", () => {
  it("opens popover on titolare dot click with opponent, status, and minutes without match outcome", () => {
    render(<MatchHeatmap records={sampleRecords} />);

    fireEvent.click(
      screen.getByRole("button", { name: "Giornata 1 - Bollate - Titolare" }),
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("05/09");
    expect(dialog).toHaveTextContent("Bollate");
    expect(dialog).toHaveTextContent("Titolare");
    expect(dialog).toHaveTextContent("90'");
    expect(dialog).not.toHaveTextContent("3-1");
    expect(dialog).not.toHaveTextContent(/vittoria|pareggio|sconfitta/i);
  });

  it("switches popover to non_convocato dot with opponent, Non convocato, and 0'", () => {
    render(<MatchHeatmap records={sampleRecords} />);

    fireEvent.click(
      screen.getByRole("button", { name: "Giornata 1 - Bollate - Titolare" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Giornata 4 - Varese - Non convocato" }),
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("Varese");
    expect(dialog).toHaveTextContent("Non convocato");
    expect(dialog).toHaveTextContent("0'");
    expect(dialog).not.toHaveTextContent("Bollate");
  });

  it("shows Subentrato with played minutes and Panchina with 0'", () => {
    render(<MatchHeatmap records={sampleRecords} />);

    fireEvent.click(
      screen.getByRole("button", { name: "Giornata 2 - Seregno - Subentrato" }),
    );
    let dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("Seregno");
    expect(dialog).toHaveTextContent("Subentrato");
    expect(dialog).toHaveTextContent("25'");

    fireEvent.click(
      screen.getByRole("button", { name: "Giornata 3 - Legnano - Panchina" }),
    );
    dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("Legnano");
    expect(dialog).toHaveTextContent("Panchina");
    expect(dialog).toHaveTextContent("0'");
  });

  it("closes popover when clicking the active dot again", () => {
    render(<MatchHeatmap records={sampleRecords} />);

    const dot = screen.getByRole("button", { name: "Giornata 1 - Bollate - Titolare" });
    fireEvent.click(dot);
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.click(dot);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders compact personal results bar and opens popover with V/N/P counts and percentages", () => {
    render(
      <MatchHeatmap
        records={sampleRecords}
        personalResults={{ wins: 6, draws: 2, losses: 2 }}
      />,
    );

    const barButton = screen.getByRole("button", {
      name: "Risultati personali: V 6 (60%), N 2 (20%), P 2 (20%)",
    });
    expect(screen.getByText("V 60%")).toBeInTheDocument();
    expect(screen.getByText("N 20%")).toBeInTheDocument();
    expect(screen.getByText("P 20%")).toBeInTheDocument();

    fireEvent.click(barButton);
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("10 partite");
    expect(dialog).toHaveTextContent("V: 6 (60%)");
    expect(dialog).toHaveTextContent("N: 2 (20%)");
    expect(dialog).toHaveTextContent("P: 2 (20%)");
  });

  it("handles zero personal results cleanly without NaN", () => {
    render(
      <MatchHeatmap
        records={sampleRecords}
        personalResults={{ wins: 0, draws: 0, losses: 0 }}
      />,
    );

    const barButton = screen.getByRole("button", {
      name: "Risultati personali: V 0 (0%), N 0 (0%), P 0 (0%)",
    });
    fireEvent.click(barButton);
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("0 partite");
    expect(dialog).toHaveTextContent("V: 0 (0%)");
    expect(dialog).toHaveTextContent("N: 0 (0%)");
    expect(dialog).toHaveTextContent("P: 0 (0%)");
  });
});
