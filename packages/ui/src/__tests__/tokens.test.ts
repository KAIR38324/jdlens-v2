import { describe, expect, it } from "vitest";
import { tokens } from "../tokens";

describe("Proof Desk token 完整性", () => {
  it("token 全集快照", () => {
    expect(tokens).toMatchSnapshot();
  });

  it("亮暗两域颜色键一一对应", () => {
    expect(Object.keys(tokens.color.light).sort()).toEqual(
      Object.keys(tokens.color.dark).sort(),
    );
  });

  it("间距阶梯为 8pt 序列", () => {
    const values = Object.values(tokens.spacing).map((v) => parseInt(v, 10));
    expect(values).toEqual([4, 8, 12, 16, 24, 32, 48, 64]);
  });

  it("四类语义标识类名齐备且带 jd- 前缀", () => {
    for (const cls of Object.values(tokens.semanticMarker)) {
      expect(cls).toMatch(/^jd-/);
    }
    expect(Object.keys(tokens.semanticMarker).sort()).toEqual([
      "aiCandidate",
      "evidence",
      "systemAnalysis",
      "userOriginal",
    ]);
  });
});
