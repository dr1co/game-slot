import { describe, expect, it } from "vitest";
import { validatePickInput } from "./picks";

describe("pick input", () => {
  it("trims valid fields and normalizes empty notes", () => {
    expect(validatePickInput({ nickname: " Player ", note: "   " })).toEqual({ nickname: "Player", note: null });
    expect(validatePickInput({ nickname: "x".repeat(40), note: "y".repeat(280) })).not.toBeNull();
  });

  it("rejects empty, oversized, and non-text values", () => {
    for (const input of [{ nickname: " " }, { nickname: "x".repeat(41) }, { nickname: 1 }, { nickname: "x", note: "y".repeat(281) }, { nickname: "x", note: 1 }]) {
      expect(validatePickInput(input)).toBeNull();
    }
  });
});
