import { describe, expect, it } from "vitest";
import {
  createPracticeTarget,
  evaluatePracticeInput,
  isPracticeRotationKey,
  KEY_MAPPING,
} from "@/game/keyPractice";

describe("key practice helpers", () => {
  it("exposes current key mapping for x/y/z axes", () => {
    expect(KEY_MAPPING).toEqual([
      { axis: "x", minus: "KeyW", plus: "KeyS" },
      { axis: "y", minus: "KeyE", plus: "KeyD" },
      { axis: "z", minus: "KeyQ", plus: "KeyA" },
    ]);
  });

  it("builds stage 1 target that accepts both directions for one axis", () => {
    const target = createPracticeTarget(1, () => 0);
    expect(target.axis).toBe("x");
    expect(target.acceptedCodes).toEqual(["KeyW", "KeyS"]);
    expect(evaluatePracticeInput(target, "KeyW")).toBe("correct");
    expect(evaluatePracticeInput(target, "KeyS")).toBe("correct");
  });

  it("builds stage 2+ target that accepts one exact key only", () => {
    const target = createPracticeTarget(2, () => 0.9);
    expect(target.axis).toBe("z");
    expect(target.direction).toBe(1);
    expect(target.acceptedCodes).toEqual(["KeyA"]);
    expect(evaluatePracticeInput(target, "KeyA")).toBe("correct");
    expect(evaluatePracticeInput(target, "KeyQ")).toBe("wrong");
  });

  it("recognizes valid practice keys only", () => {
    expect(isPracticeRotationKey("KeyQ")).toBe(true);
    expect(isPracticeRotationKey("ArrowLeft")).toBe(false);
  });
});
