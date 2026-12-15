import { test, describe } from "node:test";
import assert from "node:assert";
import { getDailyStreak } from "../src/lib/activityStreak.ts";

const now = new Date(2026, 11, 1, 12, 0, 0);

function daysAgo(days: number) {
  const date = new Date(now);
  date.setDate(date.getDate() - days);
  return { createdAt: date.toISOString(), updatedAt: null };
}

describe("getDailyStreak", () => {
  test("returns 0 when there are no activity items", () => {
    assert.strictEqual(getDailyStreak([], now), 0);
  });

  test("returns 0 when no item has a usable date", () => {
    assert.strictEqual(
      getDailyStreak([{ createdAt: null, updatedAt: null }, { createdAt: "not a date", updatedAt: null }], now),
      0
    );
  });

  test("returns 0 when the latest activity is older than yesterday", () => {
    assert.strictEqual(getDailyStreak([daysAgo(2), daysAgo(3)], now), 0);
  });

  test("counts consecutive days ending today", () => {
    assert.strictEqual(getDailyStreak([daysAgo(0), daysAgo(1), daysAgo(2), daysAgo(4)], now), 3);
  });

  test("keeps a streak that ended yesterday", () => {
    assert.strictEqual(getDailyStreak([daysAgo(1), daysAgo(2)], now), 2);
  });

  test("falls back to updatedAt when createdAt is missing", () => {
    assert.strictEqual(getDailyStreak([{ createdAt: null, updatedAt: daysAgo(0).createdAt }], now), 1);
  });
});
