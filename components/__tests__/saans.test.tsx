import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { HowAccordion } from "@/components/HowAccordion";
import { Nav } from "@/components/Nav";
import { TodayCard } from "@/components/TodayCard";
import { SAMPLE_PM24 } from "@/lib/model/constants";

describe("Saans UI components", () => {
  it("Hero toggle switches aria-pressed and invokes onSkyChange", async () => {
    const user = userEvent.setup();
    const onSkyChange = vi.fn();

    const { rerender } = render(
      <Hero
        targetK={1}
        onSkyChange={onSkyChange}
        cityInput=""
        onCityChange={vi.fn()}
        household="default"
        onHouseholdChange={vi.fn()}
        onSearch={vi.fn()}
        loading={false}
        statusMessage="Sample"
        statusWarn={false}
        reducedMotion={true}
      />
    );

    const clearBtn = screen.getByRole("button", { name: "Clear day" });
    const smogBtn = screen.getByRole("button", { name: "Smog day" });
    expect(clearBtn).toHaveAttribute("aria-pressed", "false");
    expect(smogBtn).toHaveAttribute("aria-pressed", "true");

    await user.click(clearBtn);
    expect(onSkyChange).toHaveBeenCalledWith(0);

    rerender(
      <Hero
        targetK={0}
        onSkyChange={onSkyChange}
        cityInput=""
        onCityChange={vi.fn()}
        household="default"
        onHouseholdChange={vi.fn()}
        onSearch={vi.fn()}
        loading={false}
        statusMessage="Sample"
        statusWarn={false}
        reducedMotion={true}
      />
    );
    expect(screen.getByRole("button", { name: "Clear day" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("HowAccordion opens one row at a time with keyboard", async () => {
    const user = userEvent.setup();
    render(<HowAccordion />);

    const b1 = screen.getByRole("button", { name: /Read the air/i });
    const b2 = screen.getByRole("button", { name: /Count what you breathe/i });
    expect(b1).toHaveAttribute("aria-expanded", "true");
    expect(b2).toHaveAttribute("aria-expanded", "false");

    b2.focus();
    await user.keyboard("{Enter}");
    expect(b1).toHaveAttribute("aria-expanded", "false");
    expect(b2).toHaveAttribute("aria-expanded", "true");
  });

  it("TodayCard renders data table rows equal to the 24 hourly bars and highlights best window length", () => {
    const { container, rerender } = render(
      <TodayCard
        pm24={SAMPLE_PM24}
        startHour={0}
        source="Sample"
        place="Sample city"
        windowLength={2}
      />
    );
    const bars = container.querySelectorAll("#chart .bar");
    const table = screen.getByRole("table", { hidden: true });
    const rows = within(table).getAllByRole("row", { hidden: true });
    expect(bars).toHaveLength(24);
    // 1 header row + 24 data rows
    expect(rows).toHaveLength(25);
    expect(container.querySelectorAll("#chart .bar.best")).toHaveLength(2);

    rerender(
      <TodayCard
        pm24={SAMPLE_PM24}
        startHour={0}
        source="Sample"
        place="Sample city"
        windowLength={3}
      />
    );
    expect(container.querySelectorAll("#chart .bar.best")).toHaveLength(3);
  });

  it("Footer displays Open-Meteo credit link and medical disclaimer", () => {
    render(<Footer />);
    const link = screen.getByRole("link", {
      name: /Weather data by Open-Meteo\.com/i,
    });
    expect(link).toHaveAttribute("href", "https://open-meteo.com/");
    expect(
      screen.getByText(/Education only\. Not medical advice\./i)
    ).toBeInTheDocument();
  });

  it("Nav dropdown closes on Escape (restoring focus) and on outside click", async () => {
    const user = userEvent.setup();
    render(
      <div>
        <Nav />
        <button type="button">Outside target</button>
      </div>
    );

    const exploreBtn = screen.getByRole("button", { name: "Explore" });
    expect(exploreBtn).toHaveAttribute("aria-expanded", "false");

    await user.click(exploreBtn);
    expect(exploreBtn).toHaveAttribute("aria-expanded", "true");

    await user.keyboard("{Escape}");
    expect(exploreBtn).toHaveAttribute("aria-expanded", "false");
    expect(exploreBtn).toHaveFocus();

    await user.click(exploreBtn);
    expect(exploreBtn).toHaveAttribute("aria-expanded", "true");

    await user.click(screen.getByRole("button", { name: "Outside target" }));
    expect(exploreBtn).toHaveAttribute("aria-expanded", "false");
  });
});
