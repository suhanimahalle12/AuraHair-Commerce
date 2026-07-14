import { describe, expect, it } from "vitest";
import {
  addPaise,
  applyBps,
  assertPaise,
  formatPaise,
  multiplyPaise,
  paiseToRupees,
  rupeesToPaise,
} from "@/lib/money";

describe("money utilities (integer paise, CLAUDE.md §8)", () => {
  it("converts rupees to paise and back", () => {
    expect(rupeesToPaise(2000)).toBe(200_000);
    expect(rupeesToPaise(2499.5)).toBe(249_950);
    expect(paiseToRupees(200_000)).toBe(2000);
  });

  it("formats whole-rupee amounts without decimals, fractional with two", () => {
    expect(formatPaise(200_000)).toBe("₹2,000");
    expect(formatPaise(250_000)).toBe("₹2,500");
    expect(formatPaise(249_950)).toBe("₹2,499.50");
    // Indian digit grouping
    expect(formatPaise(12_34_56_700)).toBe("₹12,34,567");
  });

  it("applies basis points with integer half-up rounding", () => {
    expect(applyBps(200_000, 1_000)).toBe(20_000); // 10% of ₹2,000 = ₹200
    expect(applyBps(200_000, 1_800)).toBe(36_000); // GST 18%
    expect(applyBps(333, 3_333)).toBe(111); // rounding path
    expect(applyBps(0, 5_000)).toBe(0);
  });

  it("adds and multiplies without float drift", () => {
    expect(addPaise(200_000, 350_000, 1)).toBe(550_001);
    expect(multiplyPaise(249_950, 3)).toBe(749_850);
  });

  it("rejects non-integer amounts everywhere", () => {
    expect(() => assertPaise(0.1)).toThrow(TypeError);
    expect(() => formatPaise(100.5)).toThrow(TypeError);
    expect(() => applyBps(100.5, 1000)).toThrow(TypeError);
    expect(() => applyBps(100, 10.5)).toThrow(TypeError);
    expect(() => multiplyPaise(100, 1.5)).toThrow(TypeError);
    expect(() => addPaise(1, 2.2)).toThrow(TypeError);
  });
});
