import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Benefits } from "@/components/Benefits";
import { Colony } from "@/components/Colony";
import { ExplainPanel } from "@/components/ExplainPanel";
import { FinalCta } from "@/components/FinalCta";
import { FogCanvas } from "@/components/FogCanvas";
import { Footer } from "@/components/Footer";
import { SaansApp } from "@/components/SaansApp";
import { SwapStory } from "@/components/SwapStory";
import { SAMPLE_PM24 } from "@/lib/model/constants";
import { computeSwaps } from "@/lib/model/swaps";

describe("Saans secondary sections and full app", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });
  });

  it("renders Benefits, Colony (reducedMotion & IntersectionObserver), ExplainPanel, FinalCta, and FogCanvas", async () => {
    const user = userEvent.setup();
    render(<Benefits />);
    expect(screen.getByText("Honest numbers")).toBeInTheDocument();

    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(
          private cb: (
            entries: Array<{ isIntersecting: boolean; target: Element }>
          ) => void
        ) {}
        observe(target: Element) {
          this.cb([{ isIntersecting: true, target }]);
        }
        unobserve() {}
        disconnect() {}
      }
    );

    const { rerender } = render(<Colony reducedMotion={true} />);
    expect(screen.getByText("120")).toBeInTheDocument();
    rerender(<Colony reducedMotion={false} />);

    const onExplain = vi.fn();
    const { rerender: rerenderExplain } = render(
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

    rerenderExplain(
      <ExplainPanel
        state={{ text: null, usedAI: false, loading: true, error: "Oops" }}
        onExplain={onExplain}
      />
    );
    expect(screen.getByText("Oops")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Writing summary…" })
    ).toBeDisabled();

    const callbacks: Array<
      (t: { elapsedSec: number; k: number; reducedMotion: boolean }) => void
    > = [];
    const subscribe = (
      cb: (t: { elapsedSec: number; k: number; reducedMotion: boolean }) => void
    ) => {
      callbacks.push(cb);
      return () => {};
    };

    render(<FinalCta subscribe={subscribe} reducedMotion={false} />);
    expect(
      screen.getByText(/Plan tomorrow's breath tonight/i)
    ).toBeInTheDocument();

    const mockGl = {
      VERTEX_SHADER: 1,
      FRAGMENT_SHADER: 2,
      COMPILE_STATUS: 3,
      LINK_STATUS: 4,
      ARRAY_BUFFER: 5,
      STATIC_DRAW: 6,
      FLOAT: 7,
      BLEND: 8,
      ONE: 9,
      ONE_MINUS_SRC_ALPHA: 10,
      COLOR_BUFFER_BIT: 16384,
      TRIANGLE_STRIP: 5,
      createProgram: vi.fn(() => ({})),
      createShader: vi.fn(() => ({})),
      shaderSource: vi.fn(),
      compileShader: vi.fn(),
      getShaderParameter: vi.fn(() => true),
      getShaderInfoLog: vi.fn(() => ""),
      deleteShader: vi.fn(),
      attachShader: vi.fn(),
      linkProgram: vi.fn(),
      getProgramParameter: vi.fn(() => true),
      useProgram: vi.fn(),
      createBuffer: vi.fn(() => ({})),
      bindBuffer: vi.fn(),
      bufferData: vi.fn(),
      getAttribLocation: vi.fn(() => 0),
      enableVertexAttribArray: vi.fn(),
      vertexAttribPointer: vi.fn(),
      enable: vi.fn(),
      blendFunc: vi.fn(),
      getUniformLocation: vi.fn(() => ({})),
      viewport: vi.fn(),
      clearColor: vi.fn(),
      clear: vi.fn(),
      uniform1f: vi.fn(),
      uniform2f: vi.fn(),
      drawArrays: vi.fn(),
    };
    const origDescriptor = Object.getOwnPropertyDescriptor(
      HTMLCanvasElement.prototype,
      "getContext"
    );
    const origFn = origDescriptor?.value as
      | ((
          this: HTMLCanvasElement,
          kind: "2d",
          options?: CanvasRenderingContext2DSettings
        ) => RenderingContext | null)
      | undefined;
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      function (
        this: HTMLCanvasElement,
        kind: string,
        options?: unknown
      ): RenderingContext | null {
        if (kind === "webgl2") {
          return mockGl as unknown as WebGL2RenderingContext;
        }
        return origFn
          ? origFn.call(
              this,
              kind as "2d",
              options as CanvasRenderingContext2DSettings
            )
          : null;
      } as typeof HTMLCanvasElement.prototype.getContext
    );

    const { container } = render(<FogCanvas subscribe={subscribe} />);
    expect(container.querySelector("canvas#fog")).toBeInTheDocument();
    callbacks.forEach((cb) =>
      cb({ elapsedSec: 1, k: 1, reducedMotion: false })
    );
    expect(mockGl.drawArrays).toHaveBeenCalled();
  });

  it("covers FogCanvas WebGL fallback, offscreen pause, FinalCta motes loop, and Colony fallback", () => {
    const callbacks: Array<
      (t: { elapsedSec: number; k: number; reducedMotion: boolean }) => void
    > = [];
    const subscribe = (
      cb: (t: { elapsedSec: number; k: number; reducedMotion: boolean }) => void
    ) => {
      callbacks.push(cb);
      return () => {};
    };

    // 1. WebGL fails -> fallback style on canvas
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const { container } = render(<FogCanvas subscribe={subscribe} />);
    const fog = container.querySelector("canvas#fog") as HTMLCanvasElement;
    expect(fog.style.background).toContain("radial-gradient");

    // 2. FinalCta with 2D context + visible motes wrapping past height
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

    const { rerender } = render(
      <FinalCta subscribe={subscribe} reducedMotion={false} />
    );
    const motes = document.getElementById("motes") as HTMLCanvasElement;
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
    callbacks.forEach((cb) =>
      cb({ elapsedSec: 1, k: 0.5, reducedMotion: false })
    );
    expect(ctx2d.arc).not.toHaveBeenCalled();

    ioCallbacks.forEach((fn) => fn([{ isIntersecting: true, target: motes }]));
    callbacks.forEach((cb) =>
      cb({ elapsedSec: 2, k: 0.5, reducedMotion: false })
    );
    expect(ctx2d.arc).toHaveBeenCalled();

    rerender(<FinalCta subscribe={subscribe} reducedMotion={true} />);
    callbacks.forEach((cb) =>
      cb({ elapsedSec: 3, k: 0.5, reducedMotion: true })
    );

    // 3. Colony animation completion via rAF + performance.now
    let nowVal = 0;
    vi.spyOn(performance, "now").mockImplementation(() => nowVal);
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      nowVal += 1500;
      cb(nowVal);
      return 1;
    });
    render(<Colony reducedMotion={false} />);
    act(() => {
      ioCallbacks.forEach((fn) =>
        fn([{ isIntersecting: true, target: document.body }])
      );
    });
    expect(screen.getByText("120")).toBeInTheDocument();

    // 4. Without IntersectionObserver defined
    vi.stubGlobal("IntersectionObserver", undefined);
    render(<Colony reducedMotion={false} />);
    render(<FinalCta subscribe={subscribe} reducedMotion={false} />);
  });

  it("updates SwapStory progress and --sk on window scroll", () => {
    const { swaps } = computeSwaps(SAMPLE_PM24, "default", 0);
    render(<SwapStory swaps={swaps} reducedMotion={false} />);

    const track = document.getElementById("track");
    expect(track).not.toBeNull();
    if (!track) return;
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
    const prog = document.getElementById("prog");
    expect(parseFloat(prog?.style.width ?? "0")).toBeGreaterThan(0);
  });

  it("renders SaansApp shell and triggers Explain it simply", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => {
        let url = "";
        if (typeof input === "string") {
          url = input;
        } else {
          url = input instanceof Request ? input.url : input.href;
        }
        if (url.includes("/api/explain")) {
          return Promise.resolve(
            new Response(
              JSON.stringify({ text: "Easy summary", usedAI: false }),
              { status: 200 }
            )
          );
        }
        return Promise.resolve(new Response("{}", { status: 500 }));
      })
    );

    render(<SaansApp benefitsSlot={<Benefits />} footerSlot={<Footer />} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveAccessibleName(
      "Breathe on a budget"
    );
    await user.click(screen.getByRole("button", { name: "Explain it simply" }));
    expect(await screen.findByText("Easy summary")).toBeInTheDocument();
  });
});
