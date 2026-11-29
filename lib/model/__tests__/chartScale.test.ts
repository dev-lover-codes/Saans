import { describe, expect, it } from "vitest";
import { SAMPLE_PM24 } from "@/lib/model/constants";
import { buildPmChartModel } from "@/lib/model/chartScale";

describe("buildPmChartModel", () => {
  it("normalizes 24 bars, highlights the best window, and formats axis ticks", () => {
    const model = buildPmChartModel(SAMPLE_PM24, 2, 4, 3);
    expect(model.bars).toHaveLength(24);
    expect(model.axisLabels).toHaveLength(24);
    expect(model.bestLabel).toBe("6am–9am");
    expect(model.bars.filter((bar) => bar.isBest)).toHaveLength(3);
    expect(model.axisLabels[0]).toBe("2am");
    expect(model.axisLabels[1]).toBe("");
    expect(model.axisLabels[3]).toBe("5am");
  });
});
