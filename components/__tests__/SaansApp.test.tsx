import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Footer } from "@/components/layout/Footer";
import { SaansApp } from "@/components/SaansApp";
import { Benefits } from "@/components/sections/Benefits";
import { mockMatchMedia, reqUrl, SAMPLE_AIR_PAYLOAD } from "@/test/fixtures";
import { renderSaans } from "@/test/render";

describe("SaansApp shell", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockMatchMedia(false);
  });

  it("renders shell, searches city, and triggers Explain it simply", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => {
        const url = reqUrl(input);
        if (url.includes("/api/explain")) {
          return Promise.resolve(
            new Response(
              JSON.stringify({ text: "Easy summary", usedAI: false }),
              { status: 200 }
            )
          );
        }
        if (url.includes("/api/air")) {
          return Promise.resolve(
            new Response(JSON.stringify(SAMPLE_AIR_PAYLOAD), { status: 200 })
          );
        }
        return Promise.resolve(new Response("{}", { status: 500 }));
      })
    );

    renderSaans(
      <SaansApp benefitsSlot={<Benefits />} footerSlot={<Footer />} />
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveAccessibleName(
      "Breathe on a budget"
    );

    await user.click(screen.getByRole("button", { name: "Build my budget" }));
    expect(
      await screen.findByText("Your location: Delhi, India")
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Explain it simply" }));
    expect(await screen.findByText("Easy summary")).toBeInTheDocument();
  });
});
