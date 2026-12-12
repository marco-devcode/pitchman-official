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
        PieChart: ({ children }: { children: ReactNode }) => (
            <div data-testid="pie-chart">{children}</div>
        ),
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
    it("renders both Gol Fatti and Gol Subiti side-by-side when both have data", () => {
        useStatsStore.setState({
            goalsIntervals: scoredIntervals,
            goalsConcededIntervals: concededIntervals,
        });

        const { container } = render(<GoalsIntervalChart />);

        expect(screen.getByText("Gol per Intervallo")).toBeInTheDocument();
        expect(screen.getByText("Gol Fatti")).toBeInTheDocument();
        expect(screen.getByText("Gol Subiti")).toBeInTheDocument();
        expect(container.querySelector(".md\\:grid-cols-2")).not.toBeNull();
        expect(screen.getAllByTestId("pie-chart")).toHaveLength(2);
    });

    it("shows empty message for Gol Subiti when only scored goals exist", () => {
        useStatsStore.setState({
            goalsIntervals: scoredIntervals,
            goalsConcededIntervals: emptyIntervals,
        });

        render(<GoalsIntervalChart />);

        expect(screen.getByText("Gol Fatti")).toBeInTheDocument();
        expect(screen.getByText("Gol Subiti")).toBeInTheDocument();
        expect(screen.getByText("Nessun gol subito finora.")).toBeInTheDocument();
        expect(screen.getAllByTestId("pie-chart")).toHaveLength(1);
    });

    it("shows empty message for Gol Fatti when only conceded goals exist", () => {
        useStatsStore.setState({
            goalsIntervals: emptyIntervals,
            goalsConcededIntervals: concededIntervals,
        });

        render(<GoalsIntervalChart />);

        expect(screen.getByText("Gol Fatti")).toBeInTheDocument();
        expect(screen.getByText("Gol Subiti")).toBeInTheDocument();
        expect(screen.getByText("Nessun gol segnato finora.")).toBeInTheDocument();
        expect(screen.getAllByTestId("pie-chart")).toHaveLength(1);
    });

    it("shows global empty state when neither scored nor conceded goals exist", () => {
        render(<GoalsIntervalChart />);

        expect(screen.getByText("Gol per Intervallo")).toBeInTheDocument();
        expect(screen.getByText("Nessun gol registrato finora.")).toBeInTheDocument();
        expect(screen.queryByTestId("pie-chart")).not.toBeInTheDocument();
    });
});
