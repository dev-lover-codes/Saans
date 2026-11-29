import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ExplainPanel } from "@/components/today/ExplainPanel";
import { TodayCard } from "@/components/today/TodayCard";
import { WindowOracle } from "@/components/today/WindowOracle";
import { SAMPLE_PM24 } from "@/lib/model/constants";
import { renderSaans } from "@/test/render";

describe("TodaySection components", () => {
  it("TodayCard renders 24 table rows, highlights windowLength bars, and shows ground station", () => {
    const { rerender } = renderSaans(
      <TodayCard
        pm24={SAMPLE_PM24}
        startHour={0}
        source="Live"
        place="Delhi, India"
        windowLength={2}
        groundStation={{ value: 135, distanceKm: 2.1, name: "ITO" }}
      />
    );
    const chart = screen.getByTestId("pm-chart");
    const table = screen.getByRole("table", { hidden: true });
    const rows = within(table).getAllByRole("row", { hidden: true });
    expect(chart.querySelectorAll("[title]")).toHaveLength(24);
    expect(rows).toHaveLength(25);
    expect(chart.querySelectorAll('[data-best="true"]')).toHaveLength(2);
    expect(screen.getByText(/Nearest sensor \(ITO/i)).toBeInTheDocument();

    rerender(
      <TodayCard
        pm24={SAMPLE_PM24}
        startHour={0}
        source="Live"
        place="Delhi, India"
        windowLength={3}
      />
    );
    expect(chart.querySelectorAll('[data-best="true"]')).toHaveLength(3);

    rerender(
      <TodayCard
        pm24={SAMPLE_PM24}
        startHour={0}
        source="Sample"
        place="Sample"
        windowLength={99}
      />
    );
    expect(chart.querySelectorAll('[data-best="true"]')).toHaveLength(24);
  });

  it("WindowOracle updates window duration on select change", async () => {
    const user = userEvent.setup();
    const onLengthChange = vi.fn();
    renderSaans(
      <WindowOracle
        pm24={SAMPLE_PM24}
        startHour={0}
        onLengthHoursChange={onLengthChange}
      />
    );

    await user.selectOptions(
      screen.getByLabelText(/How long do you need outside/i),
      "3"
    );
    expect(onLengthChange).toHaveBeenCalledWith(3);
    expect(screen.getByText(/11am – 2pm/)).toBeInTheDocument();
  });

  it("ExplainPanel shows AI vs built-in badges, loading state, and error status", async () => {
    const user = userEvent.setup();
    const onExplain = vi.fn();
    const { rerender } = renderSaans(
      <ExplainPanel
        state={{
          text: "Built text",
          usedAI: true,
          loading: false,
          error: null,
        }}
        onExplain={onExplain}
      />
    );
    expect(
      screen.getByText("Written by AI, numbers by Saans")
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Explain it simply" }));
    expect(onExplain).toHaveBeenCalled();

    rerender(
      <ExplainPanel
        state={{ text: null, usedAI: false, loading: true, error: "Oops" }}
        onExplain={onExplain}
      />
    );
    expect(screen.getByText("Oops")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Writing summary…" })
    ).toBeDisabled();
  });
});
