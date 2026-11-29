import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const MOCK_JAIPUR_PM24 = [
  160, 155, 145, 120, 95, 70, 50, 42, 40, 44, 65, 85, 110, 130, 145, 165, 180,
  195, 200, 190, 175, 165, 155, 150,
];

const SAMPLE_LIKE_PM24 = [
  118, 126, 140, 152, 160, 158, 150, 138, 120, 104, 92, 84, 80, 78, 86, 104,
  128, 150, 172, 188, 180, 160, 142, 128,
];

test.describe("Saans E2E", () => {
  test.beforeEach(async ({ page }) => {
    page.on("console", (msg) => {
      if (msg.text().includes("Content Security Policy")) {
        throw new Error(`CSP violation in console: ${msg.text()}`);
      }
    });

    await page.route("**/api/air**", async (route) => {
      const url = route.request().url();
      const isJaipur = url.includes("city=Jaipur");
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          place: isJaipur ? "Jaipur" : "Delhi",
          country: "India",
          lat: 28.65,
          lon: 77.23,
          startHour: 0,
          pm24: isJaipur ? MOCK_JAIPUR_PM24 : SAMPLE_LIKE_PM24,
          source: "open-meteo",
          fetchedAt: "2026-11-28T00:00:00.000Z",
        }),
      });
    });
  });

  test("pre-selects Delhi and updates Live status and Window Oracle on search without CSP errors", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByLabel("City name")).toHaveValue("Delhi");
    await expect(page.getByTestId("status-source")).toHaveText("Live");
    await expect(page.getByTestId("status-place")).toHaveText("Delhi, India");

    const initialOracle = await page.getByTestId("oracle-window").textContent();

    await page.getByLabel("City name").fill("Jaipur");
    await page.getByRole("button", { name: "Build my budget" }).click();

    await expect(page.getByTestId("status-place")).toHaveText("Jaipur, India");
    await expect(page.getByTestId("oracle-window")).not.toHaveText(
      initialOracle ?? ""
    );
  });

  test("toggles Clear day and Smog day sky preview", async ({ page }) => {
    await page.goto("/");
    const clearBtn = page.getByRole("button", { name: "Clear day" });
    const smogBtn = page.getByRole("button", { name: "Smog day" });

    await expect(smogBtn).toHaveAttribute("aria-pressed", "true");
    await clearBtn.click();
    await expect(clearBtn).toHaveAttribute("aria-pressed", "true");
    await expect(smogBtn).toHaveAttribute("aria-pressed", "false");
  });

  test("supports keyboard-only navigation and accordion toggling without keyboard traps", async ({
    page,
  }) => {
    await page.goto("/");

    await page.keyboard.press("Tab"); // Skip link
    await page.keyboard.press("Tab"); // Logo
    await page.keyboard.press("Tab"); // Explore button
    const explore = page.getByRole("button", { name: "Explore" });
    await expect(explore).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(explore).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(explore).toHaveAttribute("aria-expanded", "false");
    await expect(explore).toBeFocused();

    const step2 = page.getByRole("button", { name: /Count what you breathe/i });
    await step2.focus();
    await page.keyboard.press("Space");
    await expect(step2).toHaveAttribute("aria-expanded", "true");
  });

  test("has zero serious or critical axe-core accessibility violations across light and dark sections", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();

    const seriousOrCritical = results.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical"
    );
    expect(seriousOrCritical).toEqual([]);
  });

  test("reduced-motion emulation shows final states immediately", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    const firstCard = page.getByTestId("swap-story-card").first();
    await expect(firstCard).toHaveClass(/swap-card--visible/);
    await expect(page.getByTestId("colony-number").first()).toHaveText("120");
  });

  test("mobile viewport 390x844 has no horizontal scroll", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflow).toBe(false);
  });

  test("changing Window Oracle duration updates highlighted bars on Today chart", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByTestId("pm-chart").locator('[data-best="true"]')
    ).toHaveCount(2);

    await page.getByLabel("How long do you need outside?").selectOption("3");
    await expect(
      page.getByTestId("pm-chart").locator('[data-best="true"]')
    ).toHaveCount(3);
    await expect(page.getByTestId("oracle-window")).toContainText("11am – 2pm");

    await page.getByLabel("How long do you need outside?").selectOption("1");
    await expect(
      page.getByTestId("pm-chart").locator('[data-best="true"]')
    ).toHaveCount(1);
    await expect(page.getByTestId("oracle-window")).toContainText("1pm – 2pm");
  });

  test("Small swaps story sticks and animates cards and sky while scrolling", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });

    const track = page.getByTestId("swap-story-track");
    await track.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      const trackTop = rect.top + window.scrollY;
      const midScroll = trackTop + (rect.height - window.innerHeight) * 0.75;
      window.scrollTo({ top: midScroll, behavior: "instant" });
    });

    await expect(
      page.locator('[data-testid="swap-story-card"].swap-card--visible')
    ).toHaveCount(4);
    const metrics = await page.evaluate(() => {
      const stick = document.querySelector(".story-stick");
      const prog = document.querySelector<HTMLElement>(
        '[data-testid="swap-story-progress"]'
      );
      if (!stick || !prog) throw new Error("Missing story elements");
      return {
        stickTop: stick.getBoundingClientRect().top,
        storyClearLevel: parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue(
            "--story-clear-level"
          ) || "0"
        ),
        progWidth: parseFloat(
          getComputedStyle(prog).getPropertyValue("--story-progress") || "0"
        ),
      };
    });

    expect(Math.abs(metrics.stickTop)).toBeLessThanOrEqual(2);
    expect(metrics.storyClearLevel).toBeGreaterThan(0.5);
    expect(metrics.progWidth).toBeGreaterThan(50);
  });
});
