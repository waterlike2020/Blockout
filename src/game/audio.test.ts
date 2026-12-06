import { describe, expect, it } from "vitest";
import { leadingSilentSamples, playbackStartTime } from "@/game/audio";

describe("leadingSilentSamples", () => {
  it("keeps an attack that is already at the first sample", () => {
    expect(leadingSilentSamples([Float32Array.of(0.2, 0)])).toBe(0);
  });

  it("starts at the first sample whose absolute value exceeds the threshold", () => {
    const channel = Float32Array.of(0, 0.005, -0.01, 0.011);
    expect(leadingSilentSamples([channel])).toBe(3);
  });

  it("hears a spike on either channel", () => {
    const quiet = Float32Array.of(0, 0, 0);
    const loud = Float32Array.of(0, -0.5, 0);
    expect(leadingSilentSamples([quiet, loud])).toBe(1);
  });

  it("does not trim a buffer that never rises above the threshold", () => {
    expect(leadingSilentSamples([Float32Array.of(0, 0.009, -0.009)])).toBe(0);
  });
});

describe("playbackStartTime", () => {
  it("starts immediately when the output latency is missing or zero", () => {
    expect(playbackStartTime(4, 0)).toBe(0);
    expect(playbackStartTime(4, undefined)).toBe(0);
  });

  it("schedules only the reported latency before the lock, and caps a wild value", () => {
    expect(playbackStartTime(2, 0.04)).toBeCloseTo(1.96);
    expect(playbackStartTime(2, 0.5)).toBeCloseTo(1.85);
  });
});
