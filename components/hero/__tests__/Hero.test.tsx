import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FogCanvas } from "@/components/hero/FogCanvas";
import { Hero } from "@/components/hero/Hero";
import { createClockHarness, createMockWebGl2 } from "@/test/fixtures";
import { renderSaans } from "@/test/render";

describe("Hero and FogCanvas", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("Hero toggle switches aria-pressed, updates inputs, and submits city form", async () => {
    const user = userEvent.setup();
    const onSmogLevelChange = vi.fn();
    const onCityChange = vi.fn();
    const onHouseholdChange = vi.fn();
    const onSearch = vi.fn();

    const { rerender } = renderSaans(
      <Hero
        sky={{ smogLevel: 1, onSmogLevelChange, reducedMotion: true }}
        form={{
          cityInput: "Delhi",
          onCityChange,
          household: "default",
          onHouseholdChange,
          onSearch,
          loading: false,
        }}
        status={{ message: "Sample", warn: false }}
      />
    );

    const clearBtn = screen.getByRole("button", { name: "Clear day" });
    const smogBtn = screen.getByRole("button", { name: "Smog day" });
    expect(clearBtn).toHaveAttribute("aria-pressed", "false");
    expect(smogBtn).toHaveAttribute("aria-pressed", "true");

    await user.click(clearBtn);
    expect(onSmogLevelChange).toHaveBeenCalledWith(0);

    await user.click(smogBtn);
    expect(onSmogLevelChange).toHaveBeenCalledWith(1);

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
        sky={{ smogLevel: 0, onSmogLevelChange, reducedMotion: true }}
        form={{
          cityInput: "",
          onCityChange,
          household: "default",
          onHouseholdChange,
          onSearch,
          loading: true,
        }}
        status={{ message: "Please type at least 2 letters", warn: true }}
      />
    );
    expect(screen.getByRole("button", { name: "Clear day" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: "Checking…" })).toBeDisabled();
  });

  it("FogCanvas draws with WebGL2 and falls back cleanly when WebGL2 fails", () => {
    const mockGl = createMockWebGl2();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      (kind: string) =>
        kind === "webgl2" ? (mockGl as unknown as WebGL2RenderingContext) : null
    );

    const clock = createClockHarness();
    const { unmount } = renderSaans(<FogCanvas subscribe={clock.subscribe} />);
    expect(screen.getByTestId("fog-canvas")).toBeInTheDocument();
    clock.emit({ elapsedSec: 1, smogLevel: 1, reducedMotion: false });
    expect(mockGl.drawArrays).toHaveBeenCalled();
    fireEvent(window, new Event("resize"));
    unmount();

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const fallbackClock = createClockHarness();
    renderSaans(<FogCanvas subscribe={fallbackClock.subscribe} />);
    const canvases = screen.getAllByTestId("fog-canvas");
    const fallback = canvases[canvases.length - 1];
    expect(fallback?.getAttribute("style")).toContain("radial-gradient");
  });
});
