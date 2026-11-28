import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Footer } from "@/components/layout/Footer";
import { Nav } from "@/components/layout/Nav";
import { renderSaans } from "@/test/render";

describe("Layout components", () => {
  it("Footer displays Open-Meteo credit link and medical disclaimer", () => {
    renderSaans(<Footer />);
    const link = screen.getByRole("link", {
      name: /Weather data by Open-Meteo\.com/i,
    });
    expect(link).toHaveAttribute("href", "https://open-meteo.com/");
    expect(
      screen.getByText(/Education only\. Not medical advice\./i)
    ).toBeInTheDocument();
  });

  it("Nav dropdown closes on Escape (restoring focus), outside click, and link click", async () => {
    const user = userEvent.setup();
    renderSaans(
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
