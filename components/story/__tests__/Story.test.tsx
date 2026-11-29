import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { HowAccordion } from "@/components/story/HowAccordion";
import { SwapStory } from "@/components/story/SwapStory";
import { SAMPLE_PM24 } from "@/lib/model/constants";
import { computeSwaps } from "@/lib/model/swaps";
import { renderSaans } from "@/test/render";

describe("Story components", () => {
  it("HowAccordion opens one row at a time and collapses on second click", async () => {
    const user = userEvent.setup();
    renderSaans(<HowAccordion />);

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

  it("SwapStory updates progress and --story-clear-level on scroll and snaps when reducedMotion=true", () => {
    const { swaps } = computeSwaps(SAMPLE_PM24, "school-family", 0);
    const { rerender } = renderSaans(
      <SwapStory swaps={swaps} reducedMotion={false} />
    );

    expect(
      screen.getAllByText(/Why this works:/i).length
    ).toBeGreaterThanOrEqual(4);

    const track = screen.getByTestId("swap-story-track");
    Object.defineProperty(track, "offsetHeight", {
      value: 2000,
      configurable: true,
    });
    vi.spyOn(track, "getBoundingClientRect").mockReturnValue({
      top: -1000,
      bottom: 1000,
      left: 0,
      right: 1000,
      width: 1000,
      height: 2000,
      x: 0,
      y: -1000,
      toJSON: () => ({}),
    });
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      cb(0);
      return 1;
    });

    fireEvent.scroll(window);
    const prog = screen.getByTestId("swap-story-progress");
    expect(
      parseFloat(prog.style.getPropertyValue("--story-progress"))
    ).toBeGreaterThan(0);

    rerender(<SwapStory swaps={swaps} reducedMotion={true} />);
    expect(
      document.documentElement.style.getPropertyValue("--story-clear-level")
    ).toBe("1.000");
  });
});
