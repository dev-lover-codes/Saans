import { act, fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Benefits } from "@/components/sections/Benefits";
import { Colony } from "@/components/sections/Colony";
import { FinalCta } from "@/components/sections/FinalCta";
import { Playbook } from "@/components/sections/Playbook";
import { SAMPLE_PM24 } from "@/lib/model/constants";
import { computeSwaps } from "@/lib/model/swaps";
import { createClockHarness } from "@/test/fixtures";
import { renderSaans } from "@/test/render";

describe("Landing sections", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders Playbook groups, Benefits cards, Colony counters, and FinalCta motes", () => {
    const { swaps } = computeSwaps(SAMPLE_PM24, "school-family", 0);
    renderSaans(
      <>
        <Playbook
          swaps={swaps}
          place="Delhi, India"
          householdLabel="School family (3h outside)"
        />
        <Benefits />
      </>
    );

    expect(
      screen.getByRole("heading", { name: "Indoor air hacks" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Low-emission daily routines" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Sustainable alternatives" })
    ).toBeInTheDocument();
    expect(screen.getByText("Honest numbers")).toBeInTheDocument();

    const ctx2d = {
      clearRect: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      fillStyle: "",
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      ctx2d as unknown as RenderingContext
    );

    const ioCallbacks: Array<
      (entries: Array<{ isIntersecting: boolean; target: Element }>) => void
    > = [];
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(
          cb: (
            entries: Array<{ isIntersecting: boolean; target: Element }>
          ) => void
        ) {
          ioCallbacks.push(cb);
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );

    const clock = createClockHarness();
    const { rerender } = renderSaans(
      <FinalCta subscribe={clock.subscribe} reducedMotion={false} />
    );
    const motes = screen.getByTestId("motes-canvas");
    Object.defineProperty(motes, "clientWidth", {
      value: 200,
      configurable: true,
    });
    Object.defineProperty(motes, "clientHeight", {
      value: 0,
      configurable: true,
    });
    fireEvent(window, new Event("resize"));

    ioCallbacks.forEach((fn) => fn([{ isIntersecting: false, target: motes }]));
    clock.emit({ elapsedSec: 1, smogLevel: 0.5, reducedMotion: false });
    expect(ctx2d.arc).not.toHaveBeenCalled();

    ioCallbacks.forEach((fn) => fn([{ isIntersecting: true, target: motes }]));
    clock.emit({ elapsedSec: 2, smogLevel: 0.5, reducedMotion: false });
    expect(ctx2d.arc).toHaveBeenCalled();

    rerender(<FinalCta subscribe={clock.subscribe} reducedMotion={true} />);
    clock.emit({ elapsedSec: 3, smogLevel: 0.5, reducedMotion: true });

    let nowVal = 0;
    vi.spyOn(performance, "now").mockImplementation(() => nowVal);
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      nowVal += 1500;
      cb(nowVal);
      return 1;
    });
    renderSaans(<Colony reducedMotion={false} />);
    act(() => {
      ioCallbacks.forEach((fn) =>
        fn([{ isIntersecting: true, target: document.body }])
      );
    });
    expect(screen.getByText("120")).toBeInTheDocument();

    vi.stubGlobal("IntersectionObserver", undefined);
    renderSaans(<Colony reducedMotion={false} />);
    renderSaans(<Colony reducedMotion={true} />);
    renderSaans(<FinalCta subscribe={clock.subscribe} reducedMotion={false} />);
  });
});
