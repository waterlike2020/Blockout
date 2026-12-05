import { ROTATE_KEYS } from "@/game/controls";
import type { Axis, RotationDirection } from "@/types/game";

export type PracticeStage = 1 | 2 | 3;

export interface PracticeTarget {
  axis: Axis;
  direction: RotationDirection;
  acceptedCodes: readonly string[];
}

const AXES: readonly Axis[] = ["x", "y", "z"] as const;

export const DIRECTION_LABEL: Record<RotationDirection, string> = {
  1: "+",
  [-1]: "-",
};

export const KEY_MAPPING = AXES.map((axis) => ({
  axis,
  minus: findCode(axis, -1),
  plus: findCode(axis, 1),
}));

function findCode(axis: Axis, direction: RotationDirection): string {
  for (const [code, pair] of Object.entries(ROTATE_KEYS)) {
    if (pair[0] === axis && pair[1] === direction) return code;
  }
  throw new Error(`키 매핑을 찾을 수 없습니다: ${axis} ${direction}`);
}

function axisCodes(axis: Axis): string[] {
  return Object.entries(ROTATE_KEYS)
    .filter(([, pair]) => pair[0] === axis)
    .map(([code]) => code);
}

export function createPracticeTarget(stage: PracticeStage, random = Math.random): PracticeTarget {
  const axis = AXES[Math.floor(random() * AXES.length)] ?? "x";
  const direction: RotationDirection = random() < 0.5 ? -1 : 1;

  if (stage === 1) {
    return {
      axis,
      direction,
      acceptedCodes: axisCodes(axis),
    };
  }

  return {
    axis,
    direction,
    acceptedCodes: [findCode(axis, direction)],
  };
}

export function isPracticeRotationKey(code: string): boolean {
  return Object.prototype.hasOwnProperty.call(ROTATE_KEYS, code);
}

export function evaluatePracticeInput(target: PracticeTarget, code: string): "correct" | "wrong" {
  return target.acceptedCodes.includes(code) ? "correct" : "wrong";
}
