import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { HowAccordion } from "@/components/HowAccordion";
import { Nav } from "@/components/Nav";
import { Playbook } from "@/components/Playbook";
import { SwapStory } from "@/components/SwapStory";
import { TodayCard } from "@/components/TodayCard";
import { WindowOracle } from "@/components/WindowOracle";
import { SAMPLE_PM24 } from "@/lib/model/constants";
import { computeSwaps } from "@/lib/model/swaps";

describe("Saans UI components", () => {
  it("Hero toggle switches aria-pressed, updates inputs, and submits city form", async () => {
    const user = userEvent.setup();
    const onSkyChange = vi.fn();
    const onCityChange = vi.fn();
    const onHouseholdChange = vi.fn();
    const onSearch = vi.fn();

    const { rerender } = render(
      <Hero
        targetK={1}
        onSkyChange={onSkyChange}
        cityInput="Delhi"
        onCityChange={onCityChange}
        household="default"
        onHouseholdChange={onHouseholdChange}
        onSearch={onSearch}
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

    await user.click(smogBtn);
    expect(onSkyChange).toHaveBeenCalledWith(1);

    await user.type(screen.getByLabelText("City name"), "a");
    expect(onCityChange).toHaveBeenCalled();

    await user.selectOptions(
      screen.getByLabelText("Household"),
      "school-family"
    );
    expect(onHouseholdChange).toHaveBeenCalledWith("school-family");

    await user.click(screen.getByRole("button", { name: "Build my budget" }));
    expect(onSearch).toHaveBeenCalledWith("Delhi");

    rerender(
      <Hero
        targetK={0}
        onSkyChange={onSkyChange}
        cityInput=""
        onCityChange={onCityChange}
        household="default"
        onHouseholdChange={onHouseholdChange}
        onSearch={onSearch}
        loading={true}
        statusMessage="Please type at least 2 letters"
        statusWarn={true}
        reducedMotion={true}
      />
    );
    expect(screen.getByRole("button", { name: "Clear day" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: "Checking…" })).toBeDisabled();
  });

  it("HowAccordion opens one row at a time and collapses on second click", async () => {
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

    await user.click(b2);
    expect(b2).toHaveAttribute("aria-expanded", "false");
  });

  it("TodayCard renders 24 table rows, highlights windowLength bars, and shows ground station", () => {
    const { container, rerender } = render(
      <TodayCard
        pm24={SAMPLE_PM24}
        startHour={0}
        source="Live"
        place="Delhi, India"
        windowLength={2}
        groundStation={{ value: 135, distanceKm: 2.1, name: "ITO" }}
      />
    );
    const bars = container.querySelectorAll("#chart .bar");
    const table = screen.getByRole("table", { hidden: true });
    const rows = within(table).getAllByRole("row", { hidden: true });
    expect(bars).toHaveLength(24);
    expect(rows).toHaveLength(25);
    expect(container.querySelectorAll("#chart .bar.best")).toHaveLength(2);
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
    expect(container.querySelectorAll("#chart .bar.best")).toHaveLength(3);

    rerender(
      <TodayCard
        pm24={SAMPLE_PM24}
        startHour={0}
        source="Sample"
        place="Sample"
        windowLength={99}
      />
    );
    expect(container.querySelectorAll("#chart .bar.best")).toHaveLength(24);
  });

  it("WindowOracle updates window duration on select change", async () => {
    const user = userEvent.setup();
    const onLengthChange = vi.fn();
    render(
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

  it("SwapStory and Playbook render 4 swaps, Why this works, and 3 challenge groups", () => {
    const { swaps } = computeSwaps(SAMPLE_PM24, "school-family", 0);
    render(
      <>
        <SwapStory swaps={swaps} reducedMotion={true} />
        <Playbook
          swaps={swaps}
          place="Delhi, India"
          householdLabel="School family (3h outside)"
        />
      </>
    );

    expect(
      screen.getAllByText(/Why this works:/i).length
    ).toBeGreaterThanOrEqual(4);
    expect(
      screen.getByRole("heading", { name: "Indoor air hacks" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Low-emission daily routines" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Sustainable alternatives" })
    ).toBeInTheDocument();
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

    await user.click(exploreBtn);
    await user.click(screen.getByRole("link", { name: /Today's air/i }));
    expect(exploreBtn).toHaveAttribute("aria-expanded", "false");

    await user.click(exploreBtn);
    await user.click(screen.getByRole("link", { name: /The Breath Budget/i }));
    await user.click(exploreBtn);
    await user.click(screen.getByRole("link", { name: /Small swaps/i }));
    await user.click(exploreBtn);
    await user.click(
      screen.getByRole("link", { name: /Home & street playbook/i })
    );
    expect(exploreBtn).toHaveAttribute("aria-expanded", "false");
  });
});
