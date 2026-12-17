import { describe, expect, it } from "vitest";
import { boardExpiry, DEFAULT_CAPACITY, DEFAULT_DESCRIPTION, DEFAULT_TITLE, validateBoardInput } from "./rules";

describe("board creation rules", () => {
  it("uses the agreed defaults", () => {
    expect(DEFAULT_TITLE).toBe("12 for 12 challenge");
    expect(DEFAULT_DESCRIPTION).toBe("12 months to play 12 games, recommended by 12 friends.");
    expect(DEFAULT_CAPACITY).toBe(12);
    expect(validateBoardInput({ title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION })).toEqual({ title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION });
  });

  it("trims text, permits an empty description, and enforces bounds", () => {
    expect(validateBoardInput({ title: " Board ", description: "  " })).toEqual({ title: "Board", description: null });
    expect(validateBoardInput({ title: "x".repeat(100), description: "y".repeat(280) }).title).toHaveLength(100);
    for (const input of [{ title: " " }, { title: "x".repeat(101) }, { title: "x", description: "y".repeat(281) }, { title: "x", description: 2 }]) {
      expect(() => validateBoardInput(input)).toThrow();
    }
  });

  it("expires at the corresponding UTC time, clamping leap day", () => {
    expect(boardExpiry(new Date("2024-02-29T12:34:56.123Z")).toISOString()).toBe("2025-02-28T12:34:56.123Z");
    expect(boardExpiry(new Date("2025-12-31T23:59:59.000Z")).toISOString()).toBe("2026-12-31T23:59:59.000Z");
  });
});
