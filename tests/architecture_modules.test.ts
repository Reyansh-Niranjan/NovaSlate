import { describe, test } from "node:test";
import assert from "node:assert";

import {
  RenderQueue,
  calculateFitWidthScale,
  clampPage,
  clampScale,
  cycleReadingTheme,
} from "../src/lib/readingEngine.ts";
import {
  getInternetArchiveUrl,
  getSubjectListForClass,
  isBoardClass,
  resolveBookMatch,
} from "../src/lib/curriculumCatalog.ts";

describe("ReadingEngine Deep Module", () => {
  test("calculateFitWidthScale bounds calculation within [0.4, 3.0]", () => {
    assert.strictEqual(calculateFitWidthScale(500, 1048, false), 2.0);
    assert.strictEqual(calculateFitWidthScale(5000, 1000, false), 0.4);
    assert.strictEqual(calculateFitWidthScale(50, 1000, false), 3.0);
    assert.strictEqual(calculateFitWidthScale(0, 1000, false), 1.0);
  });

  test("clampScale restricts out-of-bounds scales", () => {
    assert.strictEqual(clampScale(0.1), 0.4);
    assert.strictEqual(clampScale(5.0), 3.0);
    assert.strictEqual(clampScale(1.45), 1.45);
  });

  test("clampPage enforces valid 1..max page limits", () => {
    assert.strictEqual(clampPage(-5, 100), 1);
    assert.strictEqual(clampPage(150, 100), 100);
    assert.strictEqual(clampPage(42, 100), 42);
    assert.strictEqual(clampPage(5, 0), 1);
  });

  test("cycleReadingTheme cycles through all themes", () => {
    assert.strictEqual(cycleReadingTheme("dark"), "sepia");
    assert.strictEqual(cycleReadingTheme("sepia"), "charcoal");
    assert.strictEqual(cycleReadingTheme("charcoal"), "light");
    assert.strictEqual(cycleReadingTheme("light"), "dark");
  });

  test("RenderQueue cancels active task and identifies cancelled errors", () => {
    const queue = new RenderQueue();
    let cancelled = false;
    queue.setActive({ cancel: () => { cancelled = true; } });
    queue.cancelActive();
    assert.strictEqual(cancelled, true);

    assert.strictEqual(
      queue.isCancelledError({ name: "RenderingCancelledException", message: "Rendering cancelled" }),
      true
    );
    assert.strictEqual(queue.isCancelledError(new Error("Network failed")), false);
    assert.strictEqual(queue.isCancelledError(null), false);
  });
});

describe("CurriculumCatalog Deep Module", () => {
  test("getInternetArchiveUrl normalizes paths and encodes components", () => {
    assert.strictEqual(
      getInternetArchiveUrl("Class 10/Mathematics/Real Numbers.pdf"),
      "https://archive.org/download/novaslate-ncert-library/Class%2010/Mathematics/Real%20Numbers.pdf"
    );
  });

  test("isBoardClass accurately checks grades 10 and 12", () => {
    assert.strictEqual(isBoardClass("10"), true);
    assert.strictEqual(isBoardClass("Class 10"), true);
    assert.strictEqual(isBoardClass("12"), true);
    assert.strictEqual(isBoardClass("9"), false);
    assert.strictEqual(isBoardClass("6"), false);
  });

  test("stubbed StudyOS-free lookups return empty results safely", () => {
    assert.deepStrictEqual(getSubjectListForClass("10"), []);
    assert.strictEqual(resolveBookMatch("jesc101 - Chemical Reactions.pdf", "10", "Science"), null);
  });
});
