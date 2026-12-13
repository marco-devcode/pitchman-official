import "@testing-library/jest-dom";
import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";

import { useStatsStore } from "@/store/useStatsStore";
import { GoalsIntervalChart } from "./goals-interval-chart";

jest.mock("recharts", () => {
    const actual = jest.requireActual<typeof import("recharts")>("recharts");
    return {
        ...actual,
        ResponsiveContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
        BarChart: ({ children }: { children: ReactNode }) => (
            <div data-testid="bar-chart">{children}</div>
        ),
        Bar: () => null,
        XAxis: () => null,
        YAxis: () => null,
        CartesianGrid: () => null,
        Tooltip: () => null,
    };
});

const emptyIntervals = [
    { name: "1-30'", value: 0, fill: "#ace504" },
    { name: "31-60'", value: 0, fill: "rgba(172, 229, 4, 0.6)" },
    { name: "61-90'+", value: 0, fill: "rgba(172, 229, 4, 0.3)" },
];

const scoredIntervals = [
    { name: "1-30'", value: 2, fill: "#ace504" },
    { name: "31-60'", value: 1, fill: "rgba(172, 229, 4, 0.6)" },
    { name: "61-90'+", value: 3, fill: "rgba(172, 229, 4, 0.3)" },
];

const concededIntervals = [
    { name: "1-30'", value: 1, fill: "#f43f5e" },
    { name: "31-60'", value: 0, fill: "#fb7185" },
    { name: "61-90'+", value: 2, fill: "#fda4af" },
];

beforeEach(() => {
    useStatsStore.setState({
        goalsIntervals: emptyIntervals,
        goalsConcededIntervals: emptyIntervals,
    });
});

describe("GoalsIntervalChart", () => {
    it("renders grouped bar chart with totals when both scored and conceded goals exist", () => {
        useStatsStore.setState({
            goalsIntervals: scoredIntervals,
            goalsConcededIntervals: concededIntervals,
        });

        render(<GoalsIntervalChart />);

        expect(screen.getByText("Gol per Intervallo")).toBeInTheDocument();
        expect(screen.getByText("Gol Fatti (6)")).toBeInTheDocument();
        expect(screen.getByText("Gol Subiti (3)")).toBeInTheDocument();
        expect(screen.getByTestId("bar-chart")).toBeInTheDocument();
    });

    it("renders grouped bar chart when only scored goals exist", () => {
        useStatsStore.setState({
            goalsIntervals: scoredIntervals,
            goalsConcededIntervals: emptyIntervals,
        });

        render(<GoalsIntervalChart />);

        expect(screen.getByText("Gol Fatti (6)")).toBeInTheDocument();
        expect(screen.getByText("Gol Subiti (0)")).toBeInTheDocument();
        expect(screen.getByTestId("bar-chart")).toBeInTheDocument();
    });

    it("renders grouped bar chart when only conceded goals exist", () => {
        useStatsStore.setState({
            goalsIntervals: emptyIntervals,
            goalsConcededIntervals: concededIntervals,
        });

        render(<GoalsIntervalChart />);

        expect(screen.getByText("Gol Fatti (0)")).toBeInTheDocument();
        expect(screen.getByText("Gol Subiti (3)")).toBeInTheDocument();
        expect(screen.getByTestId("bar-chart")).toBeInTheDocument();
    });

    it("shows global empty state when neither scored nor conceded goals exist", () => {
        render(<GoalsIntervalChart />);

        expect(screen.getByText("Gol per Intervallo")).toBeInTheDocument();
        expect(screen.getByText("Nessun gol registrato finora.")).toBeInTheDocument();
        expect(screen.queryByTestId("bar-chart")).not.toBeInTheDocument();
    });
});
